/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {createBridgeClient} from './client';
export type {CorpusInput} from './protocol';
export type {ConversationResult} from '../semantic/conversation';

/** Capacitor's local WebView supplies Worker; no Capacitor plugin or native API required. */
export function createCapacitorAssistant(options:{workerUrl?:string|URL;timeoutMs?:number}={}){
  if(options.timeoutMs!==undefined&&(!Number.isFinite(options.timeoutMs)||options.timeoutMs<=0))throw new Error('Invalid timeout.');
  const worker=options.workerUrl
    ?new Worker(options.workerUrl,{type:'module'})
    :new Worker(new URL('./bridge.worker.ts',import.meta.url),{type:'module'});
  return createBridgeClient({
    send:json=>worker.postMessage(json),
    listen(receive,fail){
      const message=(e:MessageEvent)=>receive(e.data);
      const error=()=>fail(new Error('SENSE Worker failed.'));
      worker.addEventListener('message',message);
      worker.addEventListener('error',error);
      worker.addEventListener('messageerror',error);
      return ()=>{worker.removeEventListener('message',message);worker.removeEventListener('error',error);worker.removeEventListener('messageerror',error);};
    },
    close:()=>worker.terminate(),
  },options.timeoutMs);
}
