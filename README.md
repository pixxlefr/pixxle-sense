# Pixxle Sense

> Public beta 5. [Migration and validation](docs/en/BETA5.md) · [Migration et vérification](docs/fr/BETA5.md). [Published releases](https://github.com/pixxlefr/pixxle-sense/releases).


<img src="release/sense-logo.png" width="96" height="96" alt="Pixxle Sense">

[English documentation](docs/en/README.md) · [Documentation française](docs/fr/README.md)

Pixxle introduces **SENSE**, a project built by the **Pixxle Developer** team for developers who want to bring local conversational assistance to their websites and applications, grounded in their own content, without an LLM or an external answer API.

**Local answers from your website content, without an LLM or an external answer API.**

Pixxle Sense indexes public documentation and provides source-backed answers, procedures, links, images and videos through an embeddable conversation interface. Answers run on the visitor’s CPU, in a browser Worker. This beta does not use the GPU.

**SENSE** stands for **Situation, Environment, Navigation, Semantics & Execution**.

## Try the beta

Download **sense-1.0.0-beta.5.zip** from the [beta 5 release](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.5), or run `npm ci` and `npm run build` from source to create it. [Published releases](https://github.com/pixxlefr/pixxle-sense/releases) remain available. Extract the archive, then serve its folder:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open `http://127.0.0.1:8080`. The included demo uses fictional documentation. Files must be served over HTTP(S) for Workers to load. For exact download, folder, indexing and deployment steps, follow the [English guide](docs/en/INSTALLATION.md) or [guide français](docs/fr/INSTALLATION.md).

## Index and embed your documentation

Use Node.js 22 or newer to run the standalone indexer included in the release:

```sh
node indexer/sense-index.mjs https://example.com/fr/help \
  --url https://example.com/en/help \
  --url https://example.com/es/help \
  --out ./sense-index
```

Starting URLs must share the same origin. The indexer follows eligible public HTML links and `hreflang` alternates, respects robots and path filters, and produces separate language indexes. It does not execute JavaScript to render pages or translate their text.

Upload the generated `sense-index/` directory and the release’s complete `web/` directory to your site, then add:

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant
  index="/sense-index/languages.json"
  lang="auto"
  appearance="search"
  response-mode="word">
</sense-assistant>
```

Serve the JSON and script assets from the same origin. Use `appearance="button"` for a button launcher. Both launchers open the conversation modal. The browser downloads the selected corpus and computes answers locally; remote media can contact their providers when displayed.

## Documentation / Documentation

Choose your language. Both guides cover the same public beta, including installation, indexing and the first conversation.

Choisissez votre langue. Les deux documentations expliquent pas à pas l’installation, l’indexation et la première conversation.

| Guide | English | Français |
| --- | --- | --- |
| Documentation home / Accueil | [English](docs/en/README.md) | [Français](docs/fr/README.md) |
| Installation and getting started / Installation et démarrage | [Step by step](docs/en/INSTALLATION.md) | [Pas à pas](docs/fr/INSTALLATION.md) |
| WordPress and Elementor | [English](docs/en/WORDPRESS.md) | [Français](docs/fr/WORDPRESS.md) |
| Customization / Personnalisation | [English](docs/en/CUSTOMIZATION.md) | [Français](docs/fr/CUSTOMIZATION.md) |
| Multilingual indexing / Indexation multilingue | [English](docs/en/MULTILINGUAL.md) | [Français](docs/fr/MULTILINGUAL.md) |
| Swift: iOS and macOS | [English](docs/en/SWIFT.md) | [Français](docs/fr/SWIFT.md) |
| Kotlin: Android | [English](docs/en/KOTLIN.md) | [Français](docs/fr/KOTLIN.md) |
| Capacitor | [English](docs/en/CAPACITOR.md) | [Français](docs/fr/CAPACITOR.md) |
| Verification and limits / Vérifications et limites | [English](docs/en/VERIFICATION.md) | [Français](docs/fr/VERIFICATION.md) |
| Changelog | [English](docs/en/CHANGELOG.md) | [Français](docs/fr/CHANGELOG.md) |

The WordPress plugin ZIP is attached to the release. Native adapters provide a local engine bridge; the host application provides its own interface.

## Build from source

```sh
npm ci
npm run typecheck
npm run build
npm test
```

The release is generated in `releases/sense-1.0.0-beta.5/`, with a complete ZIP beside it. Build tools are development dependencies; they are not required by the visitor’s browser. For native compilation, see [the installation guide](docs/en/INSTALLATION.md).

CI builds the web, portable core, standalone indexer and Worker bundles, then runs synthetic control cases for multilingual indexing, conversation, imports and widget configuration. These tests are not independent human validation. Historical research captures, reserved test annotations and private development archives are not included.

## Beta scope

French, English and Spanish documentary adapters and interface labels are available. They use finite symbolic vocabularies; the richer relational analyzer currently applies to French. Some follow-up formulations remain unsupported. This is an experimental support engine, with no guarantee of general language understanding. It does not perform account operations on behalf of the user.

## Support the project

Please consider keeping **Pixxle Sense [Pixxle logo] — © current year - Pixxle** visible in your integration, with the logo linking to [Pixxle](https://www.pixxle.io/). It is a simple way to thank the Pixxle Developer team and help other developers discover the project.

This is a recommendation, not an additional Apache 2.0 licence condition. Hiding the footer remains supported; the licence’s legal-notice preservation requirements still apply.

## Licence and publisher

Original code and technical documentation: [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for content and trademark boundaries. Indexed website content and third-party media retain their own rights.

Published by [Pixxle](https://www.pixxle.io).
