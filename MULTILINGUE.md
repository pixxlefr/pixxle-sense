# Langues et contenus traduits — 1.0.0-beta.1

[English documentation](docs/en/MULTILINGUAL.md) · **Français**

Pixxle Sense sépare les documents par langue, sans LLM, service de traduction ou API de réponses. L’interface proposée ici est en français, anglais et espagnol. Les adaptateurs documentaires existants restent limités ; l’analyse relationnelle enrichie s’applique au français. Cette livraison ne démontre pas une compréhension générale multilingue.

## Site avec pages françaises et anglaises

```sh
node indexer/sense-index.mjs https://example.com/help --out ./sense-index
```

Les pages liées et autorisées du même domaine sont parcourues. La langue déclarée dans `<html lang="fr">` ou `<html lang="en-GB">` est conservée par contenu et regroupée en `fr` ou `en`. Les variantes régionales sont regroupées. Les traductions déclarées par `<link rel="alternate" hreflang="es" href="/es/ayuda">` dans l’en-tête ou par un lien `<a hreflang="es">` sont découvertes, même sans lien de navigation visible. Les filtres de chemin, robots et budgets restent appliqués. Un `nofollow` empêche leur suivi.

La langue du document vient en priorité de `<html lang>` (ou `xml:lang`), puis d’un `hreflang` pointant vers la page elle-même. Sans ces métadonnées, le repli historique reste `fr` : renseigner les attributs sur les pages anglaises ou espagnoles. Il ne s’agit pas d’une détection statistique du texte. Un lien vers une traduction indique une URL à visiter ; il ne traduit pas son contenu. `x-default` n’est pas une langue de corpus. Les alternates sur un autre domaine ou sous-domaine ne sont pas suivis ; ils nécessitent leur propre indexation.

Sorties :

- `capture.json` : capture source complète, avant les imports.
- `fr/index.json`, `en/index.json` et `es/index.json` (selon les langues présentes) : corpus séparés, preuves et médias recalculés par langue.
- `languages.json` : liste des index et langue par défaut.
- `index.json` et `manifest.json` : compatibilité avec les intégrations existantes, corpus de la langue par défaut uniquement.

`--default-language fr` permet de choisir la langue par défaut. Elle doit exister dans les contenus.

## Plusieurs URL de départ (site multilingue)

Les pages traduites ne sont pas toujours reliées entre elles. Indiquer explicitement chaque entrée :

```sh
node indexer/sense-index.mjs https://example.com/fr/aide \
  --url https://example.com/en/help \
  --url https://example.com/es/ayuda \
  --include-path /fr/aide --include-path /en/help --include-path /es/ayuda \
  --default-language fr --out ./sense-index
```

`--url` est répétable. On peut aussi écrire plusieurs URL à la suite de la première. L’option `--multilingual` est acceptée pour rendre l’intention explicite, mais la séparation par langue est déjà automatique. Une URL unique continue de fonctionner.

Toutes les entrées doivent partager exactement la même origine (protocole, domaine et port). Pour des sous-domaines ou domaines distincts, lancer des indexations séparées ; cette version ne les fusionne pas. Une URL de départ exclue par les filtres, avec paramètres de requête ou hors origine est refusée avant tout parcours.

Les entrées partagent une file, une déduplication et les limites globales `--max-pages` / `--max-total-bytes`. La profondeur se mesure depuis chacune des entrées. `robots.txt`, `noindex`, les filtres et les limites existantes restent appliqués ; une langue peut rester absente si ses pages sont bloquées, vides ou hors budget. Prévoir au moins autant de pages que d’entrées. Les langues sont déterminées par le contenu déclaré, pas par le nom de l’URL. L’index espagnol ne garantit pas une compréhension espagnole validée.

`capture.json` conserve la capture complète de toutes les langues **avant les imports**. Utiliser ce fichier pour une recompilation hors réseau ou pour réappliquer les traductions :

```sh
node indexer/sense-index.mjs --from-index ./sense-index/capture.json \
  --out ./sense-index
```

Conserver les fichiers `--import-content` et les réindiquer à chaque reconstruction. L’ancien `index.json` contient uniquement la langue par défaut ; il ne convient pas pour préserver les autres langues lors d’une recompilation.

## Site français, assistance anglaise sans pages anglaises

1. Indexer et préparer un fichier à traduire :

```sh
node indexer/sense-index.mjs https://example.com/help \
  --out ./sense-index --translation-template en
```

2. Ouvrir `sense-index/translations-en.json`. Pour chaque article, traduire `sourceText` dans le champ `text`, en gardant le titre Markdown. Faire vérifier les traductions. Conserver `id`, `language`, `url`, `translationOf` et `sourceSha256`. Supprimer les entrées que l’on ne souhaite pas proposer. Les champs `text` vides sont refusés.

3. Réimporter depuis la même capture :

```sh
node indexer/sense-index.mjs --from-index ./sense-index/capture.json \
  --import-content ./sense-index/translations-en.json --out ./sense-index
```

L’anglais peut ainsi exister uniquement dans l’index. La citation renvoie à la page française d’origine ; le chat signale qu’il s’agit d’une traduction fournie par l’éditeur. L’empreinte SHA-256 lie la traduction au texte source capturé. Lors d’une nouvelle indexation du site, une traduction dont la source a changé est refusée : il faut la réviser, puis repartir d’un modèle à jour. Une recompilation hors réseau ne vérifie pas si le site en ligne a changé.

Les traductions importées ne recopient pas les anciens offsets, liens et médias du texte français : cela créerait de fausses preuves. Le texte Markdown est accepté ; cette voie d’import ne garantit pas la reconstitution des liens interactifs et lecteurs multimédias de la page originale. Les ressources d’une autre langue ne sont pas ajoutées automatiquement.

## Importer du contenu anglais rédigé séparément

```json
{
  "format": "sense-content-import/1",
  "articles": [{
    "id": "english-account-guide",
    "language": "en",
    "url": "https://example.com/help/account",
    "text": "# Create an account\nTo create an account, open the application and select Create account."
  }]
}
```

Le champ `url` doit être une source publique du même domaine, désignée par l’éditeur. Cette forme ne prouve pas que le texte figure mot pour mot sur cette page : l’éditeur est responsable de son contenu. Une traduction liée au texte original doit utiliser le modèle et son empreinte. `--import-content` est répétable. Les identifiants en double, URL externes, langues invalides et textes vides sont refusés avant l’écriture de l’index.

## HTML / PHP

Servir tout le répertoire `sense-index`, puis :

```html
<script type="module" src="/sense/web/sense-element.js"></script>
<sense-assistant
  index="/sense-index/languages.json"
  lang="auto"
  appearance="search"
  design="glass">
</sense-assistant>
```

`lang="auto"` suit d’abord la langue HTML du site, puis celle du navigateur si aucune n’est déclarée ; si cette langue n’est pas disponible, la langue par défaut du manifeste est utilisée. `lang="en"` force l’anglais, même sur un site français ; `lang="es"` sélectionne de même le corpus espagnol. Une langue explicitement demandée mais indisponible provoque un état d’erreur, sans substitution silencieuse.

Dans le modal, un sélecteur permet de choisir parmi les langues publiées. Le changement recharge uniquement l’index choisi, détruit la session précédente et remet la conversation à zéro. Les questions ne sont jamais envoyées à un serveur. Les textes personnalisés (`title`, `welcome`, `placeholder`, etc.) restent tels que fournis : fournir leur traduction pour une intégration personnalisée.

## WordPress

```text
[sense_assistant index="/sense-index/languages.json" lang="auto" appearance="search" design="glass"]
```

Pour une aide anglaise sur un site français : `lang="en"`. Les fichiers JSON doivent être servis sur le même domaine que WordPress. Aucun plugin de traduction n’est obligatoire.

## Applications natives

Les adaptateurs chargent le `fr/index.json`, `en/index.json` ou `es/index.json` sélectionné par l’app. Le sélecteur du manifeste et les libellés ci-dessus concernent le widget web ; l’interface native reste à localiser dans l’application hôte.

La question peut être analysée par les adaptateurs linguistiques existants, mais elle ne déclenche pas de traduction ni de changement automatique de corpus. Choisir English pour interroger les documents anglais, Español pour les documents espagnols. Les adaptateurs symboliques ont un vocabulaire fini : une réponse correcte aux cas vérifiés ne garantit pas toutes les formulations. L’analyse relationnelle enrichie reste réservée au français.
