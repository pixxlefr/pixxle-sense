/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {compileKnowledgePack, loadKnowledgePack} from '../semantic/knowledge-pack';
import {loadSiteIndex} from '../semantic/site-index';
import {createConversation} from '../semantic/conversation';
import type {ConversationResult} from '../semantic/conversation';
import type {SourceArticle} from '../semantic/types';

export const protocol = 'sense-bridge/1' as const;
export type CorpusInput = {articles:SourceArticle[];pack?:never;index?:never} |
  {pack:unknown;articles?:never;index?:never} | {index:unknown;articles?:never;pack?:never};
export type BridgeRequest = {protocol:typeof protocol;id:number} & (
  {type:'init';corpus:CorpusInput;subject?:string} |
  {type:'ask';question:string;language?:string} | {type:'reset'}
);
export type BridgeResponse = {protocol:typeof protocol;id:number|null} & (
  {ok:true;value:unknown} | {ok:false;error:{code:string;message:string}}
);
class ProtocolError extends Error {
  constructor(readonly code:string,message:string){super(message);}
}
/** One session per host instance. No transport, platform globals or network. */
export function createBridgeSession(){
  let bot:ReturnType<typeof createConversation>|undefined;
  return (json:string):string=>{
    let id:number|null=null;
    try{
      const r=JSON.parse(json);
      if(!r||r.protocol!==protocol||!Number.isSafeInteger(r.id)||r.id<1)
        throw new ProtocolError('INVALID_REQUEST','Invalid protocol or request identifier.');
      id=r.id;
      let value:unknown;
      if(r.type==='init'){
        // A failed replacement must never leave the previous corpus active.
        bot=undefined;
        const c=r.corpus;
        if(!c||typeof c!=='object'||['articles','pack','index'].filter(k=>Object.hasOwn(c,k)).length!==1)
          throw new ProtocolError('INVALID_CORPUS','Provide exactly one of articles, pack or index.');
        if(r.subject!==undefined&&typeof r.subject!=='string')throw new ProtocolError('INVALID_REQUEST','Subject must be a string.');
        const pack=Object.hasOwn(c,'index')?loadSiteIndex(c.index).pack:
          Object.hasOwn(c,'pack')?loadKnowledgePack(c.pack):loadKnowledgePack(compileKnowledgePack(c.articles));
        bot=createConversation(pack,{subject:r.subject});
        value={coverage:pack.coverage};
      }else if(r.type==='ask'||r.type==='reset'){
        if(!bot)throw new ProtocolError('NOT_INITIALIZED','Initialize the local corpus first.');
        if(r.type==='ask'){
          if(typeof r.question!=='string'||(r.language!==undefined&&typeof r.language!=='string'))
            throw new ProtocolError('INVALID_REQUEST','Question and language must be strings.');
          value=bot.ask(r.question,{language:r.language}) satisfies ConversationResult;
        }else {bot.reset();value=null;}
      }else throw new ProtocolError('INVALID_REQUEST','Unknown operation.');
      return JSON.stringify({protocol,id,ok:true,value} satisfies BridgeResponse);
    }catch(error){
      return JSON.stringify({protocol,id,ok:false,error:{
        code:error instanceof ProtocolError?error.code:'ENGINE_ERROR',
        message:error instanceof Error?error.message:'Local engine failed.',
      }} satisfies BridgeResponse);
    }
  };
}
