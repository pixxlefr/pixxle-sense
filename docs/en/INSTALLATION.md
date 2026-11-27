# Installation — Pixxle Sense 1.0.0-beta.1

[Documentation](README.md) · [Français](../../LISEZ-MOI.md)

No Pixxle Sense account, CDN, LLM or answer server is required. The visitor’s CPU computes answers locally. The GPU is not used in this beta. Images, videos and outbound links may contact their providers when displayed or opened.

## Try the release

Download and extract the complete ZIP from [GitHub Releases](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.1). In its extracted folder, run:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open `http://127.0.0.1:8080` in a modern browser. The demo uses fictional documentation shown on the page. Use HTTP(S): opening `index.html` with `file://` will not correctly load Workers.

## Embed on a website

Copy the **entire `web/` directory**, including `assets/`, to your site, for example as `/sense/`. Add:

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant appearance="search" response-mode="word"
  title="How can we help?" lang="en" root="main">
</sense-assistant>
```

Without `index`, the widget reads accessible documentation from the current page. `root` must select the actual content. It does not automatically know every page on the website. The selected language must match the content: this is not a translation feature.

For site-wide documentation, create an index as described below, then use `index="/sense-index/languages.json"` and `lang="auto"` or an available explicit language.

Use `appearance="button"` and `button-label="Open help"` for a button launcher. Both launchers open a rounded modal with a close button and a 20 px margin. `response-mode="word"` animates the answer; `instant` displays it immediately. The element works in HTML and PHP-generated HTML. See [Customization](CUSTOMIZATION.md).

Serve JavaScript and JSON with appropriate MIME types. Your CSP must allow local modules, `worker-src 'self'` and any external media providers you enable. Apply your nonce policy to inline scripts where needed.

## Index your documentation

Use Node.js 22 or newer on your workstation **or on a server**. Node.js is not required on the website host if you upload the generated static files.

From the extracted release folder:

```sh
node indexer/sense-index.mjs https://example.com/help \
  --include-path /help --out ./sense-index
```

The starting URL must pass the path filters. A homepage such as `https://example.com` is excluded by `--include-path /help`; start from `https://example.com/help` instead.

Upload the **whole generated `sense-index/` directory** to the same origin as the widget. Regenerate and replace the index when documentation changes. Run `node indexer/sense-index.mjs --help` for filters, selectors and budgets.

The indexer crawls public HTML and eligible links/sitemaps without cookies. It does not run page JavaScript. Documentation rendered only by JavaScript may require a static HTML export. Review page counts, warnings, evidence and content before publishing.

To rebuild from an existing complete capture without another network crawl:

```sh
node indexer/sense-index.mjs --from-index previous/capture.json \
  --out ./sense-index
```

The index contains text, sources, procedures, bounded prerequisites, durations, links and media. It is checked for consistency on load; this does not replace editorial review. See [Multilingual indexing](MULTILINGUAL.md) for multiple URLs and translations.

## WordPress, mobile and native apps

- [WordPress / Elementor](WORDPRESS.md): install the dedicated plugin ZIP and add a shortcode. The plugin does not provide an automatic admin crawler.
- [Swift / iOS / macOS](SWIFT.md): local `SenseKit` package; iOS 16.4+ and macOS 13.3+.
- [Kotlin / Android](KOTLIN.md): bundled AAR or local source build; Android API 26+ and a recent System WebView.
- [Capacitor](CAPACITOR.md): bundle the complete JavaScript adapter and its Worker assets.
- **Windows / other JavaScript hosts**: embed `core/sense-core.js` in an application Worker. There is no dedicated .NET/WinUI adapter in this beta.

Adapters accept `{index: indexJSON}`, `{pack: packJSON}` or `{articles: articles}`. Prefer `index` to retain the enriched content corpus. They return structured responses; the host application supplies the interface and media rendering.

## Headless API

From the extracted release:

```js
import {loadSiteIndex, createConversation} from './core/sense-core.js';
const index = loadSiteIndex(indexJSON);
const chat = createConversation(index.pack, {contentCorpus: index.contentCorpus});
const response = chat.ask('How do I create an account?');
console.log(response.answer, response.evidence, response.links, response.media);
chat.reset();
```

Use an English corpus for this example. The API is synchronous: place it in a Worker when needed to keep the interface responsive. Preserve the conversation instance between questions.

## Build from source

From a clone of the GitHub repository:

```sh
npm ci
npm run typecheck
npm run build
npm test
```

The result is `releases/sense-1.0.0-beta.1/` and its ZIP. In the original release ZIP, rebuildable files are under `source/`: run `npm ci` and `node release/build.mjs` there. The original release source manifest retains historical laboratory metadata; the release root `package.json` and `MANIFEST.json` identify the distributed version.

To include the Android AAR and run Swift tests on a Mac with Apple tools, JDK 17 and Android SDK 35:

```sh
ANDROID_HOME=/path/to/Android/sdk node release/build.mjs --native
```

Without `--native`, Kotlin source and engine assets are included, but the AAR is not built.

## Scope and rights

The enriched relational analyzer is experimental and currently applies to French. English and Spanish use finite symbolic documentary adapters. The engine may request clarification or find no answer. It does not read the live state of an account, perform business operations or turn a minimum delay into a publication promise. Indexing does not invent rules missing from the source.

Review [Verification and known limits](VERIFICATION.md) and test your actual website, WordPress configuration and devices before production use. Synthetic controls are not independent human validation.

Code, technical documentation and the fictional demo are covered by Apache 2.0; see [LICENSE](../../LICENSE) and [NOTICE](../../NOTICE). Development models use included synthetic data. Real Pixxle Help captures and third-party media are excluded from the community archive. Each integrator provides its own corpus and retains the associated rights.

The public product name is **Pixxle Sense**. Existing identifiers such as `sense-assistant`, `sense_assistant`, `@pixxle/sense` and `SenseKit` remain compatible.
