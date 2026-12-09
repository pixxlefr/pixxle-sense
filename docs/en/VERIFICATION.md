# Verification and known limits — 1.0.0-beta.2

[Documentation](README.md) · [Français](../fr/VERIFICATION.md)

Beta 2 prepared on 9 December 2026. Verification results and boundaries are described below.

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

The local chat was checked in the browser against the real corpus: account creation procedure, French YouTube player and follow-up with both store links. DOM and static HTML extraction parity was also checked. The player loaded; complete video playback was not tested. Of 55 automated checks, 54 pass and one historical check is skipped.

## Separate verification boundaries

The build produces web modules, the WordPress plugin, Worker assets and Swift/Kotlin/Capacitor adapter sources. Native Worker tests are not native compilation or device tests. Swift, Android, complete video playback, CSP and caches require checks on their respective targets. This release does not include a newly validated precompiled AAR.

Production Pixxle Help was retested on 9 December 2026 with the corrected modules (151 FR pages, 104 EN pages). Validation choices, contextual follow-ups, topic changes, account procedures, language-matched video players, store links and out-of-domain refusal passed the tested FR/EN paths. Spanish was not available in the production language selector. Some configured labels and the video caption remain French in English mode. Full playback and mobile rendering were not verified. See [the beta 2 guide](BETA2.md) for extraction scope and limitations.

The fix was tested locally with the published FR index: validation prompt, radio selection and sourced reply. Seven additional checks cover related cards, all three choices in FR/EN/ES, genuine conflicting rules and topic changes. These corrected files were subsequently checked in production.
