# Beta 5 — relevance and customizable bubbles

Public beta dated 10 December 2026. Publishing on GitHub is separate from deployment on your website.

Ranking considers the object following an action in headings, retains explicitly requested names even when they appear in the site title, and resolves download follow-ups within the active document. These mechanisms are shared across corpora, without hard-coded Pixxle Help answers.

Bubble colors, corners, spacing, and conversation width are configurable through HTML, JavaScript, and WordPress. See [customization](CUSTOMIZATION.md).

To upgrade from beta 4, replace the complete `web/` folder (including its Worker), or update the complete WordPress plugin. Clear site/CDN caches. Existing indexes remain compatible: reindexing is not mandatory for these fixes. Keep existing settings and the shared `languages.json` index. Multilingual content, media, links, clarification choices, and cross-section access remain available.

Examples previously used to identify errors are regression tests, not independent evidence of general comprehension. Preparing this release does not change the production website.
