# Installation and getting started — Pixxle Sense 1.0.0-beta.3

> Beta 3: [download the release](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.3). See [the beta 3 migration guide](BETA3.md).


[Documentation](README.md) · [Français](../fr/INSTALLATION.md)

## 1. Understand the two phases

1. **Prepare your content**: the indexer reads public website pages and produces JSON files. Run it on your workstation or a server with Node.js 22 or newer.
2. **Publish the chat**: your host serves the widget and the JSON directory as static files. The visitor’s browser loads the selected corpus and computes answers on its CPU. Node.js is not needed on that host when you upload files prepared elsewhere.

No Pixxle Sense account, API key or answer server is required. This beta does not use the GPU. Remote images and videos may contact their providers when displayed.

## 2. Download the correct archive

1. Open the [beta 3 release](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.3) and download the archive under **Assets**, or build from source (last section of this guide).
2. Use **`sense-1.0.0-beta.3.zip`**, the complete distribution. The automatic “Source code” links contain sources to build, rather than ready-to-embed bundles.
3. Extract the ZIP. Open the folder containing `index.html`, `web/`, `indexer/` and `core/` directly.
4. Open a terminal **in that folder**. All commands below start there unless stated otherwise. To change directories, type `cd ` followed by the folder’s path; quote paths containing spaces.

The examples use macOS/Linux shell syntax. On Windows PowerShell, use single-line `node` commands; the `\` line-continuation syntax used in other guides belongs to macOS/Linux shells.

## 3. Run the local demo

1. Check Python 3: `python3 --version` on macOS/Linux, or `py -3 --version` on Windows.
2. Start the server in the extracted distribution folder:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

On Windows:

```powershell
py -3 -m http.server 8080 --bind 127.0.0.1
```

3. Leave the terminal running and open `http://127.0.0.1:8080/`.
4. Ask about the fictional documentation shown in the demo. This checks the widget; it has not indexed your website yet.
5. Press **Ctrl+C** in the terminal to stop the server. To keep it running while indexing, open another terminal in the same folder.

Do not double-click `index.html`: modules and Workers need HTTP(S), not `file://`. If port 8080 is busy, use 8081 in both the command and browser address.

## 4. Create your website index

1. Install Node.js 22 or newer and verify:

```sh
node --version
```

Expect `v22.x.x` or newer. The release indexer is already bundled: running it does not require `npm install`.

2. Choose a public entry page linking to your documentation. Replace the URL and allowed path in this example:

```sh
node indexer/sense-index.mjs https://example.com/help --include-path /help --out ./sense-index
```

The starting URL must pass the filters. `https://example.com` is excluded by `--include-path /help`; start at `https://example.com/help`. If documentation occupies the entire site, start from its root and omit `--include-path`.

For the public Pixxle Help site:

```sh
node indexer/sense-index.mjs https://help.pixxle.io --out ./sense-index
```

**Default limit: 50 attempted pages in total**, shared across all languages and starting URLs. For example, 49 French pages and 1 English page exhaust this budget. For a site with more than 50 pages, increase it explicitly:

```sh
node indexer/sense-index.mjs https://help.pixxle.io/par-service --max-pages 200 --out ./sense-index
```

This command rebuilds the index in the same folder. `--max-pages 200` is a ceiling, not a guarantee of discovering 200 pages. The default depth is 4 levels (`--max-depth`); robots rules, exclusions and download budgets still apply.

3. Wait for completion. Check processed pages, languages, warnings and totals. The default crawl budget is limited: use `node indexer/sense-index.mjs --help` to adjust options such as `--max-pages`.
4. Inspect the generated folder beside `indexer/`:

```text
sense-index/
  languages.json      # available languages and index paths
  fr/index.json       # only if French content exists
  en/index.json       # only if English content exists
  index.json          # default-language corpus
  capture.json        # complete capture for rebuilding
  manifest.json       # statistics and metadata
```

Languages depend on the content and its metadata. The indexer does not translate French to create English. See [Multilingual indexing](MULTILINGUAL.md).

The indexer reads public HTML without executing page JavaScript or signing in. Robots rules, filters and budgets can limit the capture. JavaScript-only documentation may need an HTML export. Review captured content before publication: visitors can download the published index.

## 5. Test your index locally

1. Create **`test-sense.html`** in the extracted distribution folder:

```html
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pixxle Sense test</title></head>
<body>
  <h1>Test my documentation assistant</h1>
  <script type="module" src="./web/sense-element.js"></script>
  <sense-assistant index="./sense-index/languages.json" lang="auto"
    appearance="search" response-mode="word">
  </sense-assistant>
</body>
</html>
```

2. Start the HTTP server from step 3 if needed.
3. Open `http://127.0.0.1:8080/test-sense.html`.
4. Ask a question explicitly answered in a captured page. The search opens a modal conversation. Check the answer, evidence, source links and available media. Use the language actually present in your corpus; `auto` falls back to the manifest default when English is unavailable.
5. If multiple languages exist, change the chat language and test the corresponding content. Switching language resets the conversation.

## 6. Deploy to an HTML or PHP website

1. Use your deployment tool, SFTP or hosting file manager to copy **all contents of `web/`**, including subdirectories, into the public `/sense/` directory on your website.
2. Upload the **whole `sense-index/` directory** as public `/sense-index/` on the same origin. Preserve language subdirectories.
3. Confirm this layout:

```text
public-root/
  sense/
    sense-element.js
    sense-embed.js
    assets/             # generated Worker and supporting files
  sense-index/
    languages.json
    en/index.json       # languages actually generated
    index.json
    capture.json
    manifest.json
```

4. Add the script once to your HTML or PHP-generated HTML, then place the element where the search should appear:

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant index="/sense-index/languages.json" lang="auto"
  appearance="search" response-mode="word">
</sense-assistant>
```

5. For a site installed in a subdirectory, adapt **both URLs**, for example `/my-site/sense/sense-element.js` and `/my-site/sense-index/languages.json`.
6. Visit `https://your-site/sense-index/languages.json` and `https://your-site/sense/sense-element.js`. Expect JSON and JavaScript, not a sign-in page or 404.
7. Open your chat page and repeat your control questions.

Serve scripts, Workers and JSON with appropriate MIME types from the same origin (scheme, hostname and port). Your CSP must allow local modules, `worker-src 'self'` and enabled media providers. See [Customization](CUSTOMIZATION.md) for button launchers, word-by-word display, themes and connecting an existing search form.

To use only the current page instead, omit `index` and supply `root="main"` or the actual documentation selector. This does not index other pages.

## 7. Update your content

1. After changing documentation, rerun the crawl command from step 4.
2. Review warnings, totals and answers.
3. Replace the complete published `sense-index/` directory and clear caches serving stale JSON. Publish consistently to avoid mixing captures.
4. Reload the chat and test a question about the changed content.

No automatic schedule is included. You can run the indexer on a server and schedule it using your deployment tools. To rebuild an existing capture offline:

```sh
node indexer/sense-index.mjs --from-index ./sense-index/capture.json --out ./sense-index
```

This does not reread the website or detect live changes. Supply `--import-content` files again if you use imports.

## 8. Troubleshooting

| Symptom | Check |
| --- | --- |
| `node: command not found` | Install Node.js 22+ and reopen your terminal. |
| Missing `indexer/sense-index.mjs` | Change to the extracted distribution folder; build the automatic source ZIP before using its outputs. |
| `Start URL is excluded by path filters` | Match the starting URL and `--include-path`, or remove the filter for a full-site crawl. |
| Empty index or missing pages | Check URL, robots, HTML without JavaScript, selector, filters and budgets. |
| No chat or Worker error | Use HTTP(S), copy all of `web/`, and inspect browser network errors and CSP. |
| Wrong or missing language | Check `html lang`, `hreflang`, `languages.json` and the content available in that language. |
| Missing or imprecise answer | Review captured passages and evidence; successful indexing does not guarantee understanding of every formulation. |

## Headless API

For a custom interface, load the complete JSON index for the selected language and preserve one conversation between questions. This example assumes `indexJSON` is already parsed and that the JavaScript file is at the distribution root:

```js
import {loadSiteIndex, createConversation} from './core/sense-core.js';
const index = loadSiteIndex(indexJSON);
const chat = createConversation(index.pack, {contentCorpus: index.contentCorpus});
const response = chat.ask('How do I create an account?');
console.log(response.answer, response.evidence, response.links, response.media);
chat.reset();
```

Use an English corpus for this question. The API is synchronous: place it in a Worker to keep your interface responsive.

## Other integrations and source builds

- [WordPress and Elementor: step-by-step plugin installation](WORDPRESS.md).
- [Swift](SWIFT.md), [Kotlin](KOTLIN.md), [Capacitor](CAPACITOR.md): the host application supplies its own interface.
- Windows: embed the JavaScript core in an application Worker; no dedicated .NET/WinUI adapter is included.

To build from the GitHub repository, install Git, Node.js 22+ and npm, then:

```sh
git clone https://github.com/pixxlefr/pixxle-sense.git
cd pixxle-sense
npm ci
npm run typecheck
npm run build
npm test
```

The result is `releases/sense-1.0.0-beta.3/` and its ZIP. Continue at step 3 from that generated directory. For the rebuildable source included in the complete release, enter `source/`, run `npm ci`, then `node release/build.mjs`.

`node release/build.mjs --native` additionally requires macOS, Swift tools, JDK 17 and Android SDK 35 with `ANDROID_HOME` configured. Without it, the Android AAR is not built.

Read [Verification and limits](VERIFICATION.md) before production. Language coverage is limited, the richer relational analyzer currently applies to French, and no account operations are executed. Synthetic controls are not independent human validation. [License](../../LICENSE) · [NOTICE](../../NOTICE).

## Support the project

Please consider keeping **Pixxle Sense [Pixxle logo] — © current year - Pixxle** visible in your integration, with the logo linking to [Pixxle](https://www.pixxle.io/). It is a simple way to thank the Pixxle Developer team and help other developers discover the project.

This is a recommendation, not an additional Apache 2.0 licence condition. Hiding the footer remains supported; the licence’s legal-notice preservation requirements still apply.

## Category indexes and crawl errors

Beta 3 can generate multiple indexes with `--scope name=/path`. `crawl-report.json` lists errors and generated indexes. See [the complete commands](BETA3.md), including Pixxle Help / Places. Upload the `apps/` directory too; the widget does not create it on your server.
