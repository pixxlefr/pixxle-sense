# Pixxle Sense 1.0.0-beta.4

## 1.0.0-beta.5 — 2026-12-10

- Improve action/object ranking and download follow-ups without discarding explicit site/product terms.
- Add optional chat bubbles, message colors, radius, spacing and width for HTML, JavaScript and WordPress.
- Preserve existing indexes, themes, rich responses and cross-section access.

- General multilingual index with URL branches and content-link relationships.
- Automatic current-page preference for equally relevant answers; cross-section sources remain searchable.
- Compatible legacy indexes, explicit scopes, media, links, clarification choices and existing adapters.
- [Beta 4 installation and migration](BETA4.md).

# Pixxle Sense 1.0.0-beta.3

- Procedure selection using the main heading’s action and document context.
- Explicit category indexes with `--scope`, crawl failure reports and missing-index diagnostics.
- [Beta 3 installation and migration](BETA3.md).

# Pixxle Sense 1.0.0-beta.2

- Validation clarification with three radio choices and filtering of related-article summaries to avoid false rule conflicts.
- Shared structured extraction for browser and indexer: CMS content, FAQ, lists, tables and heading hierarchy.
- Complete procedure sections, passage-scoped resources and videos filtered by declared language.
- Contextual FR/EN/ES follow-ups and reproducible distribution checks.
- A fresh crawl is required. [Migration and limits](BETA2.md).

# Pixxle Sense 1.0.0-beta.1

[Documentation](README.md) · [Français](../fr/CHANGELOG.md)

First public beta of Pixxle Sense, presented by the Pixxle Developer team under the Apache License, Version 2.0.

## Features

- Source-backed documentary answers computed locally on the user’s CPU, without an LLM or an external answer API.
- Website indexer with multiple starting URLs, `hreflang` discovery and separate language indexes.
- French, English and Spanish interface and documentary retrieval, using the content available in each language.
- HTML/PHP integration, with a search bar or button opening a modal conversation.
- Configurable themes, colors and site identity; instant or word-by-word answer display.
- Structured answers with links, images, videos and clarification choices when supported by the sources.
- WordPress plugin and Swift, Kotlin and Capacitor adapters.

## Beta limitations

Language coverage remains limited; the richer relational analyzer currently applies to French. Some conversational follow-ups remain unsupported. The engine does not translate content automatically or execute user account operations.

Technical checks do not constitute independent human validation. See the verification report for tested behavior and known limitations.
