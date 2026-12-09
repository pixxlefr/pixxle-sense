# Languages and translated content — 1.0.0-beta.3

[Documentation](README.md) · [Français](../fr/MULTILINGUAL.md)

Pixxle Sense separates documents by language without an LLM, translation service or answer API. The widget interface is available in French, English and Spanish. Documentary adapters remain limited; the richer relational analyzer applies to French. This beta does not demonstrate general multilingual understanding.

Commands below run from the extracted release folder.

## Language metadata and discovery

```sh
node indexer/sense-index.mjs https://example.com/help --out ./sense-index
```

Eligible linked pages on the same origin are crawled. Tags such as `<html lang="fr">` and `<html lang="en-GB">` are retained and normalized to `fr` and `en`; regional variants share an index.

Translations declared by `<link rel="alternate" hreflang="es" href="/es/help">` in the document head or `<a hreflang="es">` are discovered even without a visible navigation link. Path filters, robots rules and budgets still apply. `nofollow` prevents following these links.

Document language is determined in this order:

1. `<html lang>` or `xml:lang`.
2. A `hreflang` alternate pointing to the page itself.
3. The historical `fr` fallback if no valid metadata is available.

Set language attributes on English and Spanish pages. This is metadata-based detection, not statistical text-language detection. A translation link identifies a page to visit; it does not translate it. `x-default` is not a corpus language. Alternates on another domain or subdomain are not followed and require separate indexing.

Generated files:

- `capture.json`: complete source capture before imports.
- `fr/index.json`, `en/index.json`, `es/index.json`, as applicable: isolated corpora with evidence and media recalculated for each language.
- `languages.json`: index mapping and default language.
- `index.json` and `manifest.json`: compatibility files containing only the default-language corpus.

Use `--default-language fr` to choose a default that exists in the content.

## Multiple starting URLs

Translated pages may not link to each other. Supply each entry explicitly:

```sh
node indexer/sense-index.mjs https://example.com/fr/help \
  --url https://example.com/en/help \
  --url https://example.com/es/help \
  --include-path /fr/help --include-path /en/help --include-path /es/help \
  --default-language fr --out ./sense-index
```

Repeat `--url`, or place multiple positional URLs after the first one. The optional `--multilingual` flag makes the intent explicit; partitioning already happens automatically. A single starting URL remains supported.

All entries must have the same **scheme, hostname and port**. Different domains or subdomains need separate crawls; this version does not merge them. Starting URLs with query parameters, outside the origin or excluded by path filters are rejected before crawling.

Entries share a queue, deduplication and global `--max-pages` / `--max-total-bytes` budgets. Depth is measured from each seed. `robots.txt`, `noindex`, filters and existing limits remain enforced. A language can be absent if pages are blocked, empty or outside the budget. Allow at least as many pages as starting URLs. Language comes from declared metadata, not URL names. Having an index does not guarantee validated understanding of every formulation in its language.

For offline reconstruction, retain the complete capture:

```sh
node indexer/sense-index.mjs --from-index ./sense-index/capture.json \
  --out ./sense-index
```

Keep imported content files and pass `--import-content` again on every rebuild. The compatibility `index.json` contains only the default language and cannot preserve all languages on its own.

## English assistance for a French-only website

Prepare a translation template:

```sh
node indexer/sense-index.mjs https://example.com/help \
  --out ./sense-index --translation-template en
```

Open `sense-index/translations-en.json`. Translate each article’s `sourceText` into its `text` field, including the Markdown title. Have the translation reviewed. Preserve `id`, `language`, `url`, `translationOf` and `sourceSha256`. Remove unwanted entries; empty `text` values are rejected.

Import it against the same capture:

```sh
node indexer/sense-index.mjs --from-index ./sense-index/capture.json \
  --import-content ./sense-index/translations-en.json --out ./sense-index
```

English can exist only in the index. Citations point to the original French page, and the widget identifies publisher-provided translations. The SHA-256 fingerprint ties the translation to the captured source. A later crawl rejects a translation whose source has changed: review it and create an updated template. Offline rebuilding does not check whether the live site changed.

Imports do not copy French offsets, links or media into translated text: that would create invalid evidence. Markdown text is supported, but this import route does not guarantee reconstruction of the source page’s interactive links or media players. Resources from another language are not added automatically.

## Independently authored English content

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

The publisher must specify a public same-origin reference URL. This form does not prove the text appears verbatim at that URL; its content is the publisher’s responsibility. Use the translation template and source fingerprint for translations linked to captured text. `--import-content` is repeatable. Duplicate IDs, external URLs, invalid languages and empty text are rejected before output is written.

## HTML / PHP

Serve the entire generated `sense-index/` directory and copy the complete release `web/` directory to `/sense/`:

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant index="/sense-index/languages.json"
  lang="auto" appearance="search" design="glass">
</sense-assistant>
```

`lang="auto"` uses the page’s HTML language, or the browser language if none is declared, then falls back to the manifest default if unavailable. `lang="en"` and `lang="es"` explicitly select those corpora. Explicitly requesting an unavailable language causes an error rather than silently substituting another corpus.

The modal shows a selector when several languages are published. Changing it downloads only the selected corpus, destroys the previous session and resets the conversation. The widget does not send questions to an answer server. Custom text options such as `title`, `welcome` and `placeholder` remain exactly as supplied: provide your own translations for them.

## WordPress and native apps

```text
[sense_assistant index="/sense-index/languages.json" lang="auto" appearance="search" design="glass"]
```

Use `lang="en"` for English assistance on a French page. JSON files must be served from the WordPress origin. A translation plugin is not required.

Native apps load their chosen `fr/index.json`, `en/index.json` or `es/index.json`. The manifest selector and localized labels above belong to the web widget; the host app localizes its native interface.

Question analysis does not automatically translate content or switch the corpus. Select English for English documents and Español for Spanish documents. Finite symbolic vocabularies cannot cover every formulation; the richer relational analyzer remains French-only.
