/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {SourceArticle} from '../semantic/types';
import {resolveSourceUrl} from '../semantic/media';
export type SiteStructure={format:'sense-site-structure/1';pages:Array<{url:string;articleIds:string[];related:string[]}>;branches:Array<{url:string;pages:string[]}>};
const canonical=(value:string)=>{const resolved=resolveSourceUrl(value);if(!resolved)return;const u=new URL(resolved);u.hash='';u.pathname=u.pathname.replace(/\/$/,'')||'/';return u.href;};
/** Content links only: navigation links from the crawl never establish relevance. */
export function compileSiteStructure(articles:SourceArticle[]):SiteStructure{
 const pages=new Map<string,{url:string;articleIds:string[];related:string[]}>();
 for(const a of articles){const url=a.url&&canonical(a.url);if(!url)continue;const page=pages.get(url)??{url,articleIds:[],related:[]};page.articleIds.push(a.id);pages.set(url,page);}
 const links=new Map<string,Set<string>>();
 for(const a of articles){const url=a.url&&canonical(a.url);if(!url)continue;const targets=links.get(url)??new Set<string>();for(const link of a.links??[]){const to=canonical(link.url);if(to&&to!==url&&pages.has(to))targets.add(to);}links.set(url,targets);}
 const frequency=new Map<string,number>();for(const targets of links.values())for(const to of targets)frequency.set(to,(frequency.get(to)??0)+1);
 for(const [url,targets] of links)pages.get(url)!.related=[...targets].filter(to=>new URL(to).origin===new URL(url).origin&&(frequency.get(to)??0)<=Math.max(3,Math.floor(pages.size*.3))).sort();
 const branches=new Map<string,Set<string>>();
 for(const url of pages.keys()){const u=new URL(url),parts=u.pathname.split('/').filter(Boolean);for(let n=1;n<parts.length;n++){const branch=u.origin+'/'+parts.slice(0,n).join('/');const rows=branches.get(branch)??new Set<string>();rows.add(url);branches.set(branch,rows);}}
 return {format:'sense-site-structure/1',pages:[...pages.values()].sort((a,b)=>a.url.localeCompare(b.url)),branches:[...branches].map(([url,rows])=>({url,pages:[...rows].sort()})).sort((a,b)=>a.url.localeCompare(b.url))};
}
/** Local preference, never a corpus restriction or evidence that a fact is true. */
export function contextualSources(structure:SiteStructure,pageUrl:string):Set<string>{
 const current=canonical(pageUrl);if(!current)return new Set();
 const root=new URL(current);if(root.pathname==='/')return new Set();
 const path=root.origin+root.pathname;
 const branch=structure.branches.filter(b=>path===b.url||path.startsWith(b.url+'/')).sort((a,b)=>b.url.length-a.url.length)[0];
 const exact=structure.pages.find(p=>p.url===current);
 // An indexed hub's own links are more specific than its generic parent folder.
 const seeds=new Set(exact?[current,...exact.related]:branch?.pages??[]);
 if(exact&&structure.branches.some(b=>b.url===current))for(const url of structure.branches.find(b=>b.url===current)!.pages)seeds.add(url);
 const ids=new Set<string>();for(const page of structure.pages)if(seeds.has(page.url))for(const id of page.articleIds)ids.add(id);
 return ids;
}
