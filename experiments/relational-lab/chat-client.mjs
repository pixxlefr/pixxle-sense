/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {createWorkerConversation} from '../../src/web/worker-client.ts';
// Preserve the shared SDK protocol; only the experimental host supplies this
// optional precompiled corpus on initialization. Requests stay local.
export function createCorpusChat(worker,articles,subject,contentCorpus,pageUrl){
 const transport={
  addEventListener:(...args)=>worker.addEventListener(...args),
  terminate:()=>worker.terminate(),
  postMessage:message=>{
   const context=typeof pageUrl==='function'?pageUrl():pageUrl;
   worker.postMessage(message.type==='init'?{...message,contentCorpus,pageUrl:context}:message.type==='ask'?{...message,pageUrl:context}:message);
  }
 };
 return createWorkerConversation(transport,articles,subject);
}
