/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {SupportSituationReasoner,understandSupportSituation} from '../../src/semantic/support-situation.ts';
import {analyzeText,defaultLanguageAdapters,normalizeText} from '../../src/semantic/languages.ts';
import {isRelatedSummary} from '../../src/semantic/related-content.ts';
import {compileContentCorpus} from '../../src/indexing/content-corpus.ts';

const shortNegativeConfirmation=/^(?:non(?:[, ]+(?:(?:aucune|pas de) confirmation|pas encore))?|(?:aucune|pas de) confirmation)[.!? ]*$/;
export function normalizeValidationReply(question,previousResult){
 return previousResult?.diagnostics?.language==='fr'&&previousResult?.diagnostics?.situation?.awaiting==='validation'&&shortNegativeConfirmation.test(normalizeText(question).trim())
  ?'Je n’ai reçu aucune confirmation.':question;
}

// Experimental French prerequisite recovery. Index complete atomic sentences,
// never a parent heading's unrelated SLA. All returned claims retain exact spans.
export function createPrerequisiteRecovery(pack,corpus=compileContentCorpus(pack.articles)){
 const fr=defaultLanguageAdapters.find(a=>a.id==='fr'),adapters=defaultLanguageAdapters;
 const related=new Set(pack.articles.filter(isRelatedSummary).map(a=>a.id));
 const entries=corpus.statements.filter(s=>s.prerequisite?.usable&&!related.has(s.evidence.source)).map(s=>({title:s.title,evidence:s.evidence,terms:s.terms,titleTerms:[]}));
 let pending;
 return {
  reset(){pending=undefined;},
  recover(question,graph,transport,result){
   const n=normalizeText(question).trim();
   // Reuse a pending prerequisite only for an explicit confirmation reply.
   // New topics/events must establish their own graph and evidence.
   const shortNegative=pending?.awaiting==='validation'&&shortNegativeConfirmation.test(n);
   const confirmation=shortNegative||/^(?:non[, ]*)?(?:je n ai (?:recu aucune|pas recu de) confirmation|pas encore)[.!? ]*$/.test(n)
    ||/^(?:oui[, ]+)?(?:(?:la validation|la confirmation) (?:a eu lieu|a ete effectuee|date de)|elle a ete validee|il a ete valide)\b/.test(n);
   const previous=confirmation?pending:undefined;pending=undefined;
   if(result.diagnostics.language!=='fr')return result;
   const situation=understandSupportSituation(shortNegative?'Je n’ai reçu aucune confirmation.':question,previous,adapters,fr,[]);
   if(!situation)return result;
   if(!previous){
    if(!transport.used||result.diagnostics.reasoning?.outcome!=='missing_rule')return result;
    const creation=graph.relations.find(r=>r.predicate==='create');
    const target=graph.mentions.find(m=>m.id===creation?.roles.target);
    if(!target)return result;
    // Entity roles, not unparsed temporal adjuncts such as "lundi".
    situation.targets=analyzeText(target.text,adapters,fr).concepts;
    if(!situation.targets.length)return result;
   }
   const candidates=entries.filter(e=>situation.targets.every(t=>e.terms.includes(t)));
   if(!candidates.length)return result;
   // The atomic sentence explicitly binds creation, validation and visibility.
   // The original document title remains in the citation, not operation inference.
   const reasoner=new SupportSituationReasoner(candidates.map(e=>({...e,title:'Créer'})));
   const decision=reasoner.respond(situation,'fr');
   if(decision.reasoning.outcome==='missing_rule')return result;
   pending=situation;
   const evidence=decision.passages.map(p=>({fact:{subject:candidates.find(e=>e.evidence===p.evidence).title,relation:'documented_passage',object:p.evidence.quote,evidence:p.evidence,extractor:'verbatim-passage/1'},score:1,matchedTerms:situation.targets}));
   return {...result,status:decision.status,answer:decision.answer,clarification:decision.clarification,evidence,media:[],links:[],diagnostics:{...result.diagnostics,situation:{...situation},reasoning:decision.reasoning,prerequisiteRecovery:'atomic-required-creation-validation/1'}};
  }
 };
}

// A procedure can carry its own article's video without a second user request.
// Require a real page URL, exact media evidence and a single cited document.
export function attachProcedureVideo(result,pack,corpus){
 if(result.status!=='answered'||result.diagnostics.intent!=='procedure'||result.media.some(m=>m.kind==='video'))return result;
 const page=a=>{try{const u=new URL(a.url);if(!['https:','http:'].includes(u.protocol))return;u.hash='';return u.href;}catch{return;}};
 const cited=pack.articles.filter(a=>result.evidence.some(e=>e.fact.evidence.source===a.id));
 const pages=new Set(cited.map(page).filter(Boolean));
 if(pages.size!==1||cited.some(a=>!page(a)))return result;
 const sections=corpus?corpus.sections.filter(s=>s.page===[...pages][0]):pack.articles.filter(a=>page(a)===[...pages][0]);
 const videos=sections.flatMap(a=>(a.media??[]).filter(m=>m.kind==='video'&&(!m.language||m.language.split('-')[0]===result.diagnostics.language)).map(m=>({article:pack.articles.find(p=>p.id===a.id),media:m})));
 if(!videos.length)return result;
 const extra=videos.map(({article,media})=>({fact:{subject:article.text.match(/^# (.+)/m)?.[1]??article.id,relation:'documented_passage',object:media.evidence.quote,evidence:media.evidence,extractor:'verbatim-passage/1'},score:1,matchedTerms:[]}));
 return {...result,media:[...new Map([...result.media,...videos.map(v=>v.media)].map(m=>[m.url,m])).values()],evidence:[...new Map([...result.evidence,...extra].map(e=>[JSON.stringify(e.fact.evidence),e])).values()],diagnostics:{...result.diagnostics,procedureVideo:'same-source-page/1'}};
}
