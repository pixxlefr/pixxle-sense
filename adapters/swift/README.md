# SenseKit — Swift

Package Swift local, sans dépendance de package externe. Minimum de cette
première livraison : iOS 16.4 et macOS 13.3. Le moteur utilise notamment les
expressions régulières avec lookbehind, ajoutées dans
[WebKit 16.4](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/).

## Installation

1. À la racine du laboratoire, exécuter `npm run build:adapters`.
2. Dans Xcode, ajouter `adapters/swift` comme **package local**, puis sélectionner
   le produit `SenseKit` pour la cible de l'application.
3. Ajouter le corpus JSON aux ressources de l'application.

Le package inclut ses scripts dans son bundle de ressources. Il n'a besoin
d'aucune URL de serveur pour calculer les réponses.

```swift
import SenseKit

@MainActor
final class HelpSession {
    private let assistant: SenseAssistant

    init() throws { assistant = try SenseAssistant() }

    func open(packJSON: String) async throws {
        // packJSON est le contenu du fichier de corpus compilé local.
        _ = try await assistant.initialize(corpusJSON: "{\"pack\":" + packJSON + "}")
    }

    func answer(_ question: String) async throws -> String {
        try await assistant.ask(question)
    }

    func reset() async throws { try await assistant.reset() }
    func close() { assistant.close() }
}
```

Le résultat est un JSON à décoder pour votre interface SwiftUI/UIKit/AppKit :

```swift
struct Answer: Decodable {
    let status: String
    let answer: String
}
// let value = try JSONDecoder().decode(Answer.self, from: Data(responseJSON.utf8))
```

Les champs supplémentaires, dont preuves, médias et liens, sont conservés dans
le JSON. L'API à callbacks est également disponible. Les appels et callbacks
sont isolés sur `MainActor` ; le calcul est dans un Worker, hors du fil de
l'interface. Conserver une instance pendant le dialogue, puis appeler `close`
lorsque celui-ci est définitivement terminé. Le package n'installe pas de vue
de chat et ne se connecte pas à une WebView existante de l'application.

Le pont utilise une [WKWebView](https://developer.apple.com/documentation/webkit/wkwebview)
dédiée, un stockage non persistant, une page vide et un Worker construit depuis
les scripts embarqués. Les navigations externes sont refusées et la politique
de contenu interdit le réseau. Le corpus et les questions passent comme JSON,
jamais par concaténation de code documentaire. En cas de fermeture, erreur de
processus ou expiration, recréer la session.

## Vérification

```sh
swift test --package-path adapters/swift
```

Ce test exécute une vraie WebView/Worker sur macOS. La compilation iOS Simulator
est un contrôle distinct, et ne constitue pas un essai sur iPhone. Voir le
[rapport](../../reports/mobile-adapters.md).
