/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {ConversationState,Property,QuestionFrame} from './types';
export class DialogueManager{
  private states=new Map<string,ConversationState>();
  get(id='default'):ConversationState{return structuredClone(this.states.get(id)||{entities:{},alreadyExplained:[],pending:[]});}
  update(id:string,frame:QuestionFrame,answered:Property[],pending:Property[]):ConversationState{const prev=this.get(id);const saysOwnSpaces=/\b(si j['’ ]?ai|j['’ ]?ai|j['’ ]?en ai|avec mes)\b/i.test(frame.raw);const s:ConversationState={...prev,subject:frame.subject||prev.subject,goal:prev.goal||frame.properties[0],entities:{...prev.entities,...(frame.quantity!==undefined?{quantity:frame.quantity}:{}),...(saysOwnSpaces&&frame.spaceCount!==undefined?{spaceCount:frame.spaceCount}:{})},alreadyExplained:[...new Set([...prev.alreadyExplained,...answered])],pending};this.states.set(id,s);return structuredClone(s);}
  reset(id='default'){this.states.delete(id);}
}
