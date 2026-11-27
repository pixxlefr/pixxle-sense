# Verification and known limits — 1.0.0-beta.1

[Documentation](README.md) · [French report](../../VERIFICATION.md)

This is the first public distribution beta, derived from internal development beta 15. Public numbering restarts at 1. The checks below describe beta preparation on **27 November 2026**; they are bounded technical evidence, not a guarantee for every integration or question.

## Public repository checks

The public source repository has a reproducible workflow:

```sh
npm ci
npm run typecheck
npm run build
npm test
```

Its test command runs **23 control tests**: 14 locale/indexing/conversation tests and 9 widget/publisher/configuration/animation tests. GitHub Actions builds and tests the web widget, portable core, standalone indexer and Worker bundles. These controls use synthetic fixtures and do not constitute independent human validation.

The published complete ZIP, WordPress plugin ZIP and SHA256SUMS are attached to the [release](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.1). GitHub’s asset SHA-256 digests were checked against the verified local archives at publication.

## Historical release preparation checks

The full local laboratory performed additional checks before the release was published:

- **31 Node tests** covering distribution integrity, isolated language corpora, multi-entry FR/EN/ES crawls, global budgets, deduplication, imports, stale source fingerprints, origin restrictions, locale selection, selected-corpus loading, documentary conversation and existing widget controls.
- A local HTTP site exposed translations only through head-level `hreflang` alternates. Tests checked `html lang` priority, self-referencing fallback, regional tags, robots/nofollow and same-origin scope. Questions, follow-ups and abstentions were checked against each language partition, with exact evidence offsets. The portable core and web/native Workers used the same corpora.
- A fresh crawl of `https://help.pixxle.io` captured **33 pages, 198 sections, 98 media items and 307 structured links**, without warnings. Account creation, including its video, and establishment creation were retrieved from that index. This site capture supplied French only.
- The **66 frozen experiment-1 files** remained byte-identical. Reserved final-test answers were not used to tune this delivery.
- TypeScript checking succeeded.
- PHP syntax and **40 shortcode contract checks** passed in a simulated WordPress runtime, including language and customization attributes.
- **2 Swift tests on macOS** passed. The Android AAR compiled with SDK 35; a Kotlin deprecated-API warning remained.
- Earlier browser checks, performed in development beta 11, covered French account creation with the YouTube player loaded, switching to English, session reset, English answers and English labels. Demo translations were AI-authored and not human-validated.
- Modern/glass interactions and dimensions were checked in development betas 6–10. Development beta 14 checked the Pixxle signature in dark/light glass and after a language switch. These are historical browser checks, not new physical-device tests.
- Preflight checks also ran against the extracted distribution ZIP.

Private laboratory checks that depend on real Pixxle captures or frozen research files cannot all be reproduced from the public repository. Those captures and reserved annotations are intentionally excluded.

## Known limits

The tests verify specific behavior, not general multilingual understanding. The richer relational analyzer currently applies to French. English and Spanish use finite symbolic vocabularies. Synthetic fixtures are AI-authored and are not an independent measure of answer quality.

The real-site follow-up **“Tu as une vidéo pour me guider ?”** (“Do you have a video to guide me?”) was not resolved, even though the account-creation answer already included its video. Conversational formulations are not all covered.

Translations imported by a publisher need review. Their fingerprint verifies captured source text; it does not detect changes on a site that has not been reindexed. There is no automatic translation or arbitrary-domain merging.

The historical checks did not activate the plugin on a real WordPress site, test a physical phone or verify complete video playback. CSP, caching, themes, native runtime compatibility and third-party players still need target-site/device checks. Publishing the repository and downloadable assets on GitHub does not establish those production checks.

The community distribution contains source code and a fictional demo. Real Pixxle Help captures and reserved datasets remain local.
