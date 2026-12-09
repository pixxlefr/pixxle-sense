# Installation et démarrage — Pixxle Sense 1.0.0-beta.3

> Bêta 3 : [télécharger la distribution](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.3). Voir [la migration bêta 3](BETA3.md).


[Documentation](README.md) · [English](../en/INSTALLATION.md)

## 1. Comprendre le fonctionnement

L’installation comporte deux phases :

1. **Préparer le contenu** : l’indexeur lit les pages publiques de votre site et produit un dossier JSON. Cette commande s’exécute sur votre ordinateur ou un serveur équipé de Node.js 22 ou supérieur.
2. **Publier le chat** : votre hébergement sert le widget et ce dossier JSON. Le navigateur du visiteur charge le corpus choisi et calcule les réponses sur son CPU. Node.js n’est pas nécessaire sur cet hébergement si vous y transférez les fichiers préparés ailleurs.

Il n’y a pas de compte Pixxle Sense, de clé API ou de serveur de réponses à configurer. Cette bêta n’utilise pas le GPU. La vidéo ou l’image distante conserve les éventuelles requêtes à son fournisseur.

## 2. Télécharger la bonne archive

1. Ouvrez la [release bêta 3](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.3) et téléchargez l’archive dans **Assets**, ou compilez les sources (dernière section de ce guide).
2. Utilisez **`sense-1.0.0-beta.3.zip`**, la distribution complète. Les liens automatiques « Source code » correspondent au dépôt à compiler, pas à la distribution prête à intégrer.
3. Décompressez le ZIP et ouvrez le dossier qui contient directement `index.html`, `web/`, `indexer/` et `core/`.
4. Ouvrez un terminal **dans ce dossier**. Toutes les commandes suivantes, sauf indication contraire, partent de là. Si nécessaire, tapez `cd `, puis faites glisser le dossier dans le terminal et validez.

Sous macOS/Linux, les chemins ci-dessous utilisent `/`. Sous Windows PowerShell, les commandes `node` fonctionnent aussi avec ces chemins. Pour une commande multiligne avec `\`, utilisez plutôt sa version sur une seule ligne dans PowerShell.

## 3. Essayer la démonstration locale

1. Vérifiez que Python 3 est installé : `python3 --version` sur macOS/Linux, ou `py -3 --version` sous Windows.
2. Lancez le serveur dans le dossier décompressé :

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Sous Windows :

```powershell
py -3 -m http.server 8080 --bind 127.0.0.1
```

3. Laissez ce terminal ouvert et visitez `http://127.0.0.1:8080/`.
4. Posez une question à partir de la documentation fictive affichée dans la démonstration. Cela vérifie le chargement du widget ; votre site n’est pas encore indexé.
5. Pour arrêter le serveur, utilisez **Ctrl+C** dans ce terminal. Pour conserver la démonstration ouverte, utilisez un second terminal pour l’étape suivante.

N’ouvrez pas simplement `index.html` par double-clic : les modules et Workers nécessitent HTTP(S), pas `file://`. Si le port 8080 est occupé, utilisez 8081 dans la commande et l’adresse.

## 4. Créer l’index de votre site

1. Installez Node.js 22 ou supérieur, puis vérifiez :

```sh
node --version
```

Le résultat doit être `v22.x.x` ou supérieur. L’indexeur de la distribution est déjà compilé : aucun `npm install` n’est requis pour l’exécuter.

2. Choisissez une page publique qui donne accès à votre documentation. Dans cet exemple, remplacez `https://example.com/help` par votre URL et `/help` par le chemin réel autorisé :

```sh
node indexer/sense-index.mjs https://example.com/help --include-path /help --out ./sense-index
```

L’URL de départ doit être dans le périmètre autorisé. `https://example.com` est exclue par `--include-path /help`. Si la documentation occupe tout le site, partez de sa racine et omettez `--include-path`.

Pour Pixxle Help, avec accès aux pages publiques de l’ensemble du site :

```sh
node indexer/sense-index.mjs https://help.pixxle.io --out ./sense-index
```

**Limite par défaut : 50 pages tentées au total**, toutes langues et URL de départ confondues. Par exemple, 49 pages françaises et 1 page anglaise épuisent ce budget. Pour un site de plus de 50 pages, augmentez-le explicitement :

```sh
node indexer/sense-index.mjs https://help.pixxle.io/par-service --max-pages 200 --out ./sense-index
```

Cette commande reconstruit l’index dans le même dossier. `--max-pages 200` est un plafond, pas une garantie de découvrir 200 pages. La profondeur par défaut est de 4 niveaux (`--max-depth`) ; les règles robots, les exclusions et les budgets de téléchargement restent appliqués.

3. Attendez la fin. Le terminal liste les pages traitées, les langues, les avertissements et les statistiques. Vérifiez que les pages attendues figurent dans la capture ; le budget par défaut est limité. Consultez `node indexer/sense-index.mjs --help` pour ajuster notamment `--max-pages`.
4. Vérifiez le dossier créé à côté de `indexer/` :

```text
sense-index/
  languages.json      # langues disponibles et chemins des index
  fr/index.json       # exemple : corpus français, si présent
  en/index.json       # seulement si du contenu anglais existe
  index.json          # corpus de la langue par défaut
  capture.json        # capture complète pour une reconstruction
  manifest.json       # statistiques et métadonnées
```

Les langues dépendent des contenus et de leurs métadonnées. Un index anglais n’est pas créé en traduisant le français. Voir [le guide multilingue](MULTILINGUAL.md).

L’indexeur lit le HTML public sans exécuter le JavaScript des pages ni ouvrir une session utilisateur. Les règles robots, exclusions et budgets peuvent limiter la capture. Une documentation uniquement rendue par JavaScript peut nécessiter un export HTML. Révisez les contenus avant publication : l’index téléchargé par le visiteur est public.

## 5. Tester votre index avant le transfert

1. Dans le dossier de distribution, créez un fichier **`test-sense.html`** contenant :

```html
<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Test Pixxle Sense</title></head>
<body>
  <h1>Tester mon assistance documentaire</h1>
  <script type="module" src="./web/sense-element.js"></script>
  <sense-assistant index="./sense-index/languages.json" lang="auto"
    appearance="search" response-mode="word">
  </sense-assistant>
</body>
</html>
```

2. Démarrez le serveur de l’étape 3 si nécessaire.
3. Ouvrez `http://127.0.0.1:8080/test-sense.html`.
4. Posez une question dont la réponse est explicitement présente dans une page capturée. Vérifiez le texte, la source, les liens et les médias éventuels. La recherche doit ouvrir la conversation en modal.
5. Si plusieurs langues existent, changez la langue dans le chat et testez une question dans le corpus correspondant. Le changement réinitialise la conversation.

## 6. Installer sur votre site HTML ou PHP

1. Avec votre outil de déploiement, SFTP ou gestionnaire de fichiers, copiez **tout le contenu de `web/`**, sous-dossiers compris, dans un dossier public `/sense/` de votre site.
2. Copiez **tout `sense-index/`** dans un dossier public `/sense-index/` du même site. Conservez les sous-dossiers de langue.
3. La structure publique doit ressembler à ceci :

```text
racine-publique/
  sense/
    sense-element.js
    sense-embed.js
    assets/             # Workers et autres fichiers générés
  sense-index/
    languages.json
    fr/index.json       # langues réellement générées
    index.json
    capture.json
    manifest.json
```

4. Dans votre page HTML ou le HTML produit par PHP, ajoutez le script une seule fois puis la balise là où vous souhaitez afficher la recherche :

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant index="/sense-index/languages.json" lang="auto"
  appearance="search" response-mode="word">
</sense-assistant>
```

5. Si le site est installé dans un sous-dossier, adaptez **les deux chemins** : par exemple `/mon-site/sense/sense-element.js` et `/mon-site/sense-index/languages.json`.
6. Visitez `https://votre-site/sense-index/languages.json` et `https://votre-site/sense/sense-element.js` : vous devez obtenir du JSON et du JavaScript, pas une page de connexion ou une erreur 404.
7. Ouvrez la page du chat et reproduisez vos questions de contrôle.

Les scripts, Workers et index doivent être servis avec les types MIME appropriés, depuis la même origine (protocole, hôte et port). Si une CSP est active, autorisez les modules locaux, `worker-src 'self'` et les fournisseurs de médias utilisés. Le guide [Personnalisation](CUSTOMIZATION.md) détaille le bouton (`appearance="button"`), le mot à mot, les thèmes et l’intégration à un formulaire existant.

Pour lire seulement la page courante, omettez `index` et indiquez `root="main"` ou un sélecteur réel de votre documentation. Ce fonctionnement n’indexe pas les autres pages du site.

## 7. Actualiser les contenus

1. Après une modification de la documentation, relancez la commande d’indexation de l’étape 4.
2. Contrôlez les statistiques, avertissements et réponses.
3. Transférez le nouveau dossier complet `sense-index/`, puis purgez les caches qui servent les anciens JSON. Publiez le dossier de façon cohérente pour éviter de mélanger des fichiers de captures différentes.
4. Rechargez la page du chat et vérifiez une question liée au contenu modifié.

Il n’y a pas de planification automatique incluse. Vous pouvez exécuter la commande sur un serveur et la programmer avec vos outils de déploiement. Pour reconstruire une capture hors réseau :

```sh
node indexer/sense-index.mjs --from-index ./sense-index/capture.json --out ./sense-index
```

Cette commande ne relit pas le site et ne détecte donc pas ses nouvelles modifications. Repassez les fichiers `--import-content` si vous utilisez des imports.

## 8. Résoudre les problèmes courants

| Symptôme | Vérification |
| --- | --- |
| `node: command not found` | Installer Node.js 22+ et rouvrir le terminal. |
| Fichier `indexer/sense-index.mjs` introuvable | Se placer dans la distribution décompressée ; le ZIP « Source code » doit d’abord être compilé. |
| `Start URL is excluded by path filters` | Faire correspondre l’URL de départ et `--include-path`, ou enlever le filtre si tout le site est voulu. |
| Index vide ou pages manquantes | Vérifier URL, robots, HTML disponible sans JavaScript, sélecteur, filtres et budgets. |
| Aucun chat / erreur Worker | Utiliser HTTP(S), copier tout `web/`, inspecter les erreurs réseau et la CSP du navigateur. |
| Mauvaise langue ou langue absente | Vérifier `html lang`, `hreflang`, `languages.json` et la présence de contenu dans cette langue. |
| Réponse absente ou imprécise | Vérifier les passages capturés et les preuves ; une indexation réussie ne garantit pas la compréhension de toute formulation. |

## API sans interface

Pour une interface personnalisée, chargez le JSON complet de la langue choisie et conservez une conversation entre les questions. Cet exemple suppose que `indexJSON` contient déjà le JSON analysé et que le fichier JavaScript est placé à la racine de la distribution :

```js
import {loadSiteIndex, createConversation} from './core/sense-core.js';
const index = loadSiteIndex(indexJSON);
const chat = createConversation(index.pack, {contentCorpus: index.contentCorpus});
const response = chat.ask('Comment créer un compte ?');
console.log(response.answer, response.evidence, response.links, response.media);
chat.reset();
```

Utilisez un corpus français pour cette question. L’API est synchrone : placez-la dans un Worker pour préserver la fluidité de votre interface.

## Autres intégrations et sources

- [WordPress et Elementor : installation pas à pas](WORDPRESS.md).
- [Swift](SWIFT.md), [Kotlin](KOTLIN.md), [Capacitor](CAPACITOR.md) : l’application fournit sa propre interface.
- Windows : le cœur JavaScript peut être intégré dans un Worker ; aucun adaptateur .NET/WinUI dédié n’est fourni dans cette bêta.

Pour construire depuis le dépôt GitHub (Git, Node.js 22+ et npm requis) :

```sh
git clone https://github.com/pixxlefr/pixxle-sense.git
cd pixxle-sense
npm ci
npm run typecheck
npm run build
npm test
```

La distribution est produite dans `releases/sense-1.0.0-beta.3/`, avec son ZIP à côté. Reprenez l’étape 3 depuis ce dossier. Pour reconstruire depuis les sources incluses dans le ZIP complet, placez-vous dans son dossier `source/` et exécutez `npm ci`, puis `node release/build.mjs`.

Le mode `node release/build.mjs --native` requiert aussi macOS, les outils Swift, JDK 17 et Android SDK 35 (`ANDROID_HOME` configuré). Sans ce mode, l’AAR Android n’est pas construit.

Voir [Vérifications et limites](VERIFICATION.md) avant une mise en production. La couverture linguistique est limitée, l’analyse relationnelle enrichie concerne le français, et le moteur ne réalise aucune opération sur les comptes utilisateurs. Les tests synthétiques ne sont pas une validation humaine indépendante. [Licence](../../LICENSE) · [NOTICE](../../NOTICE).

## Soutenir le projet

Nous vous conseillons de conserver la signature **Pixxle Sense [logo Pixxle] — © année en cours - Pixxle** visible dans votre intégration, avec le lien du logo vers [Pixxle](https://www.pixxle.io/). C’est une façon de remercier l’équipe Pixxle Developer et de faire découvrir le projet à d’autres développeurs.

Il s’agit d’une recommandation, pas d’une condition supplémentaire à Apache 2.0. Le masquage du pied de page reste possible ; les obligations de conservation des mentions légales prévues par la licence restent applicables.

## Index par rubrique et erreurs de crawl

La bêta 3 peut générer plusieurs index avec `--scope nom=/chemin`. Le fichier `crawl-report.json` liste les erreurs et les index générés. Voir [les commandes complètes](BETA3.md), notamment le cas Pixxle Help / Places. Téléversez aussi le dossier `apps/` ; il ne sera pas créé sur le serveur par le widget.
