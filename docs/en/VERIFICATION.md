# Verification — 1.0.0-beta.5

10 December 2026: complete distribution build, TypeScript, attribution headers and PHP syntax passed. 75 automated tests passed, zero failed, one historical test skipped. Sixteen regression cases passed against unchanged copies of the live Pixxle Help FR/EN indexes. Spanish uses synthetic controls; no Spanish production index was available.

Browser checks: search with radio clarification, English account creation followed by download/store links, modern/glass bubbles and word-by-word display were tested locally with real indexes. On help.pixxle.io, bubbles, colors, 800 px width, Nunito and the explicitly requested Business Manager login procedure were verified. A general question may offer clarification across applications: the chat retains access to all documentation.

No new complete crawl or native compilation was run for this update. Native resources were rebuilt; physical devices and actual video playback require separate checks. Regression and synthetic controls are not independent human validation or evidence of general comprehension. Existing indexes remain compatible.

## Previous verification

# Verification and known limits — 1.0.0-beta.4

[Documentation](README.md) · [Français](../fr/VERIFICATION.md)

Beta 4 prepared on 9 December 2026. Verification results and boundaries are described below.

## Reproducible checks

```sh
npm ci
npm run check:headers
npm run typecheck
npm run build
npm test
```

The suite covers multi-entry indexing and `hreflang`, FR/EN/ES partitions, exact provenance, imports, web/native Workers, the portable core, release archives and hashes, clarification links and widget options. Twelve additional regressions cover CMS extraction, FAQ content, tables and headings, procedure paragraphs, local resources and FR/EN/ES follow-ups.

One historical check requires the private experiment-1 archive; it is explicitly skipped when that archive is absent. No experiment-1 result was modified. Reserved final-test answers were not consulted.

A real Pixxle Help capture is used locally for exploratory verification and is excluded from the community distribution. Development tests do not constitute independent human validation.

The automated suite contains 70 checks: 69 pass and one historical check is skipped. The December 9 fresh capture contains 151 French and 104 English pages. The crawl reports five unavailable pages (two HTTP 500, two HTTP 404 and one external redirect).

Sixteen real FR/EN cases and four validation follow-ups passed using the shipped core with exact evidence verification. Browser trials confirmed that two sections can share one index while preferring their respective guides, and can retrieve a cross-section guide. Synthetic tests cover FR/EN/ES section preferences, language partitions, legacy indexes, URL changes, Worker transport, and explicit scopes. No real Spanish corpus was validated. These are development checks; unsupported constructions may still result in a refusal.

## Separate verification boundaries

The build produces web modules, the WordPress plugin, Worker assets and Swift/Kotlin/Capacitor adapter sources. Native Worker tests are not native compilation or device tests. Swift, Android, complete video playback, CSP and caches require checks on their respective targets. This release does not include a newly validated precompiled AAR.

Earlier production checks concerned beta 2. Beta 4 was tested locally with a fresh real capture; it has not yet been deployed to Pixxle Help. After upload, verify manifests, their targets, caches and the live chat. See [the beta 4 guide](BETA4.md).
