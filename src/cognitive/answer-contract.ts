/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {IntentFrame} from './types';import {tokens} from './language';
export type ContractItem={id:string;request:string;terms:string[]};
export type AnswerContract={items:ContractItem[];mustCoverAll:boolean;requiresMultiple:boolean};
export function buildContract(frame:IntentFrame):AnswerContract{
  const clauses=frame.clauses.length>1?frame.clauses:[frame.original];
  const items=clauses.map((request,i)=>({id:`proof-${i+1}`,request,terms:tokens(request)})).filter(x=>x.terms.length>0);
  if(frame.intent==='discover'&&items.length===0)items.push({id:'proof-description',request:frame.original,terms:tokens(frame.original)});
  return {items,mustCoverAll:items.length>1,requiresMultiple:items.length>1};
}
