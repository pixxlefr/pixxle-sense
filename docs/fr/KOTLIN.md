# Kotlin — Android

[Documentation](README.md) · [English](../en/KOTLIN.md)

Minimum : **Android API 26** et **Android System WebView récente**. Le niveau Android ne suffit pas à garantir la compatibilité JavaScript. L’adaptateur utilise une WebView dédiée et un Worker local, sans bibliothèque d’IA.

## Installation

1. Décompressez la distribution complète.
2. Copiez `kotlin/sense-android-release.aar` dans `app/libs/` de votre projet Android.
3. Dans les dépendances du module application, ajoutez :

```kotlin
dependencies {
    implementation(files("libs/sense-android-release.aar"))
}
```

4. Synchronisez Gradle. Le projet hôte fournit le runtime Kotlin, normalement par son plugin Kotlin. L’AAR contient les ressources moteur et règles R8 ; il n’est pas publié sur Maven.
5. [Créez un index](INSTALLATION.md) et copiez le JSON de la langue souhaitée dans `app/src/main/assets/help-index.json`.
6. Initialisez puis posez une question, depuis le thread principal :

```kotlin
import io.pixxle.sense.SenseAssistant
import org.json.JSONObject

val assistant = SenseAssistant(applicationContext)
val index = JSONObject(assets.open("help-index.json").bufferedReader().use { it.readText() })
val corpus = JSONObject().put("index", index).toString()
assistant.initialize(corpus) { initialized ->
    initialized.onSuccess {
        assistant.ask("Comment créer un compte ?") { reply ->
            reply.onSuccess { json ->
                val response = JSONObject(json)
                val status = response.getString("status")
                val text = response.getString("answer")
                // Afficher le statut, le texte, les preuves et médias dans votre interface.
            }.onFailure { error -> /* Afficher l’erreur locale. */ }
        }
    }.onFailure { error -> /* Traiter l’échec avant de poser une question. */ }
}
// À la fin de la session, sur le thread principal : assistant.close()
```

Utilisez un corpus français pour cet exemple. L’initialisation accepte exactement l’une des clés `index`, `pack` ou `articles` ; préférez `index`. Conservez une instance pour les relances et appelez `reset { ... }` pour effacer le contexte. Fermez-la à la destruction de son propriétaire, sans conserver une Activity détruite.

L’application fournit son interface de chat et le rendu des liens/médias. Le pont bloque le réseau et l’accès aux fichiers de sa WebView contrôlée ; ne le fusionnez pas avec une WebView naviguant sur des sites externes. Le calcul se fait dans le Worker, les appels et callbacks sur le thread principal.

## Compiler l’AAR

Si vous partez d’une distribution construite sans AAR, installez JDK 17 et Android SDK 35, configurez `ANDROID_HOME` ou `kotlin/local.properties` (`sdk.dir`), puis :

```sh
cd kotlin
./gradlew assembleRelease
```

Le fichier apparaît dans `build/outputs/aar/sense-android-release.aar`. Le wrapper télécharge Gradle à la première utilisation. Depuis le dépôt, `npm ci` puis `node release/build.mjs --native` construisent aussi les livrables natifs ; cette commande combinée requiert les outils Swift sur macOS.

La compilation AAR a été vérifiée. L’exécution du pont sur émulateur ou téléphone Android reste à valider ; voir [Vérifications](VERIFICATION.md).
