/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {normalizeText, words} from './languages';
import type {LanguageAdapter} from './languages';

/** Remove only conversational framing. Content and source text stay untouched. */
export function conversationalQuery(text:string):string {
  let q=text.trim();
  for(let i=0;i<3;i++){
    q=q.replace(/^(?:bonjour|bonsoir|salut|merci|hello|hi|thanks|thank you|hola|gracias)\b[\s,!.:¿]*/iu,'')
      .replace(/^(?:j[’']aimerais savoir|je (?:souhaite|voudrais|veux) savoir|(?:est[- ]ce que )?(?:tu peux|vous pouvez|pourrais[- ]tu|pourriez[- ]vous) (?:me )?(?:dire|expliquer)|(?:could|can|would) you (?:please )?(?:tell me|explain)|i (?:would like|want) to know|quisiera saber|puedes decirme)\s+/iu,'');
  }
  return q.replace(/[,\s]+(?:s[’']il (?:vous|te) pla[iî]t|merci|please|por favor)\s*[.!?]*$/iu,'').trim();
}

function oneEdit(a:string,b:string):boolean {
  if(a===b||Math.abs(a.length-b.length)>1)return false;
  if(a.length===b.length){
    const different=[...a].flatMap((c,i)=>c===b[i]?[]:[i]);
    return different.length===1||(different.length===2&&different[1]===different[0]+1&&a[different[0]]===b[different[1]]&&a[different[1]]===b[different[0]]);
  }
  const [short,long]=a.length<b.length?[a,b]:[b,a];let i=0;while(i<short.length&&short[i]===long[i])i++;
  return short.slice(i)===long.slice(i+1);
}

/** Correct at most one generic language word, never a product name, code or
 * number. Ambiguous edits remain unknown constraints instead of being dropped. */
export function correctQueryTypos(text:string,adapters:readonly LanguageAdapter[],known:ReadonlySet<string>) {
  const forms=new Map<string,Set<string>>();
  for(const adapter of adapters)for(const [concept,values] of Object.entries(adapter.concepts))for(const value of values){
    const form=normalizeText(value);if(words(form).length!==1)continue;
    if(!forms.has(form))forms.set(form,new Set());forms.get(form)!.add(concept);
  }
  const corrections:Array<{from:string;to:string}>=[];
  const result=text.replace(/[\p{L}\p{N}]+/gu,raw=>{
    const word=normalizeText(raw);
    if(corrections.length||word.length<6||!/^[a-z]+$/.test(word)||known.has(word)||forms.has(word))return raw;
    const candidates=[...forms].filter(([form])=>oneEdit(word,form));
    const concepts=new Set(candidates.flatMap(([,values])=>[...values]));
    if(concepts.size!==1)return raw;
    const to=candidates[0][0];corrections.push({from:raw,to});return to;
  });
  return {text:result,corrections};
}

/** Negative method constraints require the same explicit wording in a source.
 * A positive procedure cannot prove that its required step may be omitted. */
export function exclusionClauses(text:string):string[] {
  const normalized=normalizeText(text);
  return [...normalized.matchAll(/\b(?:sans|without|sin)\s+([^?!.;,]+)/gu)].map(m=>words(m[0]).join(' '));
}
