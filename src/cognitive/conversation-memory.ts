/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {namedPhrases} from './language';
export type MemoryReferent={label:string;kind:'subject'|'entity'|'goal';turn:number;sourceIds:string[]};
export type MemoryState={turn:number;subject?:string;entities:MemoryReferent[];goals:string[];lastSources:string[];pendingClarification?:string};
export class ConversationMemory{
  private sessions=new Map<string,MemoryState>();
  get(sessionId='default'):MemoryState{return structuredClone(this.sessions.get(sessionId)||{turn:0,entities:[],goals:[],lastSources:[]});}
  update(sessionId:string,frame:{entities:string[];intent:string;original:string;subject?:string;referents?:string[]},sourceIds:string[]):MemoryState{
    const state=this.get(sessionId);state.turn++;
    if(frame.subject)state.subject=frame.subject;
    const labels=[...new Set([...frame.entities,...(frame.referents||[])])];
    const properSubjects=new Set(namedPhrases(frame.original).map(x=>x.toLocaleLowerCase('fr')));
    for(const label of labels){const existing=state.entities.find(e=>e.label.toLocaleLowerCase('fr')===label.toLocaleLowerCase('fr'));const kind=label===state.subject||properSubjects.has(label.toLocaleLowerCase('fr'))?'subject':'entity';if(existing){existing.turn=state.turn;existing.sourceIds=sourceIds;existing.kind=kind;}else state.entities.push({label,kind,turn:state.turn,sourceIds});}
    if(frame.intent!=='follow_up')state.goals=[frame.intent];
    state.lastSources=sourceIds;state.pendingClarification=undefined;
    state.entities=state.entities.filter(e=>state.turn-e.turn<=6).slice(-8);this.sessions.set(sessionId,state);return structuredClone(state);
  }
  reset(sessionId='default'):void{this.sessions.delete(sessionId);}
  activeReferents(sessionId='default'):string[]{const m=this.get(sessionId);return m.entities.filter(e=>e.kind==='entity'&&m.turn-e.turn<=3).map(e=>e.label);}
  resolveClarification(sessionId:string,label:string):void{const m=this.get(sessionId);m.entities=m.entities.filter(e=>e.kind==='subject'||e.label.toLocaleLowerCase('fr')===label.toLocaleLowerCase('fr'));m.pendingClarification=undefined;this.sessions.set(sessionId,m);}
  setClarification(sessionId:string,prompt:string):void{const m=this.get(sessionId);m.pendingClarification=prompt;this.sessions.set(sessionId,m);}
}
