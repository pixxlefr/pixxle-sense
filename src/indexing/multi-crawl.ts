/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {createHash} from 'node:crypto';
import {compileKnowledgePack} from '../semantic/knowledge-pack';
import {resolveSourceUrl} from '../semantic/media';
import type {SourceArticle} from '../semantic/types';
import type {SiteIndex,IndexedPage} from '../semantic/site-index';
import {decodeEntities} from './html';
import {extractMultilingualHtml} from './multilingual-html';
import {parseRobots} from './robots';

export type CrawlOptions={
  maxPages?:number;maxDepth?:number;maxBytesPerPage?:number;maxTotalBytes?:number;maxCharacters?:number;
  includePaths?:string[];excludePaths?:string[];contentSelector?:string;sitemap?:boolean;delayMs?:number;
  previous?:SiteIndex;onPage?:(page:IndexedPage)=>void;
};
const sha=(value:string|Uint8Array)=>createHash('sha256').update(value).digest('hex');
const bounded=(value:number|undefined,fallback:number,min:number,max:number)=>{
  const n=value??fallback;if(!Number.isInteger(n)||n<min||n>max)throw new Error(`Limit must be an integer between ${min} and ${max}`);return n;
};
// Multi-entry evolution of the frozen static crawler. All seeds share robots,
// URL deduplication, depth and global download/page limits.
export async function indexSites(starts:string[],options:CrawlOptions={}):Promise<SiteIndex & {startUrls:string[]}>{
  if(!Array.isArray(starts)||!starts.length||starts.length>30)throw new Error('Provide between 1 and 30 start URLs');
  const seeds=[...new Set(starts.map(start=>{const value=resolveSourceUrl(start);if(!value)throw new Error('An HTTP(S) URL without credentials is required');const u=new URL(value);u.hash='';if(u.search)throw new Error('Start URL must not contain query parameters');return u.href;}))];
  const normalized=resolveSourceUrl(seeds[0]);if(!normalized)throw new Error('An HTTP(S) URL without credentials is required');
  const seed=new URL(normalized);seed.hash='';if(seed.search)throw new Error('Start URL must not contain query parameters');
  const origin=seed.origin;
  if(seeds.some(url=>new URL(url).origin!==origin))throw new Error('Start URLs must share the same origin; index other domains separately');
  const limits={maxPages:bounded(options.maxPages,50,1,500),maxDepth:bounded(options.maxDepth,4,0,20),
    maxBytesPerPage:bounded(options.maxBytesPerPage,2000000,1024,10000000),maxTotalBytes:bounded(options.maxTotalBytes,20000000,1024,100000000),maxCharacters:bounded(options.maxCharacters,80000,100,500000)};
  const include=options.includePaths??['/'],exclude=options.excludePaths??[];
  for(const p of [...include,...exclude])if(!p.startsWith('/'))throw new Error('Path filters must start with /');
  const configuration=sha(JSON.stringify({version:seeds.length===1?'static-html/7-structured':'static-html/7-multi-structured',start:seed.href,...(seeds.length>1?{starts:seeds}:{}),include,exclude,selector:options.contentSelector??null,limits,sitemap:options.sitemap!==false}));
  const previous=options.previous?.configuration===configuration?options.previous:undefined;
  const oldArticles=new Map(previous?.pack.articles.map(a=>[a.id,a])??[]);
  const warnings:string[]=[],pages:IndexedPage[]=[],articles:SourceArticle[]=[];
  const seen=new Set<string>(),queue:Array<{url:string;depth:number}>=[],sitemapSeen=new Set<string>();
  let transferred=0,lastRequest=0;
  const delay=bounded(options.delayMs,100,0,10000);
  const pathMatches=(path:string,prefix:string)=>prefix==='/'||path===prefix||path.startsWith(prefix.endsWith('/')?prefix:prefix+'/');
  const canonical=(value:string,base=seed.href)=>{
    const resolved=resolveSourceUrl(value,base);if(!resolved)return;
    const u=new URL(resolved);u.hash='';
    if(u.origin!==origin||u.search||!include.some(p=>pathMatches(u.pathname,p))||exclude.some(p=>pathMatches(u.pathname,p)))return;
    if(/\.(?:pdf|zip|gz|png|jpe?g|gif|webp|svg|mp4|webm|mp3|css|js|json|xml|ico|woff2?)$/i.test(u.pathname))return;
    if(/\/(?:wp-admin|wp-login\.php|logout|signout|cart|checkout)(?:\/|$)/i.test(u.pathname))return;
    return u.href;
  };
  const enqueue=(value:string,depth:number,base=seed.href)=>{
    const url=canonical(value,base);if(!url||seen.has(url)||depth>limits.maxDepth||seen.size>=limits.maxPages*20)return;
    seen.add(url);queue.push({url,depth});
  };
  // All redirects are inspected before following; no cross-origin request or cookies.
  async function fetchText(url:string,headers:Record<string,string>={},robotsCheck?:(url:string)=>boolean){
    const pause=delay-(Date.now()-lastRequest);if(pause>0)await new Promise(r=>setTimeout(r,pause));
    lastRequest=Date.now();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
    try{
      let target=url;
      for(let hops=0;hops<=5;hops++){
        const r=await fetch(target,{headers:{'User-Agent':'SENSEIndexer/1.0',...headers},redirect:'manual',credentials:'omit',signal:controller.signal});
        if([301,302,303,307,308].includes(r.status)){
          await r.body?.cancel();const next=resolveSourceUrl(r.headers.get('location')??'',target);
          if(!next||new URL(next).origin!==origin||hops===5)throw new Error('Redirect outside origin or redirect limit');
          if(robotsCheck&&(!canonical(next)||!robotsCheck(next)))throw new Error('Redirect outside crawl scope or blocked by robots.txt');
          target=next;continue;
        }
        if(r.status===304){await r.body?.cancel();return {response:r,text:'',url:target,hash:''};}
        const length=Number(r.headers.get('content-length')??0);
        if(length>limits.maxBytesPerPage){await r.body?.cancel();throw new Error('Response exceeds page byte limit');}
        const reader=r.body?.getReader();if(!reader)throw new Error('Empty response body');
        const chunks:Uint8Array[]=[];let size=0;
        try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.length;transferred+=part.value.length;
          if(size>limits.maxBytesPerPage||transferred>limits.maxTotalBytes)throw new Error('Download byte limit exceeded');chunks.push(part.value);}}
        finally{await reader.cancel();}
        const data=Buffer.concat(chunks);const charset=r.headers.get('content-type')?.match(/charset\s*=\s*["']?([^\s;"']+)/i)?.[1]??'utf-8';
        return {response:r,text:new TextDecoder(charset).decode(data),url:target,hash:sha(data)};
      }
      throw new Error('Redirect limit');
    }finally{clearTimeout(timer);}
  }
  for(const url of seeds)if(!canonical(url))throw new Error('Start URL is excluded by path filters: '+url);
  const robotsResult=await fetchText(origin+'/robots.txt');
  if(robotsResult.response.status>=500||[401,403,429].includes(robotsResult.response.status))throw new Error(`robots.txt unavailable (${robotsResult.response.status}); indexing stopped`);
  if(!robotsResult.response.ok&&robotsResult.response.status!==404&&robotsResult.response.status!==410)throw new Error(`Unexpected robots.txt status ${robotsResult.response.status}`);
  const robots=parseRobots(robotsResult.response.ok?robotsResult.text:'');
  for(const url of seeds)enqueue(url,0);
  // Nested sitemap indexes are bounded independently. A sitemap only supplies
  // URLs; every actual page is fetched, filtered and checked against robots.txt.
  async function sitemap(url:string,depth=0){
    const resolved=resolveSourceUrl(url,origin+'/');if(!resolved||new URL(resolved).origin!==origin||sitemapSeen.has(resolved)||sitemapSeen.size>=10||depth>3)return;
    sitemapSeen.add(resolved);if(!robots.allows(resolved))return;
    try{
      const r=await fetchText(resolved,{},u=>robots.allows(u));if(!r.response.ok)return;
      const nested=/<(?:\w+:)?sitemapindex\b/i.test(r.text);
      const locations=[...r.text.matchAll(/<(?:\w+:)?loc\b[^>]*>([\s\S]*?)<\/(?:\w+:)?loc\s*>/gi)].slice(0,limits.maxPages*20);
      for(const m of locations){const loc=decodeEntities(m[1].trim().replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/,'$1'));if(nested)await sitemap(loc,depth+1);else enqueue(loc,1);}
    }catch(error){warnings.push(`Sitemap ${resolved}: ${error instanceof Error?error.message:'unavailable'}`);}
  }
  if(options.sitemap!==false){for(const url of robots.sitemaps.length?robots.sitemaps:[origin+'/sitemap.xml'])await sitemap(url);}
  const visitedFinal=new Set<string>();
  for(let i=0;i<queue.length&&pages.length<limits.maxPages;i++){
    if(transferred>=limits.maxTotalBytes){warnings.push('Total download budget reached');break;}
    const {url,depth}=queue[i];let page:IndexedPage={url,status:'error',links:[],articleIds:[]};
    if(!robots.allows(url))page.status='blocked';
    else try{
      const old=previous?.pages.find(p=>p.url===url&&['indexed','empty','noindex'].includes(p.status));
      const headers:Record<string,string>={};if(old?.etag)headers['If-None-Match']=old.etag;else if(old?.lastModified)headers['If-Modified-Since']=old.lastModified;
      const r=await fetchText(url,headers,u=>robots.allows(u));
      if(r.response.status===304){
        if(!old||old.articleIds.some(id=>!oldArticles.has(id)))throw new Error('304 without valid cached content');
        const noindex=/\b(?:noindex|none)\b/i.test(r.response.headers.get('x-robots-tag')??'');
        page={...old,reused:true,...(noindex?{status:'noindex' as const,articleIds:[]}:{}),
          ...(/\b(?:nofollow|none)\b/i.test(r.response.headers.get('x-robots-tag')??'')?{links:[]}: {})};
        articles.push(...page.articleIds.map(id=>oldArticles.get(id)!));visitedFinal.add(r.url);
      }else{
        if(!r.response.ok)throw new Error(`HTTP ${r.response.status}`);
        if(!/\btext\/html\b|application\/xhtml\+xml/i.test(r.response.headers.get('content-type')??''))throw new Error('Unsupported content type; HTML required');
        if(visitedFinal.has(r.url)){page.status='duplicate';}
        else{
          const extracted=extractMultilingualHtml(r.text,r.url,options);
          const noindex=extracted.noindex||/\b(?:noindex|none)\b/i.test(r.response.headers.get('x-robots-tag')??'');
          const content=noindex?[]:extracted.articles;articles.push(...content);
          page={url,status:noindex?'noindex':content.length?'indexed':'empty',title:extracted.title,sha256:r.hash,
            etag:r.response.headers.get('etag')??undefined,lastModified:r.response.headers.get('last-modified')??undefined,
            links:/\b(?:nofollow|none)\b/i.test(r.response.headers.get('x-robots-tag')??'')?[]:extracted.links,articleIds:content.map(a=>a.id),truncated:extracted.truncated};
          visitedFinal.add(r.url);
        }
      }
      for(const link of page.links)enqueue(link,depth+1,r.url);
    }catch(error){page.error=error instanceof Error?error.message:'Page unavailable';}
    pages.push(page);options.onPage?.(page);
  }
  const failures=pages.filter(p=>p.status==='error');
  if(failures.length)warnings.push(`${failures.length} page(s) unavailable; inspect crawl-report.json or capture.json for URLs and errors`);
  if(queue.length>pages.length)warnings.push('Discovery/page/depth bounds may leave pages unindexed');
  if(pages.some(p=>p.truncated))warnings.push('Some pages exceeded the text limit; see page.truncated');
  const unique=[...new Map(articles.map(a=>[a.id,a])).values()];
  const language=unique.find(a=>a.language)?.language??'fr';
  const pack=compileKnowledgePack(unique,language);
  return {startUrls:seeds,format:'sense-site-index/1',createdAt:new Date().toISOString(),startUrl:seed.href,configuration,pack,pages,limits,warnings,
    stats:{pages:pages.filter(p=>p.status==='indexed').length,sections:unique.length,characters:unique.reduce((sum,a)=>sum+a.text.length,0),media:unique.reduce((sum,a)=>sum+(a.media?.length??0),0),reused:pages.filter(p=>p.reused).length}};
}
