# Beta 2 — migration and scope

[Documentation](README.md) · [Français](../fr/BETA2.md)

Public beta 2, prepared on 9 December 2026. Beta 1 remains available. [Download beta 2](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.2).

## Improvements

- Visible CMS text in `div`/`span`, FAQ content in `details`/`summary`, definition lists and table rows.
- Preserved heading hierarchy, distinguishing equally named subsections. Separate paragraphs, with ordered lists kept together.
- Procedures combine paragraphs within a section whose heading names the requested action, up to 12,000 characters. Each passage keeps exact evidence; the next section stays separate.
- Links and media attached to local passages, with caption and declared language when available. Adjacent action badges retain their links.
- Shared extraction for DOM capture and the Node.js indexer.
- Follow-ups starting with “Et”, “And” or “Y” stay in the current document when it supports every query term. An explicit new topic remains possible.
- Videos explicitly in another language are excluded. Legacy resources without language metadata remain compatible and require reindexing to benefit from filtering.

## Fix following production tests

Recognised related-article HTML regions retain links for discovery but are excluded from answer passages. Existing indexes remain usable through a filter on FR/EN/ES navigation headings; reindexing also applies the extraction fix. Genuinely distinct rules still produce a conflict.

Validation confirmation requests offer three radio choices: confirmed, no confirmation received, or “I do not know”. A selection represents the user’s report and does not verify account state. A claim-processing deadline is never inferred to be a publication deadline.

## Update Pixxle Help

1. Back up the deployed `web/` directory and index so you can restore beta 1.
2. Extract `sense-1.0.0-beta.2.zip` into a new directory. Use its indexer; `--from-index` alone cannot recover information missing from the old HTML extraction.
3. Run a fresh crawl from that directory. This is bounded; adjust budgets based on warnings:

```sh
node indexer/sense-index.mjs https://help.pixxle.io/ --url https://help.pixxle.io/en --max-pages 500 --max-depth 8 --out ./sense-index
```

4. Check pages, languages, errors, truncation and warnings. Discovery follows links, sitemaps and `hreflang`; unlinked or JavaScript-only content may remain unavailable.
5. For direct module integration, replace the **entire** `web/` directory, including `assets/` and Workers. If the site actually uses the WordPress plugin, replace that plugin with `wordpress/sense-local-1.0.0-beta.2.zip` instead. Do not mix versions.
6. Upload the entire `sense-index/` output to the existing index location, preserving `languages.json`, `fr/`, `en/` and any other generated language directories. Keep the existing `index` attribute if its URL is unchanged.
7. Purge module, Worker and JSON caches, including CDN and any service worker. Reload in a fresh session.
8. Test the updated deployment using the verification checklist. Replacing local files does not deploy them to your website.

## Limits

More extraction does not establish universal understanding. Vocabulary and reasoning remain bounded. Tables are read as rows; not every relation between cells is interpreted. There is no JavaScript execution in the indexer, OCR, video/audio transcription or automatic PDF ingestion. JSON-LD scripts are not interpreted. This version computes answers on the visitor’s CPU and does not require GPU acceleration.

Use `--content-selector` to target documentation and `data-sense-ignore` to exclude ancillary content. Missing, hidden, out-of-scope or ambiguous information must not be invented. Synthetic development tests are not independent human validation.
