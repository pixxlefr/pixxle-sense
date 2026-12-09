# Pixxle Sense documentation

> Beta 2 candidate: use the prepared local archive or build it from source. It has not been published on GitHub yet. See [the beta 2 migration guide](BETA2.md).


**English** · [Français](../fr/README.md)

Pixxle introduces SENSE, a project built by the Pixxle Developer team for developers who want to bring local conversational assistance to their websites and applications, grounded in their own content, without an LLM or an external answer API.

These guides cover **1.0.0-beta.2**:

- [Installation and quick start](INSTALLATION.md): standalone demo, website integration, indexing and headless API.
- [Customization](CUSTOMIZATION.md): search/button launchers, modal, word-by-word display, themes, colors and branding.
- [Multilingual indexing](MULTILINGUAL.md): multiple starting URLs, `hreflang`, language selection and imported translations.
- [WordPress and Elementor](WORDPRESS.md).
- [Swift: iOS and macOS](SWIFT.md).
- [Kotlin: Android](KOTLIN.md).
- [Capacitor](CAPACITOR.md).
- [Verification and known limits](VERIFICATION.md).
- [Changelog](CHANGELOG.md).

Download the complete archive or the WordPress plugin from [GitHub Releases](https://github.com/pixxlefr/pixxle-sense/releases). Instructions that use `web/`, `indexer/`, `swift/`, `kotlin/` or `capacitor/` refer to the **extracted release archive**, not the source repository root.

The engine runs on the visitor’s CPU, in a Worker for the web widget and adapters. This beta does not use the GPU. Index preparation uses Node.js 22 or newer on a workstation or server; the published website only needs to serve static files. Remote media may contact their providers when displayed.

Original code and technical documentation: [Apache 2.0](../../LICENSE). Indexed content, media and trademarks retain their respective rights; see [NOTICE](../../NOTICE).

## Support the project

Please consider keeping **Pixxle Sense [Pixxle logo] — © current year - Pixxle** visible in your integration, with the logo linking to [Pixxle](https://www.pixxle.io/). It is a simple way to thank the Pixxle Developer team and help other developers discover the project.

This is a recommendation, not an additional Apache 2.0 licence condition. Hiding the footer remains supported; the licence’s legal-notice preservation requirements still apply.

[Beta 2: improvements and migration](BETA2.md)
