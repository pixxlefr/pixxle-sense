/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type { EngineRequest } from './engine-session';
import type { ConversationResult } from '../semantic/conversation';
import type { KnowledgePack, SourceArticle } from '../semantic/types';

type Execution={backend:'browser-worker-cpu';durationMs:number};
type Response<T>={value:T;execution:Execution};
/** Host controls the worker URL/CSP. No server or remote computation fallback. */
export function createWorkerConversation(worker:Worker,articles:SourceArticle[],subject?:string){
  let sequence=0,closed=false;
  const pending=new Map<number,{resolve:(value:any)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
  const fail=(error:Error)=>{closed=true;for(const entry of pending.values()){clearTimeout(entry.timer);entry.reject(error);}pending.clear();worker.terminate();};
  worker.addEventListener('message',event=>{
    const data=event.data,entry=pending.get(data.id);if(!entry)return;
    pending.delete(data.id);clearTimeout(entry.timer);
    if(data.ok)entry.resolve({value:data.value,execution:data.execution});else entry.reject(new Error(data.error));
  });
  worker.addEventListener('error',()=>fail(new Error('Le moteur local n’a pas pu démarrer ou s’est arrêté.')));
  worker.addEventListener('messageerror',()=>fail(new Error('Réponse du moteur local illisible.')));
  const send=<T>(message:Omit<Extract<EngineRequest,{type:'init'}>,'id'>|Omit<Extract<EngineRequest,{type:'ask'}>,'id'>|{type:'reset'}):Promise<Response<T>>=>{
    if(closed)return Promise.reject(new Error('Le moteur local est arrêté.'));
    return new Promise((resolve,reject)=>{
      const id=++sequence;
      const timer=setTimeout(()=>fail(new Error('Le moteur local ne répond pas.')),30000);
      pending.set(id,{resolve,reject,timer});
      try{worker.postMessage({...message,id});}catch(error){pending.delete(id);clearTimeout(timer);reject(error);}
    });
  };
  const ready=send<Pick<KnowledgePack,'coverage'|'facts'>>({type:'init',articles,subject});
  return {
    ready,
    async ask(question:string){await ready;return send<ConversationResult>({type:'ask',question});},
    async reset(){await ready;return send<null>({type:'reset'});},
    destroy(){fail(new Error('Le moteur local est arrêté.'));},
  };
}
