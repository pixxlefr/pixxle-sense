# Pixxle Sense — Kotlin / Android

Bibliothèque Android avec WebView dédiée et Worker local. Elle utilise les API
Android standard et le runtime Kotlin, sans bibliothèque d'IA. Minimum de
packaging : Android API 26 ; une **Android System WebView récente** reste
nécessaire pour le JavaScript du moteur. Le minimum Android seul ne garantit
pas la compatibilité d'une ancienne WebView.

## Construire et installer

Depuis la racine du laboratoire, avec JDK 17 et Android SDK 35 :

```sh
npm run build:adapters
adapters/kotlin/gradlew -p adapters/kotlin assembleRelease
```

Indiquer le SDK avec `ANDROID_HOME` ou un `adapters/kotlin/local.properties`
local contenant `sdk.dir=...`. Le wrapper télécharge Gradle depuis sa distribution
officielle au premier usage ; les plugins sont des dépendances de construction.

Copier `adapters/kotlin/build/outputs/aar/sense-android-release.aar` dans le dossier
`app/libs/` d'une application Kotlin Android, puis ajouter :

```kotlin
dependencies {
    implementation(files("libs/sense-android-release.aar"))
}
```

L'archive contient les assets du moteur et les règles de conservation du pont
JavaScript pour R8. Elle n'est pas publiée sur Maven. Le projet consommateur
doit fournir le runtime Kotlin, habituellement ajouté par son plugin Kotlin.

## Utiliser

```kotlin
import io.pixxle.sense.SenseAssistant
import org.json.JSONObject

// Sur le fil principal, par exemple dans le propriétaire du dialogue.
val assistant = SenseAssistant(applicationContext)
val pack = JSONObject(assets.open("help-pack.json").bufferedReader().use { it.readText() })
val corpus = JSONObject().put("pack", pack).toString()

assistant.initialize(corpus) { initialized ->
    initialized.onSuccess {
        assistant.ask("Comment créer un compte ?") { reply ->
            reply.onSuccess { json ->
                val response = JSONObject(json)
                val status = response.getString("status")
                val text = response.getString("answer")
                // Afficher status, text, evidence, links et media dans votre UI.
            }.onFailure { error -> /* Afficher l'erreur locale dans votre UI. */ }
        }
    }.onFailure { error -> /* Traiter l'erreur avant toute question. */ }
}

// À la fin définitive de la session, toujours sur le fil principal :
// assistant.close()
```

`reset { ... }` efface le dialogue. Tous les appels et callbacks utilisent le
fil principal Android, tandis que la recherche s'exécute dans le Worker.
Conserver une instance pour les relances ; la fermer explicitement quand son
propriétaire termine la session, sans conserver une Activity détruite.

Le pont n'affiche aucun site, bloque le réseau et l'accès aux fichiers de sa
WebView, et n'expose qu'une méthode de réception sur une page locale contrôlée.
Ne pas le fusionner avec une WebView qui navigue sur des sites. Les mécanismes
utilisés sont documentés par Android :
[WebView](https://developer.android.com/reference/android/webkit/WebView),
[JavascriptInterface](https://developer.android.com/reference/android/webkit/JavascriptInterface).

La compilation de l'AAR est vérifiée. L'exécution de ce pont Android n'a pas
encore été testée sur émulateur ni appareil ; prévoir ces essais avant livraison.
