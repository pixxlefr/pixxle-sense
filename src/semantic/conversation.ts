/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {SiteStructure} from '../indexing/site-structure';
import {compileSiteStructure,contextualSources} from '../indexing/site-structure';
import {isRelatedSummary} from './related-content';
import { resolveSourceUrl } from './media';
import {conversationalQuery, correctQueryTypos, exclusionClauses} from './query-understanding';
import {SupportSituationReasoner, understandSupportSituation} from './support-situation';
import type {SupportSituation, SupportReasoning} from './support-situation';
import { definitionRequest, definitionSentence, requirementReason } from './definitions';
import type { KnowledgeFact, KnowledgePack, SourceLink, SourceMedia } from './types';
import { actions, analyzeText, conversationLanguageAdapters, languageOf, normalizeText, questionConcepts, words } from './languages';
import type { Intent, LanguageAdapter } from './languages';

type Passage = {
  subject: string; relation: 'documented_passage'; object: string;
  evidence: KnowledgeFact['evidence']; extractor: 'verbatim-passage/1';
};
export type ConversationEvidence = { fact: KnowledgeFact | Passage; score: number; matchedTerms: string[] };
export type ConversationResult = {
  clarification?: {choices:Array<{label:string;question:string}>};
  status: 'answered' | 'ambiguous' | 'not_found'; answer: string; evidence: ConversationEvidence[]; media: SourceMedia[]; links:SourceLink[];
  diagnostics: {
    engine: 'symbolic-context/1'; queryTerms: string[]; intent: Intent;
    language: string; supportedLanguages: string[]; contextSource?: string;
    inheritedTerms: string[]; resolution: 'explicit' | 'follow_up' | 'conditional' | 'confirmation' | 'clarification' | 'unsupported_language';
    sectionExpansion?: 'source-heading/1';
    pageContext?:{pageUrl:string;preferredSources:number;mode:'preference-only'};
    dialogue?: { anchor: string[]; focus: string[] };
    corrections?: Array<{from:string;to:string}>;
    normalizedQuestion?:string;
    situation?:SupportSituation;
    reasoning?:SupportReasoning;
    rejection?:'question_too_long'|'multiple_actions';
  };
};
export type ConversationOptions = { subject?: string; pageUrl?:string; languageAdapters?: readonly LanguageAdapter[] };
type IndexedPassage = { fact: Passage; terms: string[]; titleTerms: string[]; documentTerms: string[]; rootTerms: string[]; language: LanguageAdapter };
type Frame = { source: string; topics: string[]; focus: string[]; operation?:string };
const topicTerms = (terms: string[]) => terms.filter(t=>!actions.has(t) && !questionConcepts.has(t));
const supportsIntent = (passage: IndexedPassage, intent: Intent) => {
  const has = (...concepts:string[]) => concepts.some(c=>passage.terms.includes(c));
  if (intent === 'reason') return /pourquoi|\bwhy\b|por que/.test(normalizeText(passage.fact.subject.split(' — ').at(-1)!)) || /parce que|\bcar\b|en raison|afin de|because|\bsince\b|porque|debido a/.test(normalizeText(passage.fact.evidence.quote));
  if (intent === 'delay') return has('minute','hour','day','delay');
  if (intent === 'cost') return has('free','price','cost');
  if (intent === 'quantity') return has('quantity') || /chaque|each|cada|moins de|less than|menos de|\d/.test(normalizeText(passage.fact.evidence.quote));
  if (intent === 'procedure' && passage.titleTerms.includes('download')) return true;
  if (intent === 'procedure') return /(?:^|\s)1\.\s*\p{L}.*(?:\s)2\.\s*\p{L}/u.test(passage.fact.evidence.quote) || has('must','then','open') || /il faut|you need|hay que|reduisez/.test(normalizeText(passage.fact.evidence.quote));
  return true;
};

/** Model-free retrieval with shared concepts, explicit discourse frames and exact
 * source spans. Language adapters are finite vocabularies, not universal NLP. */
export class SemanticConversation {
  private active?: Frame;
  private preferredSources=new Set<string>();
  private structure?:SiteStructure;
  private pageUrl?:string;
  private definitionTopic?: string;
  private pending?: { passage: IndexedPassage; evidence: ConversationEvidence; topics: string[]; focus: string[] };
  private choices?: { terms: string[]; intent: Intent; passages: IndexedPassage[] };
  private lastLanguage: string;
  private readonly adapters: readonly LanguageAdapter[];
  private readonly passages: IndexedPassage[];
  private readonly postings=new Map<string,Set<IndexedPassage>>();
  private readonly knownWords:ReadonlySet<string>;
  private readonly documents=new Map<string,string>();
  private supportSituation?:SupportSituation;
  private readonly supportReasoner:SupportSituationReasoner;
  constructor(private readonly pack: KnowledgePack, private readonly options: ConversationOptions = {}) {
    this.adapters = options.languageAdapters ?? conversationLanguageAdapters;
    if (!this.adapters.length) throw new Error('SENSE requires at least one language adapter.');
    this.lastLanguage = this.adapters.find(a=>a.id===pack.language)?.id ?? this.adapters[0].id;
    this.knownWords=new Set(pack.articles.flatMap(a=>words(a.text)));
    for(const article of pack.articles){
      const resolved=article.url&&resolveSourceUrl(article.url);
      if(resolved){const url=new URL(resolved);url.hash='';this.documents.set(article.id,url.href);}
    }
    // A guide can name its product in the source path and its requested facet
    // in a sibling section. This context only admits procedure candidates whose
    // root heading names the requested action; it never becomes answer evidence.
    const documentTerms=new Map<string,Set<string>>();
    for(const article of pack.articles.filter(a=>!isRelatedSummary(a))){
      const key=this.documents.get(article.id)??article.id;
      const terms=documentTerms.get(key)??new Set<string>();
      const resolved=this.documents.get(article.id);
      const path=resolved?new URL(resolved).pathname.replace(/[-_/]/g,' '):'';
      for(const term of analyzeText(article.text+' '+path,this.adapters,this.adapters.find(a=>a.id===article.language)??this.adapters[0]).concepts)terms.add(term);
      documentTerms.set(key,terms);
    }
    this.passages = pack.articles.filter(a=>!isRelatedSummary(a)).flatMap(article => {
      const subject = article.text.match(/^# (.+)/m)?.[1] ?? article.id;
      return [...article.text.matchAll(/[^\n]+/g)].flatMap(match => {
        const raw = match[0];
        if (/^\s*(?:[#>]|!\[|\[(?:Vidéo|Video)\s*:)/iu.test(raw) || !raw.trim()) return [];
        const quote = raw.trim(), start = match.index! + raw.indexOf(quote);
        const language = languageOf(quote,this.adapters,pack.language);
        return [{ fact:{ subject, relation:'documented_passage' as const, object:quote,
          evidence:{source:article.id,start,end:start+quote.length,quote},extractor:'verbatim-passage/1' as const },
          terms:analyzeText(quote,this.adapters,language).concepts,
          titleTerms:analyzeText(subject,this.adapters,language).concepts,
          documentTerms:[...(documentTerms.get(this.documents.get(article.id)??article.id)??[])],
          rootTerms:analyzeText(article.headingPath?.[0]??subject.split(' — ')[0],this.adapters,language).concepts, language }];
      });
    });
    this.setPageContext(options.pageUrl);
    this.supportReasoner=new SupportSituationReasoner(this.passages.map(p=>({title:p.fact.subject,evidence:p.fact.evidence,terms:[...p.terms,...p.titleTerms],titleTerms:analyzeText(p.fact.subject.split(' — ').at(-1)!,this.adapters,p.language).concepts})));
    // One local inverted index per session. Query intersections avoid rescanning
    // every document, while final intent and exact-evidence checks stay unchanged.
    for(const passage of this.passages)for(const term of new Set([...passage.terms,...passage.titleTerms,...passage.documentTerms])){
      if(!this.postings.has(term))this.postings.set(term,new Set());
      this.postings.get(term)!.add(passage);
    }
  }

  reset(): void {
    this.active = undefined; this.pending = undefined; this.choices=undefined; this.definitionTopic = undefined;
    this.supportSituation=undefined;
    this.lastLanguage = this.adapters.find(a=>a.id===this.pack.language)?.id ?? this.adapters[0].id;
  }

  /** Update a local preference without removing any source from the corpus. */
  setPageContext(pageUrl?:string){
    this.pageUrl=pageUrl;
    if(pageUrl)this.structure??=compileSiteStructure(this.pack.articles);
    this.preferredSources=pageUrl?contextualSources(this.structure!,pageUrl):new Set();
  }
  /** Optional per-turn language is for SDK hosts; the UI uses automatic detection. */
  ask(question: string, options: {language?: string} = {}): ConversationResult {
    const requested = options.language?.toLowerCase().split('-')[0];
    const language = requested ? this.adapters.find(a=>a.id===requested) : languageOf(question,this.adapters,this.lastLanguage);
    const fallback = this.adapters.find(a=>a.id===this.lastLanguage) ?? this.adapters[0];
    const diagnostics: ConversationResult['diagnostics'] = {
      engine:'symbolic-context/1', queryTerms:[], intent:'lookup', language:requested ?? language!.id,
      supportedLanguages:this.adapters.map(a=>a.id), inheritedTerms:[], resolution:'explicit',
    };
    const result = (status:ConversationResult['status'],answer:string,evidence:ConversationEvidence[]=[]): ConversationResult => {
      if(this.active)diagnostics.dialogue={anchor:[...this.active.topics],focus:[...this.active.focus]};
      const media = status === 'answered' ? this.pack.articles.flatMap(article => (article.media ?? []).filter(item =>
        (!item.language || item.language.split('-')[0] === diagnostics.language) && evidence.some(({fact}) => fact.evidence.source === item.evidence.source
          && fact.evidence.start <= item.evidence.start && fact.evidence.end >= item.evidence.end))) : [];
      const links=status==='answered'?this.pack.articles.flatMap(article=>(article.links??[]).filter(item=>evidence.some(({fact})=>fact.evidence.source===item.evidence.source&&fact.evidence.start<=item.evidence.start&&fact.evidence.end>=item.evidence.end))):[];
      return {status,answer,evidence,links:[...new Map(links.map(item=>[item.url,item])).values()],media:[...new Map(media.map(item=>[item.url,item])).values()],diagnostics};
    };
    if (!language) {
      this.supportSituation=undefined;
      diagnostics.resolution='unsupported_language';
      return result('not_found',fallback.messages.unsupported(requested!));
    }
    if(question.length>4096){this.active=undefined;this.pending=undefined;this.choices=undefined;this.definitionTopic=undefined;this.supportSituation=undefined;diagnostics.rejection='question_too_long';return result('not_found',language.messages.missing);}
    this.lastLanguage=language.id;
    const corrected=correctQueryTypos(conversationalQuery(question),this.adapters,this.knownWords);
    diagnostics.corrections=corrected.corrections;diagnostics.normalizedQuestion=corrected.text;
    const retrievalQuestion=corrected.text.replace(/^(?:je parle de|i mean|me refiero a)\s+/iu,'')
      .replace(/\s+(?:apres|après|ensuite|afterwards|later|despues|después)\s*[?!.]*$/iu,'');
    const analysis=analyzeText(retrievalQuestion,this.adapters,language);
    const scope=analyzeText(this.options.subject ?? '',this.adapters,language).concepts;
    const queryTerms=analysis.intent==='overview'?analysis.concepts.filter(t=>!scope.includes(t)):analysis.concepts;
    let contentTerms=queryTerms.filter(t=>!questionConcepts.has(t));
    diagnostics.queryTerms=queryTerms; diagnostics.intent=analysis.intent;
    const render = (passage:IndexedPassage) => passage.language.id===language.id
      ? passage.fact.evidence.quote : `${language.messages.source(passage.language.id)}\n${passage.fact.evidence.quote}`;
    const previousSituation=this.supportSituation;
    // Read reported events before fuzzy typo correction ("ajouté" is not a
    // misspelling of "ajouter": changing its tense would erase the event).
    const situationQuestion=conversationalQuery(question);
    this.supportSituation=understandSupportSituation(situationQuestion,previousSituation,this.adapters,language,scope);
    if(this.supportSituation){
      diagnostics.normalizedQuestion=situationQuestion;diagnostics.corrections=[];
      diagnostics.queryTerms=analyzeText(situationQuestion,this.adapters,language).concepts.filter(t=>!scope.includes(t));
      const decision=this.supportReasoner.respond(this.supportSituation,language.id,scope);
      this.active=undefined;this.pending=undefined;this.choices=undefined;this.definitionTopic=undefined;
      diagnostics.situation={...this.supportSituation,targets:[...this.supportSituation.targets]};
      diagnostics.reasoning=decision.reasoning;diagnostics.intent='delay';
      diagnostics.resolution=decision.reasoning.outcome==='missing_condition'?'conditional':previousSituation?'follow_up':'explicit';
      const evidence:ConversationEvidence[]=decision.passages.map(p=>({fact:{subject:p.title,relation:'documented_passage',object:p.evidence.quote,evidence:p.evidence,extractor:'verbatim-passage/1'},score:1,matchedTerms:this.supportSituation!.targets}));
      if(evidence.length===1)this.active={source:evidence[0].fact.evidence.source,topics:this.supportSituation.targets,focus:this.supportSituation.targets,operation:this.supportSituation.operation};
      return {...result(decision.status,decision.answer,evidence),clarification:decision.clarification};
    }
    const requestedActions=contentTerms.filter(t=>actions.has(t)&&t!=='open');
    if(requestedActions.length>1&&/\b(?:et|and|y)\b/.test(normalizeText(retrievalQuestion))){
      this.active=undefined;this.pending=undefined;this.choices=undefined;this.definitionTopic=undefined;
      diagnostics.rejection='multiple_actions';return result('ambiguous',language.messages.clarify);
    }
    const exclusions=exclusionClauses(retrievalQuestion);

    // A media follow-up keeps the active document, even when its tutorial is
    // in a sibling section. Its own exact citation remains the proof; unrelated
    // pages and explicit new topics must never borrow the previous video's URL.
    const mediaWords=new Set(['video','videos','tutoriel','tutoriels','tutorial','tutorials','tuto','tutos']);
    const mediaRequest=queryTerms.some(t=>mediaWords.has(t));
    const requestWords=new Set([...mediaWords,'as','avez','aurais','auriez','montre','montrer','have','got','show','there','tienes','tiene','hay','mostrar','ca','cela','this','that','eso']);
    const mediaOnly=mediaRequest&&contentTerms.every(t=>requestWords.has(t));
    if(mediaOnly&&!/\b(?:pas|sans|not|without|sin)\b/.test(normalizeText(question))){
      diagnostics.resolution='follow_up';
      if(!this.active)return result('ambiguous',language.messages.clarify);
      diagnostics.contextSource=this.active.source;
      const activeArticle=this.pack.articles.find(a=>a.id===this.active!.source);
      const documentUrl=(value:string|undefined)=>{const resolved=value&&resolveSourceUrl(value);if(!resolved)return;const url=new URL(resolved);url.hash='';return url.href;};
      const activeUrl=documentUrl(activeArticle?.url);
      const media=this.pack.articles.filter(a=>a.id===activeArticle?.id||(activeUrl&&documentUrl(a.url)===activeUrl))
        .flatMap(a=>(a.media??[]).filter(m=>m.kind==='video'&&(!m.language||m.language.split('-')[0]===language.id)).map(m=>({article:a,media:m})));
      if(!media.length)return result('not_found',language.messages.missing);
      const evidence:ConversationEvidence[]=[...new Map(media.map(({article,media})=>{
        const quote=media.evidence.quote;
        const fact:Passage={subject:article.text.match(/^# (.+)/m)?.[1]??article.id,relation:'documented_passage',object:quote,evidence:media.evidence,extractor:'verbatim-passage/1'};
        return [JSON.stringify(media.evidence),{fact,score:1,matchedTerms:queryTerms.filter(t=>mediaWords.has(t))}];
      })).values()];
      const response=result('answered',[...new Set(evidence.map(e=>e.fact.evidence.quote))].join('\n\n'),evidence);
      return {...response,media:response.media.filter(m=>m.kind==='video')};
    }

    const pending=this.pending;
    this.pending=undefined;
    const choices=this.choices;
    this.choices=undefined;
    if (pending && analysis.intent==='lookup' && analysis.confirm && !analysis.deny && contentTerms.every(t=>[...pending.passage.terms,...pending.passage.titleTerms].includes(t))) {
      diagnostics.resolution='confirmation'; diagnostics.contextSource=pending.passage.fact.evidence.source;
      this.active={source:pending.passage.fact.evidence.source,topics:pending.topics,focus:pending.focus};
      return result('answered',render(pending.passage),[pending.evidence]);
    }
    if (pending && analysis.deny) {
      this.active=undefined;
      return result('not_found',language.messages.missing);
    }
    // Definitions use a source sentence with an explicit definition or purpose.
    // A definition request must never fall through to the table of contents.
    const definition=definitionRequest(retrievalQuestion,this.definitionTopic);
    if(definition){
      const candidates=this.passages.flatMap(passage=>{
        const sentence=definitionSentence(passage.fact.evidence.quote,definition.target,definition.purpose);
        if(!sentence)return [];
        const start=passage.fact.evidence.start+sentence.offset;
        const fact:Passage={...passage.fact,object:sentence.quote,evidence:{source:passage.fact.evidence.source,start,end:start+sentence.quote.length,quote:sentence.quote}};
        return [{passage:{...passage,fact},fact,score:sentence.score,matchedTerms:[]}];
      }).sort((a,b)=>b.score-a.score);
      const best=candidates.filter(c=>c.score===candidates[0]?.score);
      const unique=[...new Map(best.map(c=>[c.fact.evidence.quote,c])).values()];
      if(unique.length===1){
        const selected=unique[0];this.definitionTopic=definition.target;
        const topics=topicTerms(analyzeText(definition.target,this.adapters,language).concepts);
        this.active={source:selected.fact.evidence.source,topics,focus:topics};
        return result('answered',render(selected.passage),[{fact:selected.fact,score:selected.score,matchedTerms:[]}]);
      }
      this.active=undefined;this.definitionTopic=undefined;
      return result(unique.length?'ambiguous':'not_found',unique.length?language.messages.ambiguous:language.messages.missing);
    }
    this.definitionTopic=undefined;
    // A short clarification refines the unresolved request. Restrict it to the
    // original candidates; a new action/question starts a new request instead.
    const clarifying=choices && analysis.intent==='lookup' && !analysis.confirm && !analysis.deny
      && contentTerms.length>0 && !contentTerms.some(t=>actions.has(t))
      && choices.passages.some(p=>contentTerms.every(t=>[...p.terms,...p.titleTerms].includes(t)));
    if(clarifying){
      contentTerms=[...new Set([...choices.terms,...contentTerms])];
      analysis.intent=choices.intent;diagnostics.intent=choices.intent;
      diagnostics.resolution='clarification';diagnostics.inheritedTerms=choices.terms;
    }
    if(analysis.intent==='reason'){
      const candidates=this.passages.flatMap(passage=>{
        const sentence=requirementReason(question,passage.fact.evidence.quote,this.adapters,language);
        if(!sentence)return [];
        const start=passage.fact.evidence.start+sentence.offset;
        const fact:Passage={...passage.fact,object:sentence.quote,evidence:{source:passage.fact.evidence.source,start,end:start+sentence.quote.length,quote:sentence.quote}};
        return [{passage:{...passage,fact},fact,score:1,matchedTerms:[]}];
      });
      const unique=[...new Map(candidates.map(c=>[c.fact.evidence.quote,c])).values()];
      if(unique.length===1){
        this.active={source:unique[0].fact.evidence.source,topics:[],focus:[]};
        return result('answered',render(unique[0].passage),[{fact:unique[0].fact,score:1,matchedTerms:[]}]);
      }
    }
    // A corpus overview lists real headings, without inventing a product definition.
    if (analysis.intent==='overview' && this.options.subject && !contentTerms.length) {
      const evidence:ConversationEvidence[]=this.pack.articles.flatMap(article=>{
        const match=article.text.match(/^# (.+)/m);
        if (!match) return [];
        const quote=match[1],start=match.index!+2;
        return [{fact:{subject:quote,relation:'documented_passage' as const,object:quote,
          evidence:{source:article.id,start,end:start+quote.length,quote},extractor:'verbatim-passage/1' as const},score:1,matchedTerms:[]}];
      });
      this.active=undefined;
      return result('answered',`${language.messages.overview(this.options.subject)}\n${evidence.map(e=>`• ${e.fact.evidence.quote}`).join('\n')}\n\n${language.messages.overviewEnd}`,evidence);
    }
    // Explicit topics replace the previous topic. An explicit new action replaces
    // the old action, while a pronoun may inherit the topic across languages.
    const explicitTopics=topicTerms(contentTerms);
    const dependent=contentTerms.length===0 && (analysis.referential || analysis.intent!=='lookup');
    // An explicitly continued question can introduce a new facet. Constrain it
    // to the active document when that document actually supports every term.
    // Corpus membership supplies the scope; no site or product names are encoded.
    const continuation=/^(?:et|and|y)\b/.test(normalizeText(retrievalQuestion).replace(/^[¿?\s]+/u,''));
    const activeDocument=this.active&&this.documents.get(this.active.source);
    const localFacet=Boolean(continuation&&activeDocument&&contentTerms.length&&this.passages.some(p=>
      this.documents.get(p.fact.evidence.source)===activeDocument&&supportsIntent(p,analysis.intent)
      &&contentTerms.every(t=>p.terms.includes(t)||p.titleTerms.includes(t))));
    const referentialApplication=Boolean(this.active&&analysis.referential&&requestedActions.length&&explicitTopics.length&&explicitTopics.every(t=>t==='application'));
    const contextSource=dependent||localFacet||referentialApplication ? this.active?.source : undefined;
    // Possessives can introduce a new facet without introducing a new owner:
    // "its hours" keeps the restaurant, while "the workshop's hours" is explicit.
    // These finite forms do not claim arbitrary coreference resolution.
    const possessive=/\b(?:ses|son|sa|leur|leurs|its|their|sus|su)\b/.test(normalizeText(question));
    const inheritOwner=Boolean(this.active && possessive && explicitTopics.length);
    const inheritObject=analysis.referential && !explicitTopics.length && contentTerms.some(t=>actions.has(t));
    // The article itself supplies the owner for an elliptical property request.
    // Extra facets must still occur: an hours delay must not become a creation delay.
    const inheritedTerms=dependent ? this.active?.focus.filter(t=>!this.active!.topics.includes(t)) ?? []
      : inheritOwner || inheritObject ? this.active?.topics ?? [] : [];
    const terms=[...new Set([...contentTerms,...inheritedTerms])];
    if(!clarifying)diagnostics.inheritedTerms=inheritedTerms;
    if (contextSource || inheritedTerms.length) {
      diagnostics.contextSource=this.active?.source; diagnostics.resolution='follow_up';
    }
    if (!terms.length && !contextSource) return result('ambiguous',language.messages.clarify);
    const lists=terms.map(t=>this.postings.get(t)??new Set<IndexedPassage>()).sort((a,b)=>a.size-b.size);
    const candidates=lists.length?[...lists[0]].filter(p=>lists.every(list=>list.has(p))):this.passages;
    const ranked=candidates.flatMap(passage=>{
      if(clarifying && !choices.passages.includes(passage))return [];
      if (contextSource && passage.fact.evidence.source!==contextSource){
        const document=this.documents.get(contextSource);
        if(!document||this.documents.get(passage.fact.evidence.source)!==document)return [];
        // A sibling section may answer a property of the current operation, but
        // a different operation in the same document must not provide its delay.
        const headingActions=analyzeText(passage.fact.subject.split(' — ').at(-1)!,this.adapters,passage.language).concepts.filter(t=>actions.has(t));
        if(!localFacet&&!referentialApplication&&headingActions.length&&this.active?.operation&&!headingActions.includes(this.active.operation))return [];
      }
      if (!supportsIntent(passage,analysis.intent)) return [];
      if(exclusions.some(clause=>!words(passage.fact.evidence.quote).join(' ').includes(clause)))return [];
      const rootAction=analysis.intent==='procedure'&&requestedActions.some(t=>passage.rootTerms.includes(t));
      const available=new Set([...passage.terms,...passage.titleTerms,...(rootAction?passage.documentTerms:[])]);
      const matchedTerms=terms.filter(t=>available.has(t));
      // Preserve every unknown term, including Unicode words and technical names.
      if (matchedTerms.length!==terms.length) return [];
      const bodyMatches=terms.filter(t=>passage.terms.includes(t)).length;
      // Match the object immediately governed by the requested action in the
      // section heading. A search for a business must outrank a search for a
      // dish located inside a business. Product names and answers are not rules.
      const heading=analyzeText(passage.fact.subject.split(' — ').at(-1)!,this.adapters,passage.language).concepts;
      const objectMatches=requestedActions.some(action=>{
        return [heading,passage.rootTerms].some(title=>{
          const at=title.indexOf(action),object=title[at+1];
          return at>=0&&object&&!actions.has(object)&&topicTerms(contentTerms).includes(object);
        });
      });
      return [{passage,fact:passage.fact,score:1+bodyMatches*.1+(rootAction?2:0)+(objectMatches?3:0)+
        (localFacet ? terms.filter(t=>analyzeText(passage.fact.subject.split(' — ').at(-1)!,this.adapters,passage.language).concepts.includes(t)).reduce((score,t)=>score+.3/Math.log(2+(this.postings.get(t)?.size??0)),0) : 0)+
        (analysis.intent==='procedure' ? terms.filter(t=>actions.has(t)&&analyzeText(passage.fact.subject.split(' — ').at(-1)!,this.adapters,passage.language).concepts.includes(t)).length*.3 : 0)+terms.filter(t=>passage.titleTerms.includes(t)).length*.05
        +(analysis.intent==='reason'&&/pourquoi|\bwhy\b|por que/.test(normalizeText(passage.fact.subject.split(' — ').at(-1)!))?.4:0)
        +(analysis.intent==='procedure' && /(?:^|\s)1\.\s*\p{L}.*(?:\s)2\.\s*\p{L}/u.test(passage.fact.evidence.quote) ? .2 : 0),matchedTerms}];
    }).sort((a,b)=>b.score-a.score);
    if (!ranked.length) {
      // An unanswered new topic cannot leave the old article as its referent.
      if (explicitTopics.length || requestedActions.length) this.active=undefined;
      return result('not_found',analysis.intent==='reason'?language.messages.reasonMissing:language.messages.missing);
    }
    let best=ranked.filter(e=>Math.abs(e.score-ranked[0].score)<.01);
    // Context breaks an otherwise equal document match; stronger textual evidence
    // and all source/intent/condition checks above remain decisive.
    if(this.pageUrl){
      diagnostics.pageContext={pageUrl:this.pageUrl,preferredSources:this.preferredSources.size,mode:'preference-only'};
      const preferred=best.filter(e=>this.preferredSources.has(e.fact.evidence.source));
      if(preferred.length)best=preferred;
    }
    const sourceArticle=this.pack.articles.find(a=>a.id===best[0].fact.evidence.source);
    const localHeading=sourceArticle?.headingPath?.at(-1);
    const proceduralSection=analysis.intent==='procedure'&&localHeading&&sourceArticle!.text.length<=12000
      &&analyzeText(localHeading,this.adapters,language).concepts.some(t=>requestedActions.includes(t));
    // Several matching paragraphs in one explicitly scoped procedure are parts
    // of that procedure, rather than alternative user situations.
    if(proceduralSection&&best.every(e=>e.fact.evidence.source===sourceArticle!.id))best=best.slice(0,1);
    const evidence=best.slice(0,3).map(({fact,score,matchedTerms})=>({fact,score,matchedTerms}));
    if (best.length>1) {
      this.active=undefined;
      this.choices={terms,intent:analysis.intent,passages:best.map(e=>e.passage)};
      return result('ambiguous',`${language.messages.ambiguous}\n${evidence.map(e=>`• ${e.fact.evidence.quote}`).join('\n')}`,evidence);
    }
    const selected=best[0];
    // A specific failure condition must not silently become a generic procedure.
    const conditions=selected.passage.terms.filter(t=>['missing','draft'].includes(t));
    const unaskedConditions=conditions.filter(t=>!terms.includes(t));
    const focus=contextSource ? this.active?.focus ?? [] : topicTerms(terms).filter(t=>!['missing','draft'].includes(t));
    const topics=contextSource || inheritOwner || inheritObject ? this.active?.topics ?? focus : focus;
    if (unaskedConditions.length) {
      diagnostics.resolution='conditional'; this.active=undefined;
      this.pending={passage:selected.passage,evidence:evidence[0],topics,focus};
      return result('ambiguous',language.messages.condition(render(selected.passage)),evidence);
    }
    this.active={source:selected.fact.evidence.source,topics,focus,operation:requestedActions[0]??(contextSource?this.active?.operation:undefined)};
    diagnostics.dialogue={anchor:[...topics],focus:[...focus]};
    if(proceduralSection){
      const section=this.passages.filter(p=>p.fact.evidence.source===selected.fact.evidence.source);
      diagnostics.sectionExpansion='source-heading/1';
      return result('answered',section.map(render).join('\n\n'),section.map(p=>({fact:p.fact,score:selected.score,matchedTerms:terms.filter(t=>p.terms.includes(t)||p.titleTerms.includes(t))})));
    }
    return result('answered',render(selected.passage),evidence);
  }
}
export function createConversation(pack:KnowledgePack,options:ConversationOptions={}):SemanticConversation {
  return new SemanticConversation(pack,options);
}
