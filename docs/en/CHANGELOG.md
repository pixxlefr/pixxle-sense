# Pixxle Sense 1.0.0-beta.1 — community distribution

[Documentation](README.md) · [Français](../../CHANGELOG.md)

The first public beta derives from internal development beta 15. Public numbering restarts at 1; internal development archives remain local and separate.

Pre-distribution fixes:

- Discover translations through head-level `hreflang` links; normalize regional language tags and use a self-referencing alternate when `html lang` is missing.
- Invalidate earlier crawler configuration caches so new captures use alternate discovery.
- Extend general Spanish procedural vocabulary with imperative forms.
- Add Spanish widget/media labels and localize media controls in English.
- Test the CLI, portable core and distributed Workers in FR/EN/ES, with evidence restricted to the chosen corpus.

Repository documentation now also includes English installation, customization, multilingual, WordPress, native-adapter and verification guides. This documentation update does not change the engine or replace already-published release archives.

## Internal development history

### Beta 15

- Rename the public product to Pixxle Sense across the widget, WordPress, preview and documentation.
- Preserve `sense-assistant`, `sense_assistant`, filenames and APIs for compatibility.

### Beta 14

- Refine the publisher signature: only the Pixxle logo links to the website; copyright is bold and the current year is calculated locally.

### Beta 13

- Add the publisher signature with the supplied Pixxle vector logo, a link to `https://www.pixxle.io/` and copyright.
- Bundle the theme-colored logo locally, independently of site-header branding.
- Preserve customization, hiding and the signature after a language switch.

### Beta 12

- Accept multiple starting URLs through repeated `--url` or positional arguments; optional explicit `--multilingual` flag.
- Share crawl queue, deduplication, global budgets, path filters and robots/noindex rules across same-origin entries.
- Preserve all source languages in `capture.json` for offline rebuilding/imports while retaining a compatible default-language index.

### Beta 11

- Add separate language indexes and `languages.json`, while retaining default-index compatibility.
- Import publisher-provided content/translations with templates, source fingerprints and stale-translation rejection.
- Add the language selector, FR/EN interface and HTML/WordPress `lang`; load only the chosen corpus and reset the session on language changes.
- Keep French relational normalization out of English sessions. No LLM or automatic translation.

### Beta 10

- Center the glass input capsule with a 900 px maximum width, integrated circular send button and vector arrow.
- Remove the double input outline and full-width input strip; retain mobile adaptation and accessible labels.

### Beta 9

- Use pill-shaped text buttons and accessible circular 44 px close/send buttons for glass; round inputs/selectors.
- Preserve blur/transparency and the modern style.

### Beta 8

- Increase glass transparency with 52% light / 60% dark main-tint opacity, 48 px blur and 180% saturation.
- Add subtle highlights and translucent controls; preserve reduced-transparency preferences and opaque fallback.

### Beta 7

- Add modern and glass presets combined with light/dark palettes.
- Add validated HTML/PHP and WordPress `design`, `background` and `color`, plus equivalent JavaScript options.
- Add preview style/color controls and copyable markup; keep the documentary engine and frozen research data unchanged.

### Beta 6

- Add the HTML/PHP `<sense-assistant>` element with search or button launchers.
- Use a shared modal with 20 px margins/corners, close and conversation resume.
- Add instant/word-by-word display, a Show all control and reduced-motion handling.
- Add WordPress `appearance`, `button_label` and `response_mode`, preserving the JavaScript API.
- Provide a standalone two-element demo without changing the answer engine.

### Beta 5

- Add conversational search with inline or large-modal responses, full screen on mobile in that presentation.
- Preserve conversation, Escape dismissal and restored focus.
- Add `open`, `close`, `submit` APIs for existing forms and WordPress `presentation` / `display` options.

### Beta 4 and earlier beta bundles

- Add configurable site identity, greeting, input, accent, theme and branding to web/WordPress widgets.
- Validate presentation inputs without arbitrary HTML/CSS and adapt button-text contrast.
- Offer radio-button clarification choices derived from retrieved passages, then display the chosen tutorial.
- Align web, WordPress, Capacitor and Swift/Kotlin engine assets with the relational laboratory chat and enriched indexing corpus.
- Add bounded French relational analysis, dialogue context and cited validation prerequisites without inventing delays.
- Extract passages, procedures, durations, links and media with exact evidence; attach a procedure video from the same source page.
- Distribute a standalone Node indexer and local bundles without CDN or answer API dependencies.
- Include source and synthetic development models; exclude real Pixxle captures and reserved annotations.

This remains a documentary-technology beta with limited language coverage. Technical controls do not demonstrate general understanding or independent human validation.
