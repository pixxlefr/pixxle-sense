/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {loadKnowledgePack,compileKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {loadSiteIndex} from '../../src/semantic/site-index.ts';
import {createRelationalChatSession} from '../../experiments/relational-lab/chat-session.mjs';
export const protocol='sense-bridge/1';
export function createBridgeSession(){
  let session;
  return json=>{
    let id=null;
    const fail=(code,message)=>Object.assign(new Error(message),{code});
    try{
      const r=JSON.parse(json);
      if(!r||r.protocol!==protocol||!Number.isSafeInteger(r.id)||r.id<1)throw fail('INVALID_REQUEST','Invalid protocol or request identifier.');
      id=r.id;
      let result;
      if(r.type==='init'){
        session=undefined;
        const c=r.corpus;
        if(!c||typeof c!=='object'||['articles','pack','index'].filter(k=>Object.hasOwn(c,k)).length!==1)throw fail('INVALID_CORPUS','Provide exactly one of articles, pack or index.');
        if(r.subject!==undefined&&typeof r.subject!=='string')throw fail('INVALID_REQUEST','Subject must be a string.');
        const index=Object.hasOwn(c,'index')?loadSiteIndex(c.index):undefined;
        const pack=index?.pack??(Object.hasOwn(c,'pack')?loadKnowledgePack(c.pack):loadKnowledgePack(compileKnowledgePack(c.articles)));
        if(r.pageUrl!==undefined&&typeof r.pageUrl!=='string')throw fail('INVALID_REQUEST','Page URL must be a string.');
        const next=createRelationalChatSession();
        result=next({id,type:'init',articles:pack.articles,subject:r.subject,contentCorpus:index?.contentCorpus,pageUrl:r.pageUrl});
        if(result.ok)session=next;
      }else if(r.type==='ask'||r.type==='reset'){
        if(!session)throw fail('NOT_INITIALIZED','Initialize the local corpus first.');
        if(r.type==='ask'&&(typeof r.question!=='string'||(r.language!==undefined&&typeof r.language!=='string')))throw fail('INVALID_REQUEST','Question and language must be strings.');
        result=session({id,type:r.type,question:r.question});
      }else throw fail('INVALID_REQUEST','Unknown operation.');
      if(!result.ok)throw fail('ENGINE_ERROR',result.error);
      return JSON.stringify({protocol,id,ok:true,value:result.value});
    }catch(error){return JSON.stringify({protocol,id,ok:false,error:{code:error.code??'ENGINE_ERROR',message:error.message??'Local engine failed.'}});}
  };
}
