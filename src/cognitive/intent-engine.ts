/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {IntentFrame,KnowledgePack,Subject} from './types';
import {isAnaphoric,namedPhrases,normalize,splitClauses,tokens} from './language';

export class IntentEngine {
  private entities:Subject[];
  constructor(private pack:KnowledgePack){
    this.entities=pack.documents.map(d=>({id:d.id,label:d.title.split(/[—–:|]/)[0].trim(),confidence:.92,sourceIds:[d.id]}));
  }
  analyze(input:string, memory:{subject?:string;referents:string[]}):IntentFrame{
    const normalized=normalize(input);const ann=isAnaphoric(input);const explicit=namedPhrases(input);
    const subjects=this.entities.filter(e=>normalize(input).includes(normalize(e.label))||explicit.some(n=>normalize(n)===normalize(e.label)));
    const intent:IntentFrame['intent']=/\b(bonjour|salut|bonsoir|coucou)\b/i.test(input)&&tokens(input).length<4?'greeting'
      :/\b(a quoi sert|c est quoi|qu est ce que|qu est ce qu|presente moi|explique moi|je decouvre|decouvre|debutant|premiere fois)\b/.test(normalized)?'discover'
      :/\b(difference|comparer|compare|versus)\b/.test(normalized)?'compare'
      :/\b(comment|etapes|procedure|faire|utiliser)\b/.test(normalized)?'procedure'
      :/\b(pourquoi|probleme|bloque|ne fonctionne|erreur|impossible)\b/.test(normalized)?'troubleshoot'
      :/\b(prix|tarif|combien coute|gratuit|coute)\b/.test(normalized)?'price'
      :/\b(combien|maximum|minimum|limite|quantite|nombre de)\b/.test(normalized)?'quantity'
      :/\b(quand|delai|duree|expiration)\b/.test(normalized)?'when'
      :/\b(ou|adresse|emplacement|lieu)\b/.test(normalized)?'where'
      :ann?'follow_up':'explain';
    let candidates=subjects;
    if(!candidates.length&&memory.subject){candidates=this.entities.filter(e=>e.id===memory.subject||e.label===memory.subject);}
    const ambiguous=ann&&memory.referents.length>1&&!subjects.length;
    const detail:IntentFrame['detail']=/\b(en detail|complet|exhaustif|toutes les informations)\b/.test(normalized)?'detailed':/\b(simplement|en bref|rapidement|debutant|premiere fois)\b/.test(normalized)?'simple':'normal';
    const expectedResponse:IntentFrame['expectedResponse']=intent==='procedure'?'steps':intent==='discover'||intent==='explain'?'explanation':ambiguous?'clarification':'fact';
    return {original:input,normalized,intent,expectedResponse,detail,entities:[...new Set([...explicit,...candidates.map(x=>x.label)])],anaphoric:ann,negated:/\b(ne|pas|jamais|aucun|aucune|plus)\b/.test(normalized),clauses:splitClauses(input),subjects:candidates,ambiguous};
  }
}
