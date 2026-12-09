# Beta 4 — general index and section context

[Documentation](README.md) · [Français](../fr/BETA4.md)

## Simple installation

1. Download `sense-1.0.0-beta.4.zip` from the [release Assets](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.4).
2. Back up your deployed files and indexes.
3. Replace the entire `web/` directory, including Workers, or install `sense-local-1.0.0-beta.4.zip` for WordPress. Keep your configuration and customization.
4. From the extracted distribution, using Node.js 22 or newer, run for example:

```sh
node indexer/sense-index.mjs https://help.pixxle.io/ \
  --url https://help.pixxle.io/en \
  --max-pages 500 --max-depth 8 --max-total-bytes 100000000 \
  --out ./sense-index
```

5. Upload the entire generated `sense-index/` directory to the public site root.
6. Configure **every** widget with `index="/sense-index/languages.json"`. For WordPress, use your integration’s `index` field or attribute. An older widget pointing to `/sense-index/apps/pixxle-places/languages.json` therefore needs reconfiguration if you choose the general index.
7. Purge module, Worker and JSON caches. Check the manifest, its FR/EN targets and a conversation from each section.

Crawl limits remain configurable; inspect `crawl-report.json` for unavailable pages and budget warnings. Multiple starting URLs and `hreflang` alternates remain supported. The command does not upload files to your server.

## How context works

Each language index includes a `sense-site-structure/1` structure: documents, URL branches and relationships between indexed content links. The widget automatically passes the current page URL, including URL changes within a web application.

When several answers share the best score, the engine prefers documents belonging to the current page, its content links or its branch. Repeated generic links are filtered using a frequency heuristic. Global crawler navigation does not assign document topics. A homepage or a foreign origin does not force a preference.

**Context does not restrict the corpus.** A validation rule located elsewhere remains available; a stronger documentary match retains priority. Exact evidence, vocabulary constraints and refusal checks still apply. This change does not establish universal website understanding.

## Compatibility and scopes

Older indexes remain readable: structure is rebuilt locally from validated articles. A fresh crawl retrieves current content and persists the metadata in the files. There is no automatic translation.

`--scope name=/path` remains available for deliberately restricted corpora; repeat the name for multiple paths. These indexes live under `sense-index/apps/name/`. They cannot answer from excluded documents. See [advanced commands](BETA3.md). No `apps/` directory is created without an explicit scope, and a missing index never silently falls back to another corpus.

For the portable core, `createConversation(pack, {pageUrl: "https://example.com/apps/guide"})` enables this preference. The native JSON protocol also accepts `pageUrl` at initialization. Existing calls without this option remain compatible; Swift, Kotlin and Capacitor adapters are retained.

## Retained features and verification

FR/EN/ES, multiple URLs, `hreflang`, links, images, videos, clarification choices, themes, colors, site-loaded fonts, CSS isolation, instant/word-by-word display, WordPress and native bridges remain available.

On December 9, 2026, a fresh Pixxle Help capture retrieved 255 pages (151 FR, 104 EN). Sixteen FR/EN cases and four follow-ups were verified using the shipped core and exact evidence spans. The chat was tested across two sections sharing one index, including access to a cross-section guide. Five source-site failures are recorded in the crawl report.

Synthetic checks also cover Spanish. These are not independent human validation. Publishing on GitHub does not deploy this version to Pixxle Help. See [limits](VERIFICATION.md).
