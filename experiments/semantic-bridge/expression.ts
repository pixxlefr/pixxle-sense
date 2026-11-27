/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type { KnowledgeFact } from '../../src/semantic/types';
export type ExpressionContext = 'first_contact' | 'follow_up' | 'brief';
export type ProcedurePlan = { fact: KnowledgeFact; context: ExpressionContext };
const imperative: Record<string,string> = { ouvrir:'Ouvrez', choisir:'Choisissez', saisir:'Saisissez' };
/** Experimental surface realizer, outside the runtime engine. Only an explicit,
 * unqualified prerequisite with an exact quoted subject and object is accepted.
 * It cannot infer what facts should be selected or whether a question is answered. */
export function realizeProcedure({fact,context}:ProcedurePlan) {
  if (fact.relation!=='requires' || fact.modality!=='required' || fact.confidence!=='explicit'
      || fact.qualifiers.length || typeof fact.object!=='string'
      || !fact.evidence.quote.includes(fact.subject) || !fact.evidence.quote.includes(fact.object)) {
    throw new Error('Expression experiment requires an exact, explicit, unqualified procedure.');
  }
  const steps=fact.object.split(/\s+puis\s+/u);
  if (steps.some(step=>!imperative[step.split(' ')[0]])) throw new Error('Unsupported imperative.');
  let cursor=fact.evidence.start;
  const clauses=steps.map(step=>{
    const start=fact.evidence.quote.indexOf(step,cursor-fact.evidence.start);
    if (start<0) throw new Error('Step is not backed by the source.');
    cursor=fact.evidence.start+start+step.length;
    const [verb,...rest]=step.split(' ');
    return {text:`${imperative[verb]} ${rest.join(' ')}`,evidence:{source:fact.evidence.source,start:fact.evidence.start+start,end:cursor,quote:step}};
  });
  const numbered=clauses.map((c,i)=>`${i+1}. ${c.text}.`).join('\n');
  const answer=context==='brief' ? clauses.map((c,i)=>i?c.text[0].toLocaleLowerCase('fr')+c.text.slice(1):c.text).join(', puis ')+'.'
    : context==='follow_up' ? `Pour ${fact.subject} :\n${numbered}`
    : `Pour ${fact.subject}, voici les étapes :\n${numbered}`;
  return {answer,clauses,evidence:fact.evidence,context};
}
