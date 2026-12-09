/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {compileKnowledgePack} from '../../src/semantic/knowledge-pack.ts';
import {chatLanguageAdapters} from './chat-languages.mjs';
import {createConversation} from '../../src/semantic/conversation.ts';
import {analyzeRelations,documentVocabulary,evidenceQuery} from './relational.mjs';
import model from './chat-model.json';
import {createPrerequisiteRecovery,attachProcedureVideo,normalizeValidationReply} from './chat-support.mjs';
import {compileContentCorpus,loadContentCorpus} from '../../src/indexing/content-corpus.ts';

export function createRelationalChatSession(){
 let bot,pack,vocabulary,recovery,contentCorpus,corpusOrigin,previousResult;
 return request=>{
  const start=performance.now();
  try{
   let value;
   if(request.type==='init'){
    bot=undefined;previousResult=undefined;
    pack=compileKnowledgePack(request.articles,request.articles[0]?.language??'fr');vocabulary=documentVocabulary(pack.articles);
    contentCorpus=request.contentCorpus?loadContentCorpus(request.contentCorpus,request.articles):compileContentCorpus(request.articles);
    corpusOrigin=request.contentCorpus?'published-index':'local-compatibility-build';
    recovery=createPrerequisiteRecovery(pack,contentCorpus);
    bot=createConversation(pack,{subject:request.subject,pageUrl:request.pageUrl,languageAdapters:chatLanguageAdapters});value={coverage:pack.coverage,facts:pack.facts,contentCoverage:contentCorpus.stats,corpusOrigin};
   }else{
    if(!bot)throw Error('Local engine is not initialized.');
    if(request.type==='ask'){
     if(request.pageUrl!==undefined&&typeof request.pageUrl!=='string')throw Error('Page URL must be text.');
     if(typeof request.pageUrl==='string')bot.setPageContext(request.pageUrl);
     if(typeof request.question!=='string')throw Error('Question must be text.');
     // Preserve the core's length/reset contract and language handling. The
     // experimental French analyzer never reads or modifies test annotations.
     const graph=pack.language==='fr'&&request.question.length<=4000?analyzeRelations(request.question,vocabulary,model):null;
     const contextualQuestion=pack.language==='fr'?normalizeValidationReply(request.question,previousResult):request.question;
     const transport=contextualQuestion!==request.question?{question:contextualQuestion,used:true,reason:'explicit_negative_validation_reply'}:graph?evidenceQuery(request.question,graph):{question:request.question,used:false,reason:'input_limit'};
     const baseResult=bot.ask(transport.question);
     const result=attachProcedureVideo(pack.language==='fr'?recovery.recover(transport.question,graph,transport,baseResult):baseResult,pack,contentCorpus);
     previousResult=result;
     value={...result,diagnostics:{...result.diagnostics,contentCorpus:{format:contentCorpus.format,origin:corpusOrigin,stats:contentCorpus.stats},relational:{graph,transport,training:{kind:'synthetic-development',rows:model.trainingRows,independentValidation:false},stage:'experimental-chat-prototype'}}};
    }else if(request.type==='reset'){bot.reset();recovery.reset();previousResult=undefined;value=null;}
    else throw Error('Unknown request');
   }
   return {id:request.id,ok:true,value,execution:{backend:'browser-worker-cpu',durationMs:performance.now()-start,analyzer:'relational-prototype'}};
  }catch(error){return {id:request.id,ok:false,error:error.message??'Local engine failed.'};}
 };
}
