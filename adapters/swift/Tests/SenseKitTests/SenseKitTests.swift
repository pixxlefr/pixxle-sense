/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import XCTest
@testable import SenseKit

final class SenseKitTests: XCTestCase {
    @MainActor
    func testLocalWorkerConversationAndClose() async throws {
        let bot = try SenseAssistant(timeout: 20)
        defer { bot.close() }
        let text = "Pour créer un compte, vous devez ouvrir l’application puis choisir Créer un compte."
        let span: [String: Any] = ["source": "creation", "start": 0, "end": text.utf16.count, "quote": text]
        let payload: [String: Any] = ["articles": [["id": "creation", "language": "fr", "url": "https://help.example/creation", "text": text,
            "links": [["url": "https://apps.apple.com/app/id123", "title": "App Store", "evidence": span]],
            "media": [["kind": "image", "url": "https://help.example/badge.png", "title": "App Store", "evidence": span]]]]]
        let corpus = String(decoding: try JSONSerialization.data(withJSONObject: payload), as: UTF8.self)
        _ = try await bot.initialize(corpusJSON: corpus)
        let json = try await bot.ask("Comment créer un compte ?")
        let answer = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any])
        XCTAssertEqual(answer["status"] as? String, "answered")
        XCTAssertFalse((answer["evidence"] as? [Any] ?? []).isEmpty)
        XCTAssertEqual((answer["links"] as? [[String: Any]])?.first?["title"] as? String, "App Store")
        XCTAssertEqual((answer["media"] as? [[String: Any]])?.first?["kind"] as? String, "image")
        // Quotes and code delimiters remain data, never evaluated as JavaScript.
        let untrusted = try await bot.ask("'); throw new Error('injection'); //")
        let refused = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(untrusted.utf8)) as? [String: Any])
        XCTAssertEqual(refused["status"] as? String, "not_found")
        try await bot.reset()
        bot.close()
        do { _ = try await bot.ask("Comment créer un compte ?"); XCTFail("Closed session accepted a turn") } catch { }
    }

    @MainActor
    func testFailedReplacementDoesNotUsePreviousCorpus() async throws {
        let bot = try SenseAssistant(timeout: 20)
        defer { bot.close() }
        _ = try await bot.initialize(corpusJSON: #"{"articles":[]}"#)
        do { _ = try await bot.initialize(corpusJSON: #"{"pack":{}}"#); XCTFail("Malformed pack accepted") } catch { }
        do { _ = try await bot.ask("Comment créer un compte ?"); XCTFail("Old corpus reused") } catch { }
    }
}
