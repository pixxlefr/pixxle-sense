/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import { compileKnowledgePack } from '../semantic/knowledge-pack';
import { createConversation } from '../semantic/conversation';
import type { SourceArticle } from '../semantic/types';

export type EngineRequest = {id:number} & (
  {type:'init';articles:SourceArticle[];subject?:string} |
  {type:'ask';question:string} | {type:'reset'}
);
/** A session owns its corpus and dialogue; no network calls or shared user state. */
export function createEngineSession() {
  let bot:ReturnType<typeof createConversation>|undefined;
  return (request:EngineRequest)=>{
    const start=performance.now();
    try {
      let value:unknown;
      if(request.type==='init'){
        const pack=compileKnowledgePack(request.articles);
        bot=createConversation(pack,{subject:request.subject});
        value={coverage:pack.coverage,facts:pack.facts};
      }else{
        if(!bot)throw new Error('Local engine is not initialized.');
        if(request.type==='ask')value=bot.ask(request.question);
        else {bot.reset();value=null;}
      }
      return {id:request.id,ok:true,value,execution:{backend:'browser-worker-cpu',durationMs:performance.now()-start}};
    }catch(error){return {id:request.id,ok:false,error:error instanceof Error?error.message:'Local engine failed.'};}
  };
}
