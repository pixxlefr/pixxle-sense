/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import { normalizeText, analyzeText } from './languages';
import type { LanguageAdapter } from './languages';

/** Finite, extractive definition/purpose grammar. No generated product facts. */
export function definitionRequest(question: string, previous?: string): {target:string;purpose:boolean} | undefined {
  const q=normalizeText(question).replace(/[?¿!.,]/g,' ').replace(/\s+/g,' ').trim();
  const purpose=/^(?:ok\s+)?(?:a\s+)?quoi sert\s+(.+)$/.exec(q);
  const definition=/^(?:ok\s+)?(?:c est quoi|qu est ce que|what is|que es)\s+(.+)$/.exec(q);
  const match=purpose??definition;if(!match)return;
  let target=match[1].replace(/^(?:le|la|les|l|un|une|the|el|la)\s+/,'').trim();
  if (/^(?:cette application|cet outil|ce service|cela|ca|this app|this application|this service)$/.test(target)) {
    if(!previous)return {target:'',purpose:Boolean(purpose)};
    target=previous;
  }
  return {target,purpose:Boolean(purpose)};
}

export function definitionSentence(quote: string, target: string, purpose: boolean): {quote:string;offset:number;score:number} | undefined {
  if(!target)return;
  // Parentheses surrounding a source acronym do not change its identity.
  const clean=(s:string)=>normalizeText(s).replace(/[()]/g,'').replace(/\s+/g,' ').trim();
  const needle=clean(target);
  const matches=[...quote.matchAll(/[^.!?\n]+(?:[.!?]|$)/gu)].flatMap(match=>{
    const sentence=match[0].trim(),n=clean(sentence);
    const escaped=needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    if(!new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`,'u').test(n))return [];
    const copula=new RegExp(`(?:^|\\s)${escaped}\\s+(?:est|is|es)\\s+(?:un|une|a|an|el|la)\\b`).test(n);
    const use=new RegExp(`(?:^pour .+, (?:utilisez|utiliser) .+${escaped}[.!]?$|${escaped} (?:vous )?(?:permet de|sert a|is used to|sirve para)\\b|^use ${escaped} to\\b)`).test(n);
    if(!copula&&!use)return [];
    return [{quote:sentence,offset:match.index!+match[0].indexOf(sentence),score:purpose?(use?2:1):(copula?2:1)}];
  });
  return matches.sort((a,b)=>b.score-a.score)[0];
}

/** Purpose attached to the requested requirement in the same source sentence. */
export function requirementReason(question:string, quote:string, adapters:readonly LanguageAdapter[],language:LanguageAdapter){
  const match=normalizeText(question).match(/^pourquoi (?:je dois|dois je|faut il|je devrais) (?:avoir|utiliser|activer|autoriser) (.+?)[?!.]*$/);
  if(!match)return;
  const terms=analyzeText(match[1],adapters,language).concepts;
  if(!terms.length)return;
  return [...quote.matchAll(/[^.!?\n]+(?:[.!?]|$)/gu)].flatMap(m=>{
    const sentence=m[0].trim(),n=normalizeText(sentence);
    const concepts=analyzeText(sentence,adapters,language).concepts;
    if(!terms.every(t=>concepts.includes(t))||!/\b(?:doit|devez|devrez|obligatoire|necessaire)\b/.test(n)||!/\bpour (?:l |la |le |les |vous |authentifier|proteger|verifier)/.test(n))return [];
    return [{quote:sentence,offset:m.index!+m[0].indexOf(sentence)}];
  })[0];
}
