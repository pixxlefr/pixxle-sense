/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {mountSiteAssistant} from './sense-embed.js';

const sessions = new Map();
async function mount(element) {
  if (sessions.has(element)) return;
  const state = {assistant: undefined};
  sessions.set(element, state);
  try {
    const config = JSON.parse(element.getAttribute('data-sense-wordpress'));
    // Select explicit options; do not treat document content as executable config.
    const options = {container: element};
    for (const key of ['language', 'title', 'subject', 'indexUrl', 'rootSelector', 'logoUrl', 'logoAlt', 'subtitle', 'welcomeMessage', 'placeholder', 'brandingText', 'brandingUrl', 'accentColor', 'theme', 'design', 'backgroundColor', 'textColor', 'presentation', 'display', 'trigger', 'buttonLabel', 'responseMode']) {
      if (typeof config[key] === 'string') options[key] = config[key];
    }
    if (typeof config.showBranding === 'boolean') options.showBranding = config.showBranding;
    // WordPress may serve an alternate public hostname. Reject cross-origin indexes.
    if (options.indexUrl && new URL(options.indexUrl, document.URL).origin !== location.origin) throw new Error('Invalid index origin');
    element.replaceChildren();
    const assistant = await mountSiteAssistant(options);
    if (!element.isConnected || sessions.get(element) !== state) { assistant.destroy(); return; }
    state.assistant = assistant;
    element.dataset.senseState = assistant.getContext() ? 'ready' : 'error';
  } catch {
    if (sessions.get(element) !== state) return;
    element.dataset.senseState = 'error';
    const message = document.createElement('p');
    message.setAttribute('role', 'status');
    message.textContent = 'Pixxle Sense ne peut pas démarrer. Vérifiez le sélecteur de contenu, l’index et les fichiers de l’extension.';
    element.replaceChildren(message);
  }
}
function scan(root) {
  if (root instanceof Element && root.matches('[data-sense-wordpress]')) void mount(root);
  root.querySelectorAll?.('[data-sense-wordpress]').forEach(element => void mount(element));
}
scan(document);
// Handle dynamically inserted shortcodes and terminate workers when hosts disappear.
new MutationObserver(records => {
  for (const record of records) for (const node of record.addedNodes) if (node instanceof Element) scan(node);
  for (const [element, state] of sessions) if (!element.isConnected) { sessions.delete(element); state.assistant?.destroy(); }
}).observe(document.body, {childList: true, subtree: true});
window.addEventListener('pagehide', event => {
  if (event.persisted) return; // bfcache suspends the existing page and its session.
  for (const state of sessions.values()) state.assistant?.destroy();
  sessions.clear();
});
