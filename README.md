# Pixxle Sense

**English** · [Documentation française](LISEZ-MOI.md)

Pixxle introduces **SENSE**, a project built by the **Pixxle Developer** team for developers who want to bring local conversational assistance to their websites and applications, grounded in their own content, without an LLM or an external answer API.

**Local answers from your website content, without an LLM or an external answer API.**

Pixxle Sense indexes public documentation and provides source-backed answers, procedures, links, images and videos through an embeddable conversation interface. Answers run on the visitor’s CPU, in a browser Worker. This beta does not use the GPU.

**SENSE** stands for **Situation, Environment, Navigation, Semantics & Execution**.

## Try the beta

Download the complete **1.0.0-beta.1** archive from [GitHub Releases](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.1), extract it, then serve its folder:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open `http://127.0.0.1:8080`. The included demo uses fictional documentation. Files must be served over HTTP(S) for Workers to load.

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

## Integrations and guides

[English documentation hub](docs/en/README.md)

- [Installation, WordPress, Swift, Kotlin and Capacitor](docs/en/INSTALLATION.md)
- [Branding, themes and HTML/PHP integration](docs/en/CUSTOMIZATION.md)
- [Multiple URLs, languages and publisher-provided translations](docs/en/MULTILINGUAL.md)
- [Verification results and known limits](docs/en/VERIFICATION.md)
- [WordPress and Elementor](docs/en/WORDPRESS.md)
- [Swift](docs/en/SWIFT.md), [Kotlin](docs/en/KOTLIN.md) and [Capacitor](docs/en/CAPACITOR.md)
- [Changelog](docs/en/CHANGELOG.md)

The WordPress plugin ZIP is attached to the release. Native adapters provide a local engine bridge; the host application provides its own interface.

## Build from source

```sh
npm ci
npm run typecheck
npm run build
npm test
```

The release is generated in `releases/sense-1.0.0-beta.1/`, with a complete ZIP beside it. Build tools are development dependencies; they are not required by the visitor’s browser. For native compilation, see [the installation guide](docs/en/INSTALLATION.md).

CI builds the web, portable core, standalone indexer and Worker bundles, then runs synthetic control cases for multilingual indexing, conversation, imports and widget configuration. These tests are not independent human validation. Historical research captures, reserved test annotations and private development archives are not included.

## Beta scope

French, English and Spanish documentary adapters and interface labels are available. They use finite symbolic vocabularies; the richer relational analyzer currently applies to French. Some follow-up formulations remain unsupported. This is an experimental support engine, with no guarantee of general language understanding. It does not perform account operations on behalf of the user.

## Licence and publisher

Original code and technical documentation: [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for content and trademark boundaries. Indexed website content and third-party media retain their own rights.

Published by [Pixxle](https://www.pixxle.io).
