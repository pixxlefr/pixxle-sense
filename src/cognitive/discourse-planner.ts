/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {CognitiveEvidence,DiscoursePlan,IntentFrame,ProofObligation} from './types';
export class DiscoursePlanner{
  plan(frame:IntentFrame,obligations:ProofObligation[],evidence:CognitiveEvidence[]):DiscoursePlan{
    const points:Array<{text:string;sourceIds:string[]}>=[];const used=new Set<string>();
    for(const obligation of obligations){for(const item of obligation.evidence){const key=`${item.documentId}:${item.quote}`;if(used.has(key))continue;used.add(key);points.push({text:item.quote,sourceIds:[item.documentId]});}}
    if(frame.intent==='discover'&&points.length<3)for(const item of evidence){const key=`${item.documentId}:${item.quote}`;if(!used.has(key)){used.add(key);points.push({text:item.quote,sourceIds:[item.documentId]});if(points.length>=3)break;}}
    return {speechAct:frame.intent==='discover'||frame.intent==='explain'?'explain':frame.intent==='procedure'?'instruct':frame.intent==='troubleshoot'?'guide':'inform',opening:frame.original.match(/^\s*(bonjour|salut|bonsoir)/i)?'greet':frame.intent==='discover'?'acknowledge':'direct',points,detail:frame.detail};
  }
}
