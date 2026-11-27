/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {buildContract} from './answer-contract';
import {ConversationMemory} from './conversation-memory';
import {DiscoursePlanner} from './discourse-planner';
import {EvidenceReasoner} from './evidence-reasoner';
import {IntentEngine} from './intent-engine';
import {NaturalExpression} from './natural-expression';
import {mentionedNouns,namedPhrases,tokens} from './language';
import type {CognitiveAnswer,KnowledgePack,PersonalityProfile} from './types';

export class SenseCognitiveEngine{
  private intent:IntentEngine;private reasoner:EvidenceReasoner;private memory=new ConversationMemory();private planner=new DiscoursePlanner();private expression=new NaturalExpression();
  constructor(private pack:KnowledgePack,profile?:PersonalityProfile){this.intent=new IntentEngine(pack);this.reasoner=new EvidenceReasoner(pack);this.expression=new NaturalExpression(profile);}
  resetConversation(sessionId='default'):void{this.memory.reset(sessionId);}
  ask(question:string,sessionId='default'):CognitiveAnswer{
    const stagesMs:Record<string,number>={};let t=globalThis.performance.now();let before=this.memory.get(sessionId);let referents=this.memory.activeReferents(sessionId);
    if(before.pendingClarification){const mentioned=mentionedNouns(question);const selected=referents.filter(r=>mentioned.some(n=>n===r.toLocaleLowerCase('fr')||n===r.toLocaleLowerCase('fr').replace(/s$/,'')));if(selected.length===1){this.memory.resolveClarification(sessionId,selected[0]);before=this.memory.get(sessionId);referents=this.memory.activeReferents(sessionId);}}
    const frame=this.intent.analyze(question,{subject:before.subject,referents});stagesMs.intent=globalThis.performance.now()-t;
    const clarify=(answer:string):CognitiveAnswer=>({status:'clarification',answer,intent:frame,obligations:[],citations:[],plan:{speechAct:'clarify',opening:'direct',points:[],detail:'simple'},diagnostics:{candidates:[],stagesMs,memory:{subject:before.subject,referents}}});
    if(frame.ambiguous){this.memory.setClarification(sessionId,question);return clarify(`Vous faites référence à ${referents.map(x=>`« ${x} »`).join(' ou ')}. Laquelle de ces choses voulez-vous dire ?`);}
    if(frame.intent==='greeting'&&tokens(question).length<3)return {...this.blankAnswer(frame,'answered','Bonjour ! Que souhaitez-vous découvrir ?'),diagnostics:{candidates:[],stagesMs,memory:{subject:before.subject,referents}}};
    const activeSubject=frame.subjects[0];const explicitSubject=namedPhrases(question)[0];const memoryText=frame.anaphoric?[before.subject,...referents].filter(Boolean).join(' '):'';
    const contextualQuestion=[question,activeSubject?.label,memoryText].filter(Boolean).join(' ');
    t=globalThis.performance.now();const contractFrame={...frame,original:contextualQuestion,clauses:frame.clauses.length>1?frame.clauses:[contextualQuestion]};const contract=buildContract(contractFrame);stagesMs.contract=globalThis.performance.now()-t;
    t=globalThis.performance.now();const subjectIds=frame.subjects.flatMap(s=>s.sourceIds);const ranking=this.reasoner.retrieve(contextualQuestion,frame.intent,subjectIds);const obligations=this.reasoner.prove(contract,ranking);stagesMs.retrievalAndProof=globalThis.performance.now()-t;
    const citations=[...new Map(obligations.flatMap(o=>o.evidence).map(e=>[`${e.documentId}:${e.quote}`,e])).values()];
    const allSupported=obligations.length>0&&obligations.every(o=>o.state==='supported');const partial=citations.length>0&&!allSupported;
    let status:CognitiveAnswer['status']=allSupported?'answered':partial?'partial':'not_found';
    if(!citations.length&&frame.anaphoric&&!before.subject&&!referents.length)return clarify('À quel sujet faites-vous référence ?');
    if(frame.intent==='compare'&&contract.items.length<2){status='clarification';}
    t=globalThis.performance.now();const plan=this.planner.plan(frame,obligations,citations);const answer=this.expression.compose(plan,partial);stagesMs.planningAndExpression=globalThis.performance.now()-t;
    const nounReferents=mentionedNouns(question);const sourceIds=[...new Set(citations.map(e=>e.documentId))];const memory=this.memory.update(sessionId,{entities:frame.entities,intent:frame.intent,original:question,subject:activeSubject?.label||explicitSubject||before.subject,referents:nounReferents},sourceIds);
    return {status,answer,intent:frame,obligations,citations,plan,diagnostics:{candidates:ranking.slice(0,8).map(x=>({source:x.doc.source,score:Number(x.score.toFixed(3))})),stagesMs,memory:{subject:memory.subject,referents:this.memory.activeReferents(sessionId)}}};
  }
  private blankAnswer(frame:CognitiveAnswer['intent'],status:CognitiveAnswer['status'],answer:string):CognitiveAnswer{return {status,answer,intent:frame,obligations:[],citations:[],plan:{speechAct:'greet',opening:'greet',points:[],detail:'simple'},diagnostics:{candidates:[],stagesMs:{},memory:{referents:[]}}};}
}
export function loadKnowledge(pack:KnowledgePack):SenseCognitiveEngine{return new SenseCognitiveEngine(pack);}
