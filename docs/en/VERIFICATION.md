# Verification and known limits — 1.0.0-beta.3

[Documentation](README.md) · [Français](../fr/VERIFICATION.md)

Beta 3 prepared on 9 December 2026. Verification results and boundaries are described below.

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

The automated suite contains 62 checks: 61 pass and one historical check is skipped. The December 9 real capture contains 151 French and 104 English pages; the Places indexes contain 30 and 29 pages respectively. The crawl reports five unavailable pages (two HTTP 500, two HTTP 404 and one external redirect).

Local beta 3 build checks cover FR/EN place searches in the chat, source links, language changes, validation choices and missing-index diagnostics. Synthetic tests also cover Spanish; no real Spanish corpus was validated. These are development checks, not an independent generalization measurement. Unsupported sentence constructions may still result in a refusal.

## Separate verification boundaries

The build produces web modules, the WordPress plugin, Worker assets and Swift/Kotlin/Capacitor adapter sources. Native Worker tests are not native compilation or device tests. Swift, Android, complete video playback, CSP and caches require checks on their respective targets. This release does not include a newly validated precompiled AAR.

Earlier production checks concerned beta 2. Beta 3 was tested locally with a fresh real capture; it has not yet been deployed to Pixxle Help. After upload, verify manifests, their targets, caches and the live chat. See [the beta 3 guide](BETA3.md).
