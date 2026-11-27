# Pixxle Sense — Capacitor

Adaptateur JavaScript/TypeScript sans plugin Capacitor supplémentaire. Il
s'exécute dans la WebView existante de l'application, avec un Worker dédié.
L'application fournit l'interface Ionic, Angular, React, Vue ou autre.

## Installer dans une application existante

1. Dans le laboratoire, exécuter `npm run build:adapters`.
2. Copier **tout** `dist/adapters/capacitor/`, y compris `assets/` et `types/`,
   dans votre projet, par exemple `src/vendor/sense/`.
3. Ajouter le corpus JSON compilé dans les ressources du projet.
4. Construire le frontend et synchroniser les ressources natives avec le
   workflow habituel de votre application Capacitor.

```ts
import { createCapacitorAssistant } from './vendor/sense/sense-capacitor.js';
import pack from './help-pack.json';

const assistant = createCapacitorAssistant();
await assistant.initialize({ pack }, 'Mon produit');

const response = await assistant.ask('Comment créer un compte ?');
// Afficher response.answer, response.evidence, response.links, response.media.
// Les statuts ambiguous et not_found sont des réponses normales à présenter.

await assistant.reset();
assistant.close();
```

La session est indépendante du widget web. Aucun autre mode de moteur n'est
ajouté à l'interface. La WebView doit prendre en charge Workers, modules ES et
le JavaScript moderne employé par le moteur. Pour iOS, cibler au moins 16.4 ;
sur Android, tester avec la version réellement installée de System WebView.

La configuration CSP doit autoriser les Workers locaux (`worker-src 'self'`).
Les bundlers peuvent déplacer les assets : vérifier le dossier de sortie et
les erreurs de chargement dans l'application construite. L'option `workerUrl`
permet d'indiquer explicitement le Worker local lorsque nécessaire. Ne pas
utiliser de CDN ou d'URL de serveur pour ce fichier.

Ne pas utiliser le chemin `file://` brut d'un fichier enregistré par un plugin
comme URL web. Si l'application gère de telles ressources, suivre le mécanisme
de [conversion de chemins de Capacitor](https://capacitorjs.com/docs/core-apis/web).
L'adaptateur n'a pas besoin de ce mécanisme lorsque corpus et scripts sont
embarqués dans les assets habituels du frontend.

Conserver l'instance pendant le dialogue et appeler `close()` lorsque le
composant propriétaire est détruit ou que l'utilisateur termine sa session.
Ne pas créer un Worker à chaque question. Les délais et erreurs fatales ferment
la session ; il faut alors créer une nouvelle instance et recharger le corpus.

## Vérifier

`examples/mobile-adapters.html` teste le bundle publié et son vrai Worker dans
un navigateur. Ce test ne remplace pas la construction et l'exécution d'une
application Capacitor sur iOS et Android, qui restent à réaliser.
