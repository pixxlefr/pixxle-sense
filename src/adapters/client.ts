/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {protocol} from './protocol';
import type {CorpusInput, BridgeResponse} from './protocol';
import type {ConversationResult} from '../semantic/conversation';
import type {KnowledgePack} from '../semantic/types';

export type LocalTransport={
  send:(json:string)=>void;
  listen:(receive:(json:string)=>void,fail:(error:Error)=>void)=>()=>void;
  close:()=>void;
};
/** Fatal transport errors and timeouts close the whole session; never retry a turn. */
export function createBridgeClient(transport:LocalTransport,timeoutMs=30000){
  if(!Number.isFinite(timeoutMs)||timeoutMs<=0)throw new Error('Invalid timeout.');
  let sequence=0,closed=false;
  const pending=new Map<number,{resolve:(value:any)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
  let detach=()=>{};
  const close=(error=new Error('SENSE session closed.'))=>{
    if(closed)return;closed=true;detach();transport.close();
    for(const p of pending.values()){clearTimeout(p.timer);p.reject(error);}pending.clear();
  };
  detach=transport.listen(json=>{
    let r:BridgeResponse;
    try{r=JSON.parse(json);}catch{close(new Error('Invalid SENSE response.'));return;}
    if(!r||r.protocol!==protocol||typeof r.id!=='number'||typeof r.ok!=='boolean'){
      close(new Error('Invalid SENSE response.'));return;
    }
    const entry=pending.get(r.id);if(!entry)return;
    pending.delete(r.id);clearTimeout(entry.timer);
    if(r.ok)entry.resolve(r.value);else entry.reject(new Error(r.error?.message??'Local engine failed.'));
  },close);
  const send=<T>(body:object):Promise<T>=>{
    if(closed)return Promise.reject(new Error('SENSE session closed.'));
    return new Promise((resolve,reject)=>{
      const id=++sequence,timer=setTimeout(()=>close(new Error('SENSE request timed out.')),timeoutMs);
      pending.set(id,{resolve,reject,timer});
      try{transport.send(JSON.stringify({...body,protocol,id}));}catch(error){close(error instanceof Error?error:new Error('SENSE transport failed.'));}
    });
  };
  return {
    initialize:(corpus:CorpusInput,subject?:string)=>send<{coverage:KnowledgePack['coverage']}>({type:'init',corpus,subject}),
    ask:(question:string,language?:string)=>send<ConversationResult>({type:'ask',question,language}),
    reset:()=>send<null>({type:'reset'}),
    close,
  };
}
