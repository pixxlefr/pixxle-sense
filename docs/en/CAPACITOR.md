# Capacitor

[Documentation](README.md) · [French installation guide](../../LISEZ-MOI.md)

The JavaScript/TypeScript adapter needs no additional Capacitor plugin. It runs in the application’s existing WebView with a dedicated Worker. The host provides its Ionic, Angular, React, Vue or other interface.

## Install

From the complete release, copy the **entire `capacitor/` folder**, including `assets/` and `types/`, into your frontend, for example as `src/vendor/sense/`. Add your compiled JSON index to the frontend resources. Build the frontend and synchronize native resources using your normal Capacitor workflow.

From source, run `npm ci` and `node release/build.mjs`, then use `releases/sense-1.0.0-beta.1/capacitor/`. No extra laboratory `build:adapters` command is needed.

```ts
import { createCapacitorAssistant } from './vendor/sense/sense-capacitor.js';
import index from './help-index.json';

const assistant = createCapacitorAssistant();
await assistant.initialize({ index }, 'My product');

const response = await assistant.ask('How do I create an account?');
// Render response.answer, response.evidence, response.links and response.media.
// ambiguous and not_found are normal answer statuses for your interface.

await assistant.reset();
assistant.close();
```

Use an English index for the example question. Initialization accepts exactly one of `index`, `pack` or `articles`; prefer `index` to retain enriched content. The session is independent of the web widget and does not add another engine mode to your interface.

## Assets and lifecycle

The WebView must support Workers, ES modules and the engine’s modern JavaScript. Target iOS 16.4+ and test against the actual installed Android System WebView.

Allow local Workers in the CSP (`worker-src 'self'`). Bundlers can move assets: inspect the built output and verify loading in the installed application. Set `workerUrl` if you need to supply the local Worker URL explicitly. Do not use a CDN or answer-server URL for the Worker.

Do not pass a raw plugin-provided `file://` path as a web URL. If your app manages such resources, use the appropriate Capacitor path conversion. This is unnecessary for the normal bundled frontend assets used by the adapter.

Keep one instance throughout the conversation; do not create a Worker per question. Call `close()` when its owning component is destroyed or the session ends. Timeouts and fatal errors close the session: create a new instance and reload the corpus to recover.

The shared Worker is covered by portable/runtime controls. A browser control does not replace building and running a Capacitor app on iOS and Android; those device checks remain required. See [Verification](VERIFICATION.md).
