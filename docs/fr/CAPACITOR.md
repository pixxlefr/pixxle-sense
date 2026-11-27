# Capacitor

[Documentation](README.md) · [English](../en/CAPACITOR.md)

L’adaptateur JavaScript/TypeScript utilise la WebView de votre application et un Worker dédié. Aucun plugin Capacitor supplémentaire n’est nécessaire. Votre application fournit son interface Ionic, Angular, React, Vue ou autre.

## Installation

1. Décompressez la distribution complète.
2. Copiez **tout `capacitor/`**, avec `assets/` et `types/`, dans votre frontend, par exemple `src/vendor/sense/`.
3. [Créez un index](INSTALLATION.md) et ajoutez le JSON de la langue choisie dans vos ressources frontend, par exemple `src/help-index.json`.
4. Dans un module placé sous `src/`, adaptez les chemins et initialisez :

```ts
import { createCapacitorAssistant } from './vendor/sense/sense-capacitor.js';
import index from './help-index.json';

const assistant = createCapacitorAssistant();
await assistant.initialize({ index }, 'Mon produit');
const response = await assistant.ask('Comment créer un compte ?');
// Afficher response.answer, response.evidence, response.links et response.media.
// ambiguous et not_found sont des statuts normaux à traiter dans votre interface.

await assistant.reset();
assistant.close();
```

Utilisez un corpus français pour la question. L’import JSON doit être pris en charge par votre outillage frontend. L’initialisation accepte exactement l’une des clés `index`, `pack` ou `articles` ; préférez `index`.

5. Raccordez `ask` à votre formulaire, en conservant une instance pendant la conversation. `reset()` efface le contexte ; appelez `close()` lorsque le composant propriétaire est détruit, pas après chaque question.
6. Compilez votre frontend avec sa commande habituelle, puis synchronisez les ressources natives avec votre workflow Capacitor (`npx cap sync` dans le projet Capacitor).
7. Exécutez l’application sur les cibles iOS et Android et vérifiez le chargement du Worker, les réponses et les relances.

## Ressources et compatibilité

Depuis les sources : `npm ci`, puis `node release/build.mjs`. Utilisez ensuite `releases/sense-1.0.0-beta.1/capacitor/`.

La WebView doit prendre en charge les Workers, modules ES et fonctions JavaScript du moteur : ciblez iOS 16.4+ et vérifiez la WebView réellement installée sur Android. Autorisez `worker-src 'self'` dans la CSP. Les bundlers déplacent parfois les ressources : contrôlez la sortie compilée et utilisez `workerUrl` si un chemin local explicite est nécessaire.

N’utilisez pas une URL de CDN ou de serveur de réponses pour le Worker. Un chemin natif brut `file://` n’est pas une URL web : utilisez la conversion Capacitor adaptée si vous gérez de tels fichiers. Cela ne concerne pas les ressources frontend normalement embarquées.

Après une expiration ou une erreur fatale, recréez l’instance et rechargez le corpus. Les contrôles du Worker partagé ne remplacent pas les essais de l’application installée sur iOS et Android ; voir [Vérifications](VERIFICATION.md).
