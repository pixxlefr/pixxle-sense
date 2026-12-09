/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {analyzeText,defaultLanguageAdapters,languageOf,normalizeText,words} from '../semantic/languages';
import type {EvidenceSpan,SourceArticle} from '../semantic/types';
import {validMedia} from '../semantic/media';
import {validLink} from '../semantic/links';

type Operation='add'|'claim'|'edit'|'delete'|'export'|'send';
export type CorpusStatement={
 id:string;sectionId:string;title:string;language:string;evidence:EvidenceSpan;terms:string[];
 operation:{candidates:Operation[];resolved?:Operation;origin:'sentence'|'section'|'ambiguous'|'unknown'};
 qualifiers:{conditional:boolean;negative:boolean;businessCalendar:boolean};
 kinds:Array<'passage'|'prerequisite'|'duration'|'procedure_step'>;
 prerequisite?:{event:'validation';outcome:'visibility';required:true;usable:boolean};
 durations:Array<{value:number;unit:'minute'|'hour'|'day';hours:number;bound:'minimum'|'maximum'|'unspecified';clock:'validation'|'unspecified';usableForComparison:boolean}>;
 step?:number;
};
export type ContentCorpus={
 format:'sense-content-corpus/1';extractor:'bounded-content/1';sourceFingerprint:string;
 statements:CorpusStatement[];sections:Array<{id:string;title:string;page?:string;statementIds:string[];media:SourceArticle['media'];links:SourceArticle['links']}>;
 vocabulary:string[];stats:{statements:number;prerequisites:number;usablePrerequisites:number;durations:number;steps:number;media:number;links:number;ambiguousOperations:number};
 limitations:string[];
};
const patterns:Array<[Operation,RegExp]>=[
 ['claim',/\b(?:revendiqu\w*|revendic\w*|claim\w*|reclamar|reclamacion)\b/],
 ['add',/\b(?:ajout\w*|creer|cree|creation|inscri\w*|enregistr\w*|add(?:ed|ing)?|creat\w*|register\w*|anad\w*|agreg\w*|crear|creacion|registr\w*)\b/],
 ['edit',/\b(?:modifi\w*|edit\w*|chang\w*|cambi\w*)\b/],
 ['delete',/\b(?:supprim\w*|effac\w*|delet\w*|elimin\w*)\b/],
 ['export',/\bexport\w*\b/],['send',/\b(?:envoy\w*|soumet\w*|soumis\w*|submit\w*|send|sent|enviar)\b/]
];
const operations=(s:string)=>patterns.filter(([,re])=>re.test(normalizeText(s))).map(([op])=>op);
const pageOf=(s:string|undefined)=>{try{const u=new URL(s!);if(!['http:','https:'].includes(u.protocol))return;u.hash='';return u.href;}catch{return;}};
// Drift checksum, not a signature or a security boundary. Bind resources as well
// as text so a media-only update cannot silently reuse an old corpus.
export function corpusFingerprint(articles:SourceArticle[]):string{
 const data=JSON.stringify(articles.map(a=>({id:a.id,text:a.text,url:a.url,language:a.language,...(a.headingPath?{headingPath:a.headingPath}:{}),media:a.media??[],links:a.links??[]})));
 let a=2166136261,b=5381;for(let i=0;i<data.length;i++){a=Math.imul(a^data.charCodeAt(i),16777619);b=Math.imul(b,33)^data.charCodeAt(i);}
 return `drift-v1:${data.length}:${(a>>>0).toString(16)}:${(b>>>0).toString(16)}`;
}
const numberWords:Record<string,number>={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,one:1,two:2,three:3,four:4,five:5,seven:7,eight:8,nine:9,ten:10,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10};
function durations(text:string,qualified:boolean):CorpusStatement['durations']{
 const n=normalizeText(text),out:CorpusStatement['durations']=[];
 for(const m of n.matchAll(/\b(\d+(?:[.,]\d+)?|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|one|two|three|four|five|six|seven|eight|nine|ten|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+(minutes?|min|heures?|hours?|horas?|jours?|days?|dias?)\b/g)){
  const value=numberWords[m[1]]??Number(m[1].replace(',','.')),unit=/^(?:minute|min)/.test(m[2])?'minute':/^(?:heure|hour|hora)/.test(m[2])?'hour':'day';
  const prefix=n.slice(Math.max(0,m.index!-45),m.index),minimum=/(?:minimum(?: de)?|au moins|at least|al menos)\s*$/.test(prefix),maximum=/(?:maximum(?: de)?|au plus|jusqu a|sous|dans(?: un delai de)?|within|up to|at most|hasta)\s*$/.test(prefix);
  const clock=/(?:apres|after|tras|despues de)\s+(?:(?:la|the|su)\s+)?(?:validation|verification|approval|validacion)/.test(n)?'validation':'unspecified';
  out.push({value,unit,hours:value*(unit==='day'?24:unit==='minute'?1/60:1),bound:minimum?'minimum':maximum?'maximum':'unspecified',clock,usableForComparison:!qualified&&maximum&&!minimum&&clock==='validation'});
 }
 if(out.length!==1)out.forEach(d=>d.usableForComparison=false);
 return out;
}
function spans(article:SourceArticle):EvidenceSpan[]{
 const out:EvidenceSpan[]=[];
 for(const line of article.text.matchAll(/[^\n]+/g)){
  if(/^\s*[#>]/.test(line[0]))continue;
  let begin=0;
  for(let i=0;i<=line[0].length;i++){
   const end=i===line[0].length;
   if(!end&&(!/[.!?]/.test(line[0][i])||!/\s/.test(line[0][i+1]??'')||/\d/.test(line[0][i-1]??'')&&/\d/.test(line[0][i+1]??'')))continue;
   const raw=line[0].slice(begin,end?i:i+1),quote=raw.trim();
   if(quote&&!/^\d+[.]?$/.test(quote)){const start=line.index!+begin+raw.indexOf(quote);out.push({source:article.id,start,end:start+quote.length,quote});}
   begin=i+1;
  }
 }
 return out;
}
export function compileContentCorpus(articles:SourceArticle[]):ContentCorpus{
 const statements:CorpusStatement[]=[],sections:ContentCorpus['sections']=[],vocabulary=new Set<string>();
 const ids=new Set<string>();
 for(const article of articles){
  if(ids.has(article.id))throw Error('Duplicate corpus source');ids.add(article.id);
  for(const media of article.media??[])if(!validMedia(media,article))throw Error('Invalid corpus media evidence');
  for(const link of article.links??[])if(!validLink(link,article))throw Error('Invalid corpus link evidence');
  const title=article.text.match(/^# (.+)/m)?.[1]??article.id,headingOps=operations(title.split(' — ').at(-1)!);
  const language=languageOf(article.text,defaultLanguageAdapters,article.language??'fr');
  for(const w of words(article.text))vocabulary.add(w);
  const section:ContentCorpus['sections'][number]={id:article.id,title,page:pageOf(article.url),statementIds:[],media:article.media??[],links:article.links??[]};
  const add=(evidence:EvidenceSpan,step?:number)=>{
   const n=normalizeText(evidence.quote),bodyOps=operations(n),candidates=bodyOps.length?bodyOps:headingOps;
   const operation:CorpusStatement['operation']={candidates,origin:candidates.length>1?'ambiguous':bodyOps.length?'sentence':headingOps.length?'section':'unknown',...(candidates.length===1?{resolved:candidates[0]}:{})};
   const qualifiers={conditional:/\b(?:si|sauf|uniquement|lorsque|if|unless|only|cuando|excepto|solo)\b/.test(n),negative:/\b(?:ne|pas|sans|aucun|not|never|without|no|sin)\b/.test(n),businessCalendar:/\b(?:jours? (?:ouvres|ouvrables)|business days?|working days?|dias? (?:habiles|laborables))\b/.test(n)};
   // A numbered block can contain multiple events. Quantified rules come only
   // from atomic passages, never from the entire surrounding step.
   const qualified=Object.values(qualifiers).some(Boolean),ds=step===undefined?durations(n,qualified||!operation.resolved):[];
   // Explicit bounded French prerequisite forms. Other candidate dependencies
   // remain passages with qualifiers; we do not manufacture a causal relation.
   const prerequisite= step===undefined&&/\b(?:valider|validation)\b/.test(n)&&/\b(?:indispensable|necessaire|obligatoire)\b/.test(n)&&/\b(?:apparaisse|apparait|visible)\b/.test(n)
    ?{event:'validation' as const,outcome:'visibility' as const,required:true as const,usable:!qualified&&operation.resolved==='add'&&/\bpour que\b/.test(n)&&/\b(?:indispensable|necessaire|obligatoire) de (?:creer|ajouter|enregistrer) et valider\b/.test(n)}:undefined;
   const s:CorpusStatement={id:`${article.id}::s${section.statementIds.length+1}`,sectionId:article.id,title,language:language.id,evidence,terms:analyzeText(evidence.quote,defaultLanguageAdapters,language).concepts,operation,qualifiers,kinds:['passage',...(prerequisite?['prerequisite' as const]:[]),...(ds.length?['duration' as const]:[]),...(step===undefined?[]:['procedure_step' as const])],durations:ds,...(prerequisite?{prerequisite}:{}),...(step===undefined?{}:{step})};
   section.statementIds.push(s.id);statements.push(s);
  };
  for(const evidence of spans(article))add(evidence);
  // Ordered steps are retained as full spans, even when they contain punctuation.
  for(const line of article.text.matchAll(/[^\n]+/g))if(!/^\s*#/.test(line[0]))for(const m of line[0].matchAll(/(?:^|\s)(\d+)\.\s+(.+?)(?=\s+\d+\.\s+|$)/g)){
   const quote=m[2].trim(),start=line.index!+m.index!+m[0].indexOf(m[2]);add({source:article.id,start,end:start+quote.length,quote},Number(m[1]));
  }
  sections.push(section);
 }
 return {format:'sense-content-corpus/1',extractor:'bounded-content/1',sourceFingerprint:corpusFingerprint(articles),statements,sections,vocabulary:[...vocabulary].sort(),stats:{statements:statements.length,prerequisites:statements.filter(s=>s.prerequisite).length,usablePrerequisites:statements.filter(s=>s.prerequisite?.usable).length,durations:statements.reduce((a,s)=>a+s.durations.length,0),steps:statements.filter(s=>s.step!==undefined).length,media:sections.reduce((a,s)=>a+(s.media?.length??0),0),links:sections.reduce((a,s)=>a+(s.links?.length??0),0),ambiguousOperations:statements.filter(s=>s.operation.origin==='ambiguous').length},limitations:['Bounded lexical extraction; not general language understanding.','Prerequisite inference currently supports bounded French forms only.','Temporal references and account state are never verified by indexing.','Minimum, conditional, ambiguous and business-calendar delays are not automatic maximum deadlines.','A shared source page associates resources; it does not establish step-level relevance.']};
}
/** Validate a published corpus before it can influence answers. Recompile once
 * at load to reject forged derived metadata as well as stale or invalid spans.
 * No extraction runs per question. This is integrity checking, not authentication. */
export function loadContentCorpus(value:unknown,articles:SourceArticle[]):ContentCorpus{
 const expected=compileContentCorpus(articles);
 if(JSON.stringify(value)!==JSON.stringify(expected))throw Error('Invalid or stale SENSE content corpus');
 return expected;
}
