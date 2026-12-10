# Customize the Pixxle Sense chat

[Documentation](README.md) · [Français](../fr/CUSTOMIZATION.md)

Presentation options do not change the corpus or answer engine. Existing integrations remain compatible.

## HTML / PHP element

Copy the entire release `web/` folder to `/sense/` and include the script once:

```html
<script type="module" src="/sense/sense-element.js"></script>
<sense-assistant index="/sense-index/languages.json"
  lang="en" appearance="search" response-mode="word"
  title="Website help" theme="light" accent="#7c3aed">
</sense-assistant>
```

For a button instead of a search bar:

```html
<sense-assistant index="/sense-index/languages.json"
  lang="en" appearance="button" button-label="Open help"
  response-mode="word" title="Website help">
</sense-assistant>
```

Both launchers open a modal with **20 px margins on all sides**, a **20 px corner radius** and a close button, on desktop and mobile. The full demo page is not a required site layout. Escape closes the modal and restores focus to its launcher. Closing retains the conversation.

The element defaults to `response-mode="word"`. Use `instant` for immediate display. Visitors can switch modes in the modal; **Show all** completes the current animation. Reduced-motion preferences are respected. The animation reveals already-computed text: it does not change the answer, evidence, links, sources or media.

Without `index`, use `root="#documentation"` to read one area of the current page. An index is needed for site-wide content. Use `lang="auto"` or an explicit available corpus language; see [Multilingual indexing](MULTILINGUAL.md).

PHP can output the same element. Escape dynamic attribute values with `htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')`. Attributes are text, not executable HTML. Answers are computed in the browser, not PHP. Serve scripts, `assets/` and JSON over HTTP(S), with suitable MIME types and a CSP allowing local modules and `worker-src 'self'`.

Multiple elements can coexist with independent sessions. Attribute changes reset the affected instance; removing it ends its session. Once loaded, `open()`, `close()` and `submit(question)` also control the element.

## Design and colors

`design="modern"` is the default opaque design. `design="glass"` uses translucent surfaces, a 48 px backdrop blur, 180% saturation, highlights and a light border. Its main tint uses 52% opacity in light mode and 60% in dark mode. It is inspired by Apple materials and does not reproduce Apple’s native refraction engine.

Design is independent of `theme="light"` or `theme="dark"`, giving four combinations:

```html
<sense-assistant index="/sense-index/languages.json"
  lang="en" appearance="search" design="glass" theme="light"
  accent="#7c3aed" background="#ffffff" color="#172131"
  response-mode="word" title="Website help">
</sense-assistant>
```

`accent` controls buttons and focus, `background` the main surface, and `color` the text. Only `#RGB` and `#RRGGBB` are accepted. Other surfaces follow the selected theme. Missing or invalid colors fall back to defaults; button text adapts to accent brightness. Choose sufficiently contrasting custom background and text colors.

Glass uses browser CSS without extra image assets or remote libraries. Browsers without blur support get an opaque background. Supported reduced-transparency preferences remove blur and make the surface opaque. Third-party videos retain their provider’s presentation.

Glass uses pill-shaped text buttons, accessible circular 44 px close/send buttons, and a centered input capsule up to 900 px wide that adapts to smaller screens.

JavaScript equivalents:

```js
{design: 'glass', theme: 'light', accentColor: '#7c3aed',
 backgroundColor: '#ffffff', textColor: '#172131'}
```

WordPress equivalent:

```text
[sense_assistant appearance="button" button_label="Open help" design="glass" theme="light" accent="#7c3aed" background="#ffffff" color="#172131" response_mode="word" lang="en" index="/sense-index/languages.json"]
```

## Text, logo and branding options

| HTML attribute | WordPress attribute | JavaScript option | Behavior |
| --- | --- | --- | --- |
| `title` | `title` | `title` | Heading; built-in labels depend on locale. The plugin’s default heading is `Pixxle Sense · Aide`. |
| `subtitle` | `subtitle` | `subtitle` | No subtitle by default. |
| `logo` | `logo` | `logoUrl` | Site logo; none by default. |
| `logo-alt` | `logo_alt` | `logoAlt` | Empty decorative alternative text by default. |
| `welcome` | `welcome` | `welcomeMessage` | Custom greeting; otherwise localized default. |
| `placeholder` | `placeholder` | `placeholder` | Custom input hint; otherwise localized default. |
| `accent` | `accent` | `accentColor` | Default `#53ddae`. |
| `theme` | `theme` | `theme` | `dark` by default; accepts `light` and `dark`. |
| `brand` | `brand` | `brandingText` | Defaults to Pixxle Sense with the Pixxle signature. |
| `brand-url` | `brand_url` | `brandingUrl` | Optional custom brand link; absent by default. |
| `branding` | `branding` | `showBranding` | Branding shown by default. |

Custom strings are not automatically translated when the corpus language changes. Supply localized values for your integration.

Logo and brand URLs accept HTTP(S). Relative JavaScript URLs resolve against the page. For WordPress, use a complete URL or a path starting with `/`. An unavailable logo is removed. Links open in a new tab. Remote logos require their host to be allowed by the CSP and load from that host.

The interface is isolated in a Shadow DOM to reduce theme conflicts. Native Swift/Kotlin applications implement branding in their own UI; these options target the web widget, including its use inside a WebView or Capacitor.

## JavaScript mounting API

```html
<div id="assistant"></div>
<script type="module">
import {mountSiteAssistant} from '/sense/sense-embed.js';
const assistant = await mountSiteAssistant({
  container: document.querySelector('#assistant'),
  indexUrl: '/sense-index/languages.json',
  language: 'en',
  trigger: 'search',
  responseMode: 'word',
  title: 'Website help',
  subtitle: 'Your documentation assistant',
  logoUrl: '/images/site-logo.svg',
  logoAlt: 'Website help',
  welcomeMessage: 'Hello! How can we help?',
  placeholder: 'Ask your question…',
  design: 'glass',
  theme: 'light',
  accentColor: '#7c3aed',
  brandingText: 'Pixxle Sense',
  brandingUrl: 'https://www.pixxle.io',
  showBranding: true
});
</script>
```

Use `trigger: 'search'` or `trigger: 'button'` for the 20 px-margin modal. `buttonLabel` sets the launcher label. This JavaScript API defaults to immediate responses for compatibility; set `responseMode: 'word'` explicitly.

Legacy options remain supported: `presentation: 'search'` enables the search presentation, `display: 'inline'` displays responses within the page, and `display: 'dialog'` opens the older large modal, full screen on mobile. Without presentation options, the existing embedded chat remains available.

## Connect an existing search form

Keep your form and forward its question to `submit`, which opens the interface and shows the answer. `ask` returns an answer without displaying it; `open()` and `close()` control presentation. Connect only the form intended for Pixxle Sense.

```js
const form = document.querySelector('#help-search');
const field = form.querySelector('input[name="q"]');
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!field.value.trim()) return;
  await assistant.submit(field.value);
});
```

**New conversation** clears dialogue context. Citations, links and players still come from the documentation corpus.

## WordPress / Elementor

Install the dedicated plugin ZIP, then add a Shortcode block or Elementor Shortcode widget:

```text
[sense_assistant title="Website help" subtitle="Your documentation assistant" logo="/wp-content/uploads/logo.png" logo_alt="Website help" welcome="Hello! How can we help?" placeholder="Ask your question…" appearance="search" response_mode="word" accent="#7c3aed" theme="light" lang="en" index="/sense-index/languages.json"]
```

Replace the logo path with its actual media-library URL. Each shortcode configures one instance; this beta does not provide a separate administration settings screen. See [the WordPress guide](WORDPRESS.md).

## Pixxle publisher signature

By default, the footer displays **Pixxle Sense [Pixxle logo] — © current year - Pixxle**. The copyright is bold, and the device clock supplies the year when the widget opens. Only the Pixxle logo links to `https://www.pixxle.io/`, in a new tab without sending the referrer. The vector logo is bundled locally, follows the theme color and does not contact Pixxle when displayed. Its original SVG accompanies the release.

The header’s `logo` / `logoUrl` customizes the site identity; it does not replace the publisher signature. `brand` and `brand-url` customize adjacent text. `branding="false"` or `showBranding: false` hides the whole footer; an empty brand retains the previous hiding behavior. This does not remove the distribution’s LICENSE and NOTICE files. Logo and trademark rights are distinct from the code license; see [NOTICE](../../NOTICE).

## Support the project

Please consider keeping **Pixxle Sense [Pixxle logo] — © current year - Pixxle** visible in your integration, with the logo linking to [Pixxle](https://www.pixxle.io/). It is a simple way to thank the Pixxle Developer team and help other developers discover the project.

This is a recommendation, not an additional Apache 2.0 licence condition. Hiding the footer remains supported; the licence’s legal-notice preservation requirements still apply.

The widget also resets inherited site styles (font, alignment, line height and text transformations), so its interface keeps its own appearance. Use SENSE customization attributes to change the theme, colors or logo; a font applied to the site or directly to `<sense-assistant>` does not change the internal widget font.

## Custom font

Select the font explicitly with `font-family` in HTML, `font_family` in the WordPress shortcode or `fontFamily` in JavaScript. Other site styles remain isolated. The default is `system-ui, sans-serif`.

For Pixxle Help, add this attribute to your existing element:

```html
<sense-assistant font-family="Nunito, sans-serif" index="/sense-index/languages.json"></sense-assistant>
```

WordPress:

```text
[sense_assistant font_family="Nunito, sans-serif" index="/sense-index/languages.json"]
```

JavaScript: pass `fontFamily: 'Nunito, sans-serif'` to `mountSiteAssistant`.

The site must already load Nunito through its stylesheet or a page-level `@font-face` declaration. SENSE never downloads fonts automatically. If Nunito is unavailable, the browser falls back to `sans-serif`. You can host the font files on your own server; no external service is required. The setting applies to responses, headings, fields and buttons; it does not change text inside images or external video players.

## Clarification requests

When a response asks for clarification, radio choices remain available for distinct topics. Source pages are also directly accessible. If several passages share the same heading, SENSE displays deduplicated links to the matching pages, with their paths to distinguish them. A broad request may still need a more specific written question.

## Chat bubbles and layout (beta 5)

These options complement light/dark themes and the `modern`/`glass` designs. Omit `chat-style` to preserve the previous appearance.

```html
<sense-assistant
  index="/sense-index/languages.json"
  appearance="search" theme="light" design="modern"
  font-family="Nunito, sans-serif"
  chat-style="bubbles" bubble-radius="22" message-gap="16"
  conversation-width="800"
  user-bubble-color="#ede9fe" user-text-color="#452475"
  answer-bubble-color="#ffffff" answer-text-color="#172131"
  response-mode="word">
</sense-assistant>
```

- `chat-style`: `auto` (compatibility), `bubbles`, or `plain` (no message background).
- `bubble-radius`: bubble corner radius, 0–40 pixels.
- `message-gap`: vertical message margin, 8–40 pixels.
- `conversation-width`: maximum width, 480–1200 pixels; small screens remain fluid.
- All four colors accept `#RGB` or `#RRGGBB`. Choose sufficient text/background contrast. An explicit color is opaque, including with the glass design; omit it to retain the theme palette.

WordPress:

```text
[sense_assistant index="/sense-index/languages.json" appearance="search" theme="light" chat_style="bubbles" bubble_radius="22" message_gap="16" conversation_width="800" user_bubble_color="#ede9fe" user_text_color="#452475" answer_bubble_color="#ffffff" answer_text_color="#172131"]
```

JavaScript API: pass the camelCase equivalents (`chatStyle`, `bubbleRadius`, `messageGap`, `conversationWidth`, `userBubbleColor`, `userTextColor`, `answerBubbleColor`, `answerTextColor`) to `mountSiteAssistant`. The site must already load the chosen font. Styles remain isolated in Shadow DOM. Indexing and answers are independent of presentation.
