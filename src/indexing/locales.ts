/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {createHash} from 'node:crypto';
import {compileKnowledgePack} from '../semantic/knowledge-pack';
import {compileContentCorpus} from './content-corpus';
import {compileSiteStructure} from './site-structure';
import {loadSiteIndex} from '../semantic/site-index';
import type {SiteIndex} from '../semantic/site-index';
import type {SourceArticle} from '../semantic/types';
export const locale=(value:unknown)=>typeof value==='string'&&/^[a-z]{2,3}(?:[-_][a-z0-9]{2,8})*$/i.test(value)?value.toLowerCase().split(/[-_]/)[0]:undefined;
export const textHash=(text:string)=>createHash('sha256').update(text).digest('hex');
/** Explicit, publisher-provided content only. This tool never translates text. */
export function importContent(source:SiteIndex,files:unknown[]):SourceArticle[]{
 const articles=[...source.pack.articles],ids=new Set(articles.map(a=>a.id));
 const origin=new URL(source.startUrl).origin;
 for(const file of files){
  const data=file as any;
  if(data?.format!=='sense-content-import/1'||!Array.isArray(data.articles)||data.articles.length>1000)throw Error('Invalid content import');
  for(const row of data.articles){
   const language=locale(row?.language);
   if(!language||typeof row?.id!=='string'||!row.id||row.id.length>1000||ids.has(row.id)||typeof row.text!=='string'||!row.text.trim()||row.text.length>500000)throw Error('Invalid, empty or duplicate imported article');
   let url;try{url=new URL(row.url);}catch{throw Error('Imported content needs a source URL');}
   if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.origin!==origin)throw Error('Imported source must belong to the indexed site');
   let translation;
   if(row.translationOf!==undefined){
    const original=source.pack.articles.find(a=>a.id===row.translationOf);
    if(!original||row.sourceSha256!==textHash(original.text)||language===locale(original.language))throw Error('Translation source missing, changed or language unchanged');
    if(url.href!==original.url)throw Error('Translation must retain its original source URL');
    translation={translationOf:original.id,sourceSha256:row.sourceSha256};
   }
   // Recompute evidence from the provided text, never copy offsets from another language.
   articles.push({id:row.id,language,url:url.href,text:row.text,provenance:{kind:translation?'provided-translation':'provided-content',...translation}} as SourceArticle);
   ids.add(row.id);
  }
 }
 return articles;
}
export function translationTemplate(source:SiteIndex,target:string){
 const language=locale(target);if(!language)throw Error('Invalid target language');
 return {format:'sense-content-import/1',instructions:'Translate sourceText into text, review, then import. No automatic translation is performed.',articles:source.pack.articles.filter(a=>locale(a.language)!==language).map(a=>({id:`${a.id}::${language}`,language,url:a.url,translationOf:a.id,sourceSha256:textHash(a.text),sourceText:a.text,text:''}))};
}
export function localizedIndexes(source:SiteIndex,articles:SourceArticle[],requested?:string){
 const groups=new Map<string,SourceArticle[]>();
 for(const article of articles){const language=locale(article.language)||locale(source.pack.language)||'fr';const rows=groups.get(language)||[];rows.push({...article,language});groups.set(language,rows);}
 const fallback=requested===undefined?(locale(source.pack.language)||'fr'):locale(requested);
 if(!fallback||!groups.has(fallback))throw Error('Default language has no content');
 const indexes=new Map<string,SiteIndex & {contentCorpus:ReturnType<typeof compileContentCorpus>}>();
 for(const [language,rows] of groups){
  const ids=new Set(rows.map(a=>a.id));
  const pages=source.pages.filter(p=>p.articleIds.some(id=>ids.has(id))).map(p=>({...p,articleIds:p.articleIds.filter(id=>ids.has(id))}));
  const represented=new Set(pages.flatMap(p=>p.articleIds));
  for(const row of rows)if(!represented.has(row.id)){
   const page=pages.find(p=>p.url===row.url);
   if(page)page.articleIds.push(row.id);
   else pages.push({url:row.url!,title:row.text.match(/^# (.+)/m)?.[1],status:'indexed',links:[],articleIds:[row.id]});
  }
  const index={...source,pack:compileKnowledgePack(rows,language),pages,structure:compileSiteStructure(rows),contentCorpus:compileContentCorpus(rows),stats:{pages:new Set(pages.map(p=>p.url)).size,sections:rows.length,characters:rows.reduce((n,a)=>n+a.text.length,0),media:rows.reduce((n,a)=>n+(a.media?.length||0),0),reused:pages.filter(p=>p.reused).length}};
  loadSiteIndex(index);indexes.set(language,index);
 }
 return {defaultLanguage:fallback,indexes};
}
