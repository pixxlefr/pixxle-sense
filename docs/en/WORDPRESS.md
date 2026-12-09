# WordPress and Elementor

> Beta 3: [download the release](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.3). See [the beta 3 migration guide](BETA3.md).


[Documentation](README.md) · [Français](../fr/WORDPRESS.md)

Pixxle Sense runs on the visitor’s CPU in a Web Worker. WordPress serves its files; PHP does not compute answers. Declared prerequisites are WordPress 6.5+, PHP 7.4+ and a modern browser supporting ES2022 modules and Workers.

## Install the plugin

1. Use the **`sense-local-1.0.0-beta.3.zip`** under `wordpress/` in the complete beta 2 archive. It is also available under **Assets** on the [beta 3 release](https://github.com/pixxlefr/pixxle-sense/releases/tag/v1.0.0-beta.3).
2. In WordPress, open **Plugins → Add New Plugin → Upload Plugin**, choose that dedicated ZIP, install it and activate it. Do not upload the complete distribution ZIP as a plugin.
3. Add a **Shortcode** block or Elementor **Shortcode** widget to a published page.

```text
[sense_assistant title="How can we help?" lang="en" root="main"]
```

This example needs English documentation on the current page. There is no required Pixxle Sense account or external answer API.

## Current page or full documentation

Without an index, the widget reads only the current page. It prefers `[data-sense-content]`, `main`, `[role="main"]`, then `article`, falling back to `body`. An explicit selector can restrict the content:

```text
[sense_assistant title="Website help" lang="en" root=".entry-content"]
```

The selector must exist. Navigation, forms and `data-sense-ignore` areas are excluded. Check extraction against your actual theme and do not use it to expose private content.

For all documentation, run the standalone indexer from the extracted complete release, on a workstation or server with Node.js 22+:

```sh
node indexer/sense-index.mjs https://example.com/help \
  --include-path /help --out ./sense-index
```

Upload the complete output directory to the WordPress origin, for example `/wp-content/uploads/sense/`, and use:

```text
[sense_assistant title="Website help" index="/wp-content/uploads/sense/languages.json" lang="auto" appearance="search" response_mode="word"]
```

The JSON must be publicly accessible with an appropriate MIME type. Index URLs must match the site’s scheme, hostname and port; both plugin and browser enforce this. Rebuild and republish when content changes. There is no automatic PHP crawler or indexing schedule in the administration interface.

See [Multilingual indexing](MULTILINGUAL.md) for multiple starting URLs and FR/EN/ES corpora. A translation plugin is not mandatory.

## Appearance

```text
[sense_assistant title="Website help" logo="/wp-content/uploads/logo.png" appearance="button" button_label="Open help" response_mode="word" design="glass" theme="light" accent="#7c3aed" lang="en" index="/wp-content/uploads/sense/languages.json"]
```

Text, logo, themes, colors, branding and response animation are configurable. `branding="false"` hides the visual attribution. Full options: [Customization](CUSTOMIZATION.md).

## Compatibility and validation

Keep the entire plugin folder: modules import local Workers and assets. Exclude these files from concatenation or rewriting by optimization/CDN plugins if they break relative module URLs. The theme must call normal WordPress hooks, including `wp_footer`; assets are requested when a shortcode is rendered.

Your CSP must permit local scripts and Workers, plus any enabled image/video providers. The plugin does not change the CSP. Source media may contact their providers; the answer engine does not send questions to an AI service. Other scripts installed on the site remain the publisher’s responsibility.

No dedicated settings screen, Gutenberg-specific block, telemetry or WordPress directory listing is included. The engine may ask for clarification or return no supported answer. It does not provide general language understanding.

The beta passed PHP syntax checks and 40 simulated shortcode contract checks in the local laboratory. Those historical checks are not an activation test on a real WordPress installation. Test your theme, Elementor, caching and CSP on the target site. See [Verification](VERIFICATION.md).
