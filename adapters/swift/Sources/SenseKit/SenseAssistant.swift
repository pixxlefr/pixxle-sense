/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import Foundation
import WebKit

/// One local conversation. Owns a dedicated WebView and computes in a Worker.
/// Completion values are JSON strings, preserving all citations/media/diagnostics.
@MainActor
public final class SenseAssistant: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    public typealias Completion = (Result<String, Error>) -> Void
    private var webView: WKWebView!
    private var ready = false
    private var closed = false
    private var sequence = 0
    private var pending: [Int: (Completion, DispatchWorkItem)] = [:]
    private var queued: [String] = []
    private let hostSource: String
    private let workerSource: String
    private let timeout: TimeInterval

    public init(timeout: TimeInterval = 30) throws {
        guard timeout.isFinite, timeout > 0 else { throw Self.error("Invalid timeout") }
        self.timeout = timeout
        func resource(_ name: String) throws -> String {
            guard let url = Bundle.module.url(forResource: name, withExtension: "js") else {
                throw Self.error("Missing SENSE resources; run npm run build:adapters first")
            }
            return try String(contentsOf: url, encoding: .utf8)
        }
        hostSource = try resource("sense-host")
        workerSource = try resource("sense-worker")
        super.init()
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(WeakMessageHandler(self), name: "sense")
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        // This view never loads a website or corpus HTML. Network is denied by CSP.
        webView.loadHTMLString("""
        <!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-eval'; worker-src blob:; child-src blob:; connect-src 'none'">
        """, baseURL: nil)
    }

    /// corpusJSON is {"pack": ...}, {"index": ...} or {"articles": [...]}.
    public func initialize(corpusJSON: String, subject: String? = nil, completion: @escaping Completion) {
        do {
            let corpus = try JSONSerialization.jsonObject(with: Data(corpusJSON.utf8))
            var body: [String: Any] = ["type": "init", "corpus": corpus]
            if let subject { body["subject"] = subject }
            send(body, completion: completion)
        } catch { completion(.failure(error)) }
    }

    public func ask(_ question: String, language: String? = nil, completion: @escaping Completion) {
        var body: [String: Any] = ["type": "ask", "question": question]
        if let language { body["language"] = language }
        send(body, completion: completion)
    }

    public func reset(completion: @escaping Completion) { send(["type": "reset"], completion: completion) }

    public func initialize(corpusJSON: String, subject: String? = nil) async throws -> String {
        try await withCheckedThrowingContinuation { continuation in
            initialize(corpusJSON: corpusJSON, subject: subject) { continuation.resume(with: $0) }
        }
    }
    public func ask(_ question: String, language: String? = nil) async throws -> String {
        try await withCheckedThrowingContinuation { continuation in
            ask(question, language: language) { continuation.resume(with: $0) }
        }
    }
    public func reset() async throws { _ = try await withCheckedThrowingContinuation { continuation in reset { continuation.resume(with: $0) } } }

    public func close() { failAll(Self.error("SENSE session closed")) }

    private static func error(_ message: String) -> NSError { NSError(domain: "io.pixxle.sense", code: 1, userInfo: [NSLocalizedDescriptionKey: message]) }
    private static func literal(_ value: String) throws -> String {
        String(decoding: try JSONSerialization.data(withJSONObject: value, options: [.fragmentsAllowed]), as: UTF8.self)
    }
    private func send(_ body: [String: Any], completion: @escaping Completion) {
        guard !closed else { completion(.failure(Self.error("SENSE session closed"))); return }
        sequence += 1
        let id = sequence
        do {
            var request = body; request["id"] = id; request["protocol"] = "sense-bridge/1"
            let json = String(decoding: try JSONSerialization.data(withJSONObject: request), as: UTF8.self)
            let timer = DispatchWorkItem { [weak self] in self?.failAll(Self.error("SENSE request timed out")) }
            pending[id] = (completion, timer)
            DispatchQueue.main.asyncAfter(deadline: .now() + timeout, execute: timer)
            if ready { dispatch(json) } else { queued.append(json) }
        } catch { completion(.failure(error)) }
    }
    private func dispatch(_ json: String) {
        do {
            webView.evaluateJavaScript("SenseHost.send(\(try Self.literal(json)))") { [weak self] _, error in
                if let error { self?.failAll(error) }
            }
        } catch { failAll(error) }
    }
    private func failAll(_ error: Error) {
        guard !closed else { return }; closed = true
        let waiting = Array(pending.values); pending.removeAll(); queued.removeAll()
        webView?.evaluateJavaScript("globalThis.SenseHost?.close()", completionHandler: nil)
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: "sense")
        webView?.stopLoading(); webView?.navigationDelegate = nil
        waiting.forEach { $0.1.cancel(); $0.0(.failure(error)) }
    }
    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard !closed, !ready else { return }
        do {
            let source = hostSource + "\nSenseHost.start(\(try Self.literal(workerSource)), value => window.webkit.messageHandlers.sense.postMessage(value));"
            webView.evaluateJavaScript(source) { [weak self] _, error in
                guard let self, !self.closed else { return }
                if let error { self.failAll(error); return }
                self.ready = true
                let requests = self.queued; self.queued.removeAll()
                requests.forEach { self.dispatch($0) }
            }
        } catch { failAll(error) }
    }
    public func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.request.url?.absoluteString == "about:blank" ? .allow : .cancel)
    }
    public func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { failAll(Self.error("SENSE WebView terminated")) }
    public func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failAll(error) }
    public func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard !closed, message.frameInfo.isMainFrame else { return }
        do {
            guard let json = message.body as? String,
                  let r = try JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any],
                  r["protocol"] as? String == "sense-bridge/1", let ok = r["ok"] as? Bool else { throw Self.error("Invalid SENSE response") }
            guard let id = r["id"] as? Int else { throw Self.error("SENSE Worker failed") }
            guard let (completion, timer) = pending.removeValue(forKey: id) else { return }; timer.cancel()
            if ok {
                do {
                    let data = try JSONSerialization.data(withJSONObject: r["value"] ?? NSNull(), options: [.fragmentsAllowed])
                    completion(.success(String(decoding: data, as: UTF8.self)))
                } catch { completion(.failure(error)) }
            } else {
                let error = r["error"] as? [String: Any]
                completion(.failure(Self.error(error?["message"] as? String ?? "Local engine failed")))
            }
        } catch { failAll(error) }
    }
}

@MainActor
private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    weak var owner: SenseAssistant?
    init(_ owner: SenseAssistant) { self.owner = owner }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) { owner?.userContentController(userContentController, didReceive: message) }
}
