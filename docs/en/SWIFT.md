# Swift — iOS and macOS

[Documentation](README.md) · [French installation guide](../../LISEZ-MOI.md)

SenseKit is a local Swift package without external Swift package dependencies. Minimum targets are **iOS 16.4** and **macOS 13.3**. The engine needs JavaScript features including regular-expression lookbehind, supported from WebKit 16.4.

## Install

Download and extract the complete release. In Xcode, add its `swift/` directory as a **local package**, then select the `SenseKit` product for the application target. Add your JSON corpus to application resources. Engine scripts are already bundled; no laboratory `build:adapters` command is needed.

For a source build, run `npm ci` and `node release/build.mjs` from the repository root first, then use `releases/sense-1.0.0-beta.1/swift/`.

```swift
import SenseKit

@MainActor
final class HelpSession {
    private let assistant: SenseAssistant

    init() throws { assistant = try SenseAssistant() }

    func open(indexJSON: String) async throws {
        // indexJSON is the complete locally bundled site index.
        _ = try await assistant.initialize(corpusJSON: "{\"index\":" + indexJSON + "}")
    }

    func answer(_ question: String) async throws -> String {
        try await assistant.ask(question)
    }

    func reset() async throws { try await assistant.reset() }
    func close() { assistant.close() }
}
```

The initializer accepts exactly one of `index`, `pack` or `articles`; prefer the complete index to retain enriched content. Build the wrapper with a JSON encoder if its inputs do not already contain valid JSON. No documentation text is concatenated into executable JavaScript.

`ask` returns JSON for your SwiftUI/UIKit/AppKit interface:

```swift
struct Answer: Decodable {
    let status: String
    let answer: String
}
// let value = try JSONDecoder().decode(Answer.self, from: Data(responseJSON.utf8))
```

Evidence, links and media remain available as additional JSON fields. A callback API is also available. Calls and callbacks are MainActor-isolated; computation runs in a Worker away from the UI thread. Keep one instance throughout a conversation and call `close()` when finished. No chat view is installed, and the adapter does not attach to an existing application WebView.

## Runtime and verification

The bridge uses a dedicated WKWebView with nonpersistent storage, a blank local page and a Worker built from bundled scripts. External navigation and network access are blocked by its content policy. Recreate the session after closing, process failure or timeout.

From the extracted release:

```sh
swift test --package-path swift
```

Two Swift tests passed on macOS during beta preparation. An iOS Simulator build and execution on a physical iPhone are separate checks; neither is implied by macOS tests. See [Verification](VERIFICATION.md).
