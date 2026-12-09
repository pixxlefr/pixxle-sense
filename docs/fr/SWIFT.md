# Swift — iOS et macOS

[Documentation](README.md) · [English](../en/SWIFT.md)

`SenseKit` est un package Swift local sans dépendance Swift externe. Minimum : **iOS 16.4 / macOS 13.3**, pour les fonctionnalités JavaScript du moteur dans WebKit.

## Installation

1. Décompressez la distribution complète et repérez `swift/`. Ses scripts moteur sont déjà inclus.
2. Dans Xcode, ajoutez ce dossier comme **package local** et associez le produit `SenseKit` à la cible de votre application.
3. [Créez votre index](INSTALLATION.md), puis ajoutez le JSON de la langue choisie (par exemple `sense-index/fr/index.json`) aux ressources de l’application. Vérifiez son appartenance à la cible.
4. Chargez ce fichier en texte UTF-8 et transmettez-le comme `indexJSON` dans cet exemple :

```swift
import SenseKit

@MainActor
final class HelpSession {
    private let assistant: SenseAssistant
    init() throws { assistant = try SenseAssistant() }

    func open(indexJSON: String) async throws {
        _ = try await assistant.initialize(corpusJSON: "{\"index\":" + indexJSON + "}")
    }
    func answer(_ question: String) async throws -> String {
        try await assistant.ask(question)
    }
    func reset() async throws { try await assistant.reset() }
    func close() { assistant.close() }
}
```

5. Attendez la réussite de `open` avant la première question. Conservez la même instance pour toute la conversation.
6. Décodez le JSON retourné par `answer` dans votre interface SwiftUI/UIKit/AppKit. Il contient notamment `status`, `answer`, les preuves, liens et médias. L’adaptateur ne fournit pas de vue de chat.
7. Appelez `close()` lorsque la session est terminée.

L’initialisation accepte exactement l’une des clés `index`, `pack` ou `articles` ; préférez `index` pour conserver le corpus enrichi. Ici `indexJSON` doit déjà être un JSON complet valide ; utilisez un encodeur JSON si vous construisez l’enveloppe autrement. Aucun texte documentaire n’est exécuté comme du JavaScript.

Les appels sont isolés au `MainActor`, le calcul se fait dans un Worker. Le pont utilise une WKWebView dédiée, un stockage non persistant et des ressources locales ; il bloque la navigation et le réseau externes. Recréez la session après fermeture, échec de processus ou expiration.

## Depuis les sources et vérification

Depuis le dépôt : `npm ci`, puis `node release/build.mjs`. Utilisez ensuite `releases/sense-1.0.0-beta.3/swift/` comme package local.

Depuis la distribution, sur un Mac équipé des outils Swift :

```sh
swift test --package-path swift
```

Deux tests macOS ont été vérifiés pour cette bêta. Ils ne remplacent ni une compilation iOS Simulator ni l’exécution sur iPhone ; voir [Vérifications](VERIFICATION.md).
