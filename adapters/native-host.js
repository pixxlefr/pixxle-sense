/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
// Shared trusted host for the dedicated Swift/Kotlin WebView. No documents rendered.
globalThis.SenseHost = (() => {
  let worker, url;
  const close = () => { worker?.terminate(); worker = undefined; if (url) URL.revokeObjectURL(url); url = undefined; };
  return {
    start(source, deliver) {
      close();
      url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      worker = new Worker(url);
      worker.onmessage = event => deliver(event.data);
      const fail = () => { close(); deliver(JSON.stringify({protocol:'sense-bridge/1',id:null,ok:false,error:{code:'TRANSPORT_ERROR',message:'SENSE Worker failed.'}})); };
      worker.onerror = fail;
      worker.onmessageerror = fail;
    },
    send(json) { if (!worker) throw new Error('SENSE Worker is closed.'); worker.postMessage(json); },
    close,
  };
})();
