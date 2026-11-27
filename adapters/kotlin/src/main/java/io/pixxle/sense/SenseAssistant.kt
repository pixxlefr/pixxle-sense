/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
package io.pixxle.sense

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.RenderProcessGoneDetail
import org.json.JSONObject
import java.io.ByteArrayInputStream

/** Dedicated local WebView + Worker. All public calls and callbacks use the UI thread. */
@SuppressLint("SetJavaScriptEnabled")
class SenseAssistant(context: Context, private val timeoutMs: Long = 30_000) : AutoCloseable {
    private val main = Handler(Looper.getMainLooper())
    private var closed = false
    private var ready = false
    private var sequence = 0
    private data class Pending(val callback: (Result<String>) -> Unit, val timeout: Runnable)
    private val pending = mutableMapOf<Int, Pending>()
    private val queued = mutableListOf<String>()
    private val webView: WebView
    private val hostSource: String
    private val workerSource: String

    init {
        checkMainThread()
        require(timeoutMs > 0) { "Invalid SENSE timeout" }
        hostSource = context.assets.open("sense/sense-host.js").bufferedReader().use { it.readText() }
        workerSource = context.assets.open("sense/sense-worker.js").bufferedReader().use { it.readText() }
        webView = WebView(context.applicationContext)
        webView.settings.apply {
            javaScriptEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            blockNetworkLoads = true
            domStorageEnabled = false
            setSupportMultipleWindows(false)
        }
        webView.addJavascriptInterface(NativeBridge(), "SenseAndroid")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = true
            @Deprecated("Required for older WebView implementations")
            override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean = true
            @Suppress("OVERRIDE_DEPRECATION")
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse =
                WebResourceResponse("text/plain", "UTF-8", ByteArrayInputStream(ByteArray(0)))
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                failAll(IllegalStateException("SENSE WebView terminated")); return true
            }
            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                if (url != null && url != "about:blank") failAll(IllegalStateException("Unexpected SENSE navigation"))
            }
            override fun onPageFinished(view: WebView, url: String?) {
                if (closed || ready) return
                val script = hostSource + "\nSenseHost.start(" + JSONObject.quote(workerSource) +
                    ", value => SenseAndroid.receive(value)); true;"
                evaluate(script) {
                    if (!closed) { ready = true; val requests = queued.toList(); queued.clear(); requests.forEach(::dispatch) }
                }
            }
        }
        // No page supplied by an integrator is ever loaded into this bridge.
        webView.loadDataWithBaseURL(null,
            "<!doctype html><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-eval'; worker-src blob:; child-src blob:; connect-src 'none'\">",
            "text/html", "UTF-8", null)
    }

    /** corpusJson is {"pack":...}, {"index":...} or {"articles":[...]}. */
    fun initialize(corpusJson: String, subject: String? = null, callback: (Result<String>) -> Unit) {
        checkMainThread()
        val body = try { JSONObject().put("type", "init").put("corpus", JSONObject(corpusJson)) }
        catch (error: Exception) { callback(Result.failure(error)); return }
        if (subject != null) body.put("subject", subject)
        send(body, callback)
    }
    fun ask(question: String, language: String? = null, callback: (Result<String>) -> Unit) {
        val body = JSONObject().put("type", "ask").put("question", question)
        if (language != null) body.put("language", language)
        send(body, callback)
    }
    fun reset(callback: (Result<String>) -> Unit) = send(JSONObject().put("type", "reset"), callback)
    override fun close() { checkMainThread(); failAll(IllegalStateException("SENSE session closed")) }

    private fun send(body: JSONObject, callback: (Result<String>) -> Unit) {
        checkMainThread()
        if (closed) { callback(Result.failure(IllegalStateException("SENSE session closed"))); return }
        val id = ++sequence
        val timeout = Runnable { failAll(IllegalStateException("SENSE request timed out")) }
        pending[id] = Pending(callback, timeout)
        main.postDelayed(timeout, timeoutMs)
        val json = body.put("id", id).put("protocol", "sense-bridge/1").toString()
        if (ready) dispatch(json) else queued.add(json)
    }
    private fun dispatch(json: String) = evaluate("SenseHost.send(${JSONObject.quote(json)}); true;") {}
    private fun evaluate(source: String, success: () -> Unit) {
        // Catch script errors explicitly: evaluateJavascript otherwise reports only null.
        val script = "(() => { try { $source return JSON.stringify({ok:true}); } catch (_) { return JSON.stringify({ok:false}); } })()"
        webView.evaluateJavascript(script) { raw ->
            if (closed) return@evaluateJavascript
            try {
                val decoded = org.json.JSONTokener(raw).nextValue() as? String
                if (decoded == null || !JSONObject(decoded).getBoolean("ok")) throw IllegalStateException("SENSE host failed")
                success()
            } catch (error: Exception) { failAll(error) }
        }
    }
    private fun receive(json: String) {
        if (closed) return
        try {
            val r = JSONObject(json)
            require(r.getString("protocol") == "sense-bridge/1") { "Invalid SENSE response" }
            if (r.isNull("id")) throw IllegalStateException("SENSE Worker failed")
            val ok = r.getBoolean("ok")
            val value = if (ok) r.get("value").toString() else null
            val message = if (!ok) r.getJSONObject("error").getString("message") else null
            val entry = pending.remove(r.getInt("id")) ?: return
            main.removeCallbacks(entry.timeout)
            entry.callback(if (ok) Result.success(value!!) else Result.failure(IllegalStateException(message)))
        } catch (error: Exception) { failAll(error) }
    }
    private fun failAll(error: Throwable) {
        if (closed) return
        closed = true
        val waiting = pending.values.toList(); pending.clear(); queued.clear()
        webView.removeJavascriptInterface("SenseAndroid")
        webView.stopLoading(); webView.destroy()
        waiting.forEach { main.removeCallbacks(it.timeout); it.callback(Result.failure(error)) }
    }
    private fun checkMainThread() = check(Looper.myLooper() == Looper.getMainLooper()) { "Use SENSE on the main thread; computation runs in its Worker" }
    private inner class NativeBridge {
        @JavascriptInterface fun receive(json: String) { main.post { this@SenseAssistant.receive(json) } }
    }
}
