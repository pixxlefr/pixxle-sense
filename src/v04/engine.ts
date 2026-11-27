/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {QuestionParser} from './question-parser';import {KnowledgeReader,type SourceDocument} from './knowledge-reader';import {EvidenceMatcher} from './evidence-matcher';import {ReasoningEngine} from './reasoning-engine';import {DialogueManager} from './dialogue-manager';import {ResponseGenerator} from './response-generator';import type {V04Result} from './types';
export class SenseV04{
  private parser=new QuestionParser();private reader=new KnowledgeReader();private matcher=new EvidenceMatcher();private reasoner=new ReasoningEngine();private dialogue=new DialogueManager();private generator=new ResponseGenerator();
  constructor(private docs:SourceDocument[]){}
  reset(id='default'){this.dialogue.reset(id);}
  ask(question:string,id='default'):V04Result{const previous=this.dialogue.get(id);const frame=this.parser.parse(question,previous);if(!frame.subject){const subjects=[...new Set(this.docs.map(d=>d.subject).filter(Boolean))];if(subjects.length===1){frame.subject=subjects[0]!;frame.unresolved=false;}}const claims=this.reader.read(this.docs);const matches=this.matcher.match(frame,claims);const status=this.reasoner.decide(matches);const citations=[...new Set(matches.flatMap(m=>m.evidence.map(e=>e.source)))];const covered=matches.filter(m=>m.evidence.length>0).map(m=>m.property);const state=this.dialogue.update(id,frame,covered,matches.filter(m=>m.state==='insufficient').map(m=>m.property));return {frame,matches,answer:this.generator.render(frame,matches),status,citations,conversationState:state};}
}
