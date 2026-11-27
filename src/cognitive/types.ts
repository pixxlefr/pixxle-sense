/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
export type IntentKind = 'greeting'|'discover'|'explain'|'procedure'|'troubleshoot'|'price'|'quantity'|'when'|'where'|'compare'|'general'|'follow_up';
export type Subject = { id:string; label:string; confidence:number; sourceIds:string[] };
export type IntentFrame = { original:string; normalized:string; intent:IntentKind; expectedResponse:'explanation'|'steps'|'fact'|'clarification'; detail:'simple'|'normal'|'detailed'; entities:string[]; anaphoric:boolean; negated:boolean; clauses:string[]; subjects:Subject[]; ambiguous:boolean };
export type CognitiveEvidence = { documentId:string; sectionId:string; source:string; start:number; end:number; quote:string; status:'supported'|'uncertain'|'conflicting'; score:number };
export type ProofObligation = { id:string; request:string; terms:string[]; state:'supported'|'missing'|'conflicting'|'uncertain'; evidence:CognitiveEvidence[] };
export type DiscoursePlan = { speechAct:string; opening:'greet'|'acknowledge'|'direct'; points:Array<{text:string;sourceIds:string[]}>; detail:'simple'|'normal'|'detailed'; followUp?:string };
export type CognitiveAnswer = { status:'answered'|'partial'|'clarification'|'not_found'|'contradictory'; answer:string; intent:IntentFrame; obligations:ProofObligation[]; citations:CognitiveEvidence[]; plan:DiscoursePlan; diagnostics:{ candidates:Array<{source:string;score:number}>; stagesMs:Record<string,number>; memory:{subject?:string;referents:string[]} } };
export type KnowledgeBlock = { heading:string; text:string; start?:number; end?:number; kind?:string };
export type KnowledgeDocument = { id:string; source:string; title:string; topic?:string; blocks:KnowledgeBlock[] };
export type KnowledgePack = { documents:KnowledgeDocument[] };
export type RankedBlock = { doc:KnowledgeDocument; block:KnowledgeBlock; terms:Set<string>; score:number };
export type PersonalityProfile={tone:'friendly'|'neutral';language:'fr';style:'natural'|'concise';verbosity:'adaptive'|'short'|'detailed';conversation:'proactive'|'reserved'};
