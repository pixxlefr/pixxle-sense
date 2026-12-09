# Beta 3 — indexing and document selection

[Documentation](README.md) · [Français](../fr/BETA3.md)

This release keeps the local engine without an LLM. Earlier beta archives remain available.

## Fixes

- An action named in a guide’s main heading takes priority over an incidental action inside a different procedure.
- Sections from the same document provide missing context; source paths can identify the product. Unknown words remain constraints, and answers retain exact evidence.
- Explicit category indexes are generated from one capture with `--scope name=/path`, without crawling again for each category.
- `crawl-report.json` exposes statuses, failures, warnings and category index paths. Unavailable pages produce a visible warning.
- A missing index reports its path and HTTP status. The widget never silently replaces the requested corpus with the general index.

## Install the update

1. Download `sense-1.0.0-beta.3.zip` from the [release Assets](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.3).
2. Back up your deployed web directory and indexes.
3. Replace the entire `web/` directory, including Workers, or install the beta 3 WordPress plugin ZIP. Do not mix versions.
4. Generate the indexes below and upload the **entire** `sense-index/` directory, including `apps/`.
5. Purge module, Worker and JSON caches, then verify manifests and FR/EN chat paths.

## One crawl, multiple categories

Generic example: scope paths identify included content, rather than crawl starting pages.

```sh
node indexer/sense-index.mjs https://example.com/fr/help --url https://example.com/en/help --scope catalog=/fr/help/catalog --scope catalog=/en/help/catalog --max-pages 500 --out ./sense-index
```

The general index remains at `sense-index/languages.json`. The category index is generated at `sense-index/apps/catalog/languages.json`. Set the category widget’s `index` attribute to the latter path. Repeating a name adds paths to that corpus; different names create separate corpora. Prefixes respect path segment boundaries: `/help/catalog` does not include `/help/catalog-other`.

Pages must have been discovered and allowed by crawl filters. An empty scope fails before indexes are written. To regenerate categories from an existing capture:

```sh
node indexer/sense-index.mjs --from-index ./sense-index/capture.json --scope catalog=/fr/help/catalog --scope catalog=/en/help/catalog --out ./sense-index
```

Include any required cross-category guides as well; management instructions may live elsewhere on the site. The tool does not infer a universal taxonomy or automatically create categories without configuration.

## Pixxle Help / Places example

```sh
node indexer/sense-index.mjs https://help.pixxle.io/ --url https://help.pixxle.io/en --scope pixxle-places=/par-service/pixxle-places --scope pixxle-places=/en/par-service/pixxle-places --scope pixxle-places=/pixxle-places --scope pixxle-places=/en/pixxle-places --scope pixxle-places=/pixxle-business-manager/articles/ajouter-ou-revendiquer-votre-fiche-detablissement-sur-pixxle --scope pixxle-places=/en/pixxle-business-manager/articles/add-or-claim-your-business-listing-on-pixxle --max-pages 500 --max-depth 8 --max-total-bytes 100000000 --out ./sense-index
```

After uploading, verify `/sense-index/apps/pixxle-places/languages.json` and its FR/EN targets. Changing local files does not upload them to your server.

## Errors and limits

HTTP 404 and 500 errors come from the source site. SENSE reports them and continues other pages; it does not repair site routes. Login pages, external redirects and excluded content are not imported by bypassing their restrictions. A crawl without budget warnings does not establish exhaustive coverage.

No automatic translation, OCR, video transcription or JavaScript rendering. Synthetic checks and Pixxle Help trials are development evidence, not independent human validation. See [verification](VERIFICATION.md).
