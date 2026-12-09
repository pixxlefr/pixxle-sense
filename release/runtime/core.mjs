/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
export {compileKnowledgePack,loadKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
export {loadSiteIndex} from '../../src/semantic/site-index.ts';
export {compileContentCorpus,loadContentCorpus} from '../../src/indexing/content-corpus.ts';
import {loadKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {createRelationalChatSession} from '../../experiments/relational-lab/chat-session.mjs';

/** Synchronous portable API; a host may execute it in its own Worker. */
export function createConversation(pack,options={}) {
  const validated=loadKnowledgePack(pack),session=createRelationalChatSession();
  let id=0;
  const send=request=>{
    const response=session({...request,id:++id});
    if(!response.ok)throw new Error(response.error);
    return response.value;
  };
  send({type:'init',articles:validated.articles,subject:options.subject,contentCorpus:options.contentCorpus,pageUrl:options.pageUrl});
  return {ask:question=>send({type:'ask',question}),reset:()=>send({type:'reset'})};
}
