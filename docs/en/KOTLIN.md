# Kotlin — Android

[Documentation](README.md) · [French installation guide](../../LISEZ-MOI.md)

The Android library uses a dedicated WebView and a local Worker, standard Android APIs and the Kotlin runtime. No AI library is required. Minimum packaging target is **Android API 26**; a **recent Android System WebView** is also required. An Android API level alone does not establish JavaScript compatibility.

## Install or build

From the complete release, copy `kotlin/sense-android-release.aar` to your application’s `app/libs/`, then add:

```kotlin
dependencies {
    implementation(files("libs/sense-android-release.aar"))
}
```

The AAR contains engine assets and R8 bridge keep rules. It is not published to Maven. The host project supplies the Kotlin runtime, normally through its Kotlin plugin.

To build the release AAR yourself, use JDK 17 and Android SDK 35, set `ANDROID_HOME` (or local `kotlin/local.properties` with `sdk.dir=...`), then run from the extracted release:

```sh
cd kotlin
./gradlew assembleRelease
```

The output is `build/outputs/aar/sense-android-release.aar`. The wrapper downloads Gradle from its official distribution on first use. Gradle plugins are build dependencies.

From the GitHub source repository, `npm ci` followed by `node release/build.mjs --native` prepares engine assets and builds native deliverables; that combined command also requires Swift tools on macOS.

## Use

```kotlin
import io.pixxle.sense.SenseAssistant
import org.json.JSONObject

// Call on the main thread, for example in the conversation owner.
val assistant = SenseAssistant(applicationContext)
val index = JSONObject(assets.open("help-index.json").bufferedReader().use { it.readText() })
val corpus = JSONObject().put("index", index).toString()

assistant.initialize(corpus) { initialized ->
    initialized.onSuccess {
        assistant.ask("How do I create an account?") { reply ->
            reply.onSuccess { json ->
                val response = JSONObject(json)
                val status = response.getString("status")
                val text = response.getString("answer")
                // Render status, text, evidence, links and media in your UI.
            }.onFailure { error -> /* Present the local error. */ }
        }
    }.onFailure { error -> /* Handle initialization failure before asking. */ }
}

// When the session ends permanently, still on the main thread:
// assistant.close()
```

Use an English index for this question. Initialization accepts exactly one of `index`, `pack` or `articles`; prefer `index` to retain enriched content.

`reset { ... }` clears dialogue state. Calls and callbacks run on the Android main thread; retrieval runs in the Worker. Preserve one instance for follow-ups. Close it when its owner ends the session, without retaining a destroyed Activity.

The bridge displays no website, blocks WebView network/file access and exposes only a receive method on a controlled local page. Do not merge it with a WebView that browses external sites. The host app provides its own conversation UI and media rendering.

The AAR build was verified for this beta. Android bridge execution on an emulator or physical device has not been validated; perform those checks before shipping. See [Verification](VERIFICATION.md).
