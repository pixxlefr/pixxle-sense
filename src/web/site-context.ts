/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {sourceLinkTitle} from '../semantic/links';
import { compileKnowledgePack } from '../semantic/knowledge-pack';
import { resolveSourceUrl, videoPlayerUrl } from '../semantic/media';
import type { SourceArticle, SourceLink, SourceMedia } from '../semantic/types';

export type SiteContextOptions = {
  document?: Document; rootSelector?: string; discoverLinks?: boolean;
  linkSelector?: string; maxPages?: number; maxCharacters?: number;
};
const excluded = 'script,style,noscript,template,nav,header,footer,aside,form,input,textarea,select,button,[contenteditable], [hidden],[aria-hidden="true"],[data-sense-ignore]';

/** Pure DOM adapter: text/URLs only; never execute imported scripts or HTML. */
export function extractPageContext(doc: Document, pageUrl: string, options: Pick<SiteContextOptions,'rootSelector'|'maxCharacters'> = {}): SourceArticle[] {
  const base = resolveSourceUrl(pageUrl);
  if (!base) throw new Error('SENSE requires an HTTP(S) page URL.');
  const original = options.rootSelector ? doc.querySelector(options.rootSelector) : doc.querySelector('[data-sense-content],main,[role="main"],article') ?? doc.body;
  if (!original) return [];
  const root = original.cloneNode(true) as Element;
  if (root.matches(excluded)) return [];
  root.querySelectorAll(excluded).forEach(node=>node.remove());
  const title = root.querySelector('h1')?.textContent?.trim() || doc.title || new URL(base).hostname;
  const limit = Math.max(0, Math.min(options.maxCharacters ?? 80000, 500000));
  const language = doc.documentElement.lang || undefined;
  const groups = new Map<Element,{title:string;blocks:Array<{text:string;links:Array<Omit<SourceLink,'evidence'>>;media:Array<Omit<SourceMedia,'evidence'>>}>}>();
  let heading = title, used = 0;
  let previous: {group:Element;block:{text:string;links:Array<Omit<SourceLink,'evidence'>>;media:Array<Omit<SourceMedia,'evidence'>>}} | undefined;
  for (const element of Array.from(root.querySelectorAll('h1,h2,h3,h4,p,li,pre,figcaption,img,video,iframe,a[href]'))) {
    if (used >= limit) break;
    const group = element.closest('section,article,[data-sense-section]') ?? root;
    if (/^H[1-4]$/.test(element.tagName)) {heading=element.textContent?.trim()||title;previous=undefined;continue;}
    if(element.tagName==='A'){
      const url=resolveSourceUrl(element.getAttribute('href')??'',base);
      const label=element.textContent?.trim()||element.getAttribute('aria-label')||element.getAttribute('title')||element.querySelector('img')?.getAttribute('alt');
      if(url&&previous?.group===group&&previous.block.links.length<50)previous.block.links.push({url,title:sourceLinkTitle(url,label)});
      continue;
    }
    if (element.matches('img,video,iframe')) {
      // Read only the URL; never execute or copy the source iframe or its attributes.
      const raw = element.getAttribute('src') || element.getAttribute('data-src') || element.querySelector('source')?.getAttribute('src');
      let url = raw && resolveSourceUrl(raw,base);
      if (!url) continue;
      const external=element.tagName==='IFRAME';
      if(external){url=videoPlayerUrl(url);if(!url)continue;}
      if (!previous || previous.group !== group) {
        // A video-only section can use its actual heading as documentary evidence.
        if(!external||!heading||heading.length>limit-used)continue;
        if(!groups.has(group))groups.set(group,{title:heading,blocks:[]});
        const block={text:heading,links:[] as Array<Omit<SourceLink,'evidence'>>,media:[] as Array<Omit<SourceMedia,'evidence'>>};
        groups.get(group)!.blocks.push(block);previous={group,block};used+=heading.length;
      }
      const alt = element.getAttribute('alt') ?? undefined;
      const href=element.closest('a')?.getAttribute('href');
      const targetUrl=href?resolveSourceUrl(href,base):undefined;
      previous.block.media.push({...(targetUrl?{targetUrl}:{}),kind:element.tagName==='IMG'?'image':'video',url,title:alt||element.getAttribute('title')||(targetUrl?sourceLinkTitle(targetUrl):heading),...(alt?{alt}:{}),...(external?{playback:'external' as const}:{})});
      continue;
    }
    // Parent list items/paragraphs already include their inline descendants.
    if (element.parentElement?.closest('p,li,pre,figcaption')) continue;
    const text = (element.textContent ?? '').replace(/\s+/gu,' ').trim();
    if (!text || text.length > limit-used) {previous=undefined;continue;}
    used += text.length;
    if (!groups.has(group)) groups.set(group,{title:heading,blocks:[]});
    const block = {text,links:[] as Array<Omit<SourceLink,'evidence'>>,media:[] as Array<Omit<SourceMedia,'evidence'>>};
    groups.get(group)!.blocks.push(block);
    // A caption is searchable, but doesn't steal subsequent media from a procedure.
    if (element.tagName!=='FIGCAPTION') previous={group,block};
  }
  return [...groups.entries()].map(([element,group],index)=>{
    const url = new URL(base);if (element.id) url.hash=element.id;
    const id = `${base.split('#')[0]}#sense-${index+1}`;
    let text = `# ${group.title}\n\n`;
    const media: SourceMedia[] = [];const links:SourceLink[]=[];
    for (const block of group.blocks) {
      const start=text.length;text+=block.text+'\n\n';
      for(const item of block.links)links.push({...item,evidence:{source:id,start,end:start+block.text.length,quote:block.text}});
      for (const item of block.media) media.push({...item,evidence:{source:id,start,end:start+block.text.length,quote:block.text}});
    }
    return {id,text,url:url.href,language,media,links};
  });
}

/** Fetch only a bounded, explicitly designated set of same-origin support pages.
 * Current-page capture requires no network. Linked pages omit browser credentials. */
export async function collectSiteContext(options: SiteContextOptions = {}) {
  const doc = options.document ?? document;
  const pageUrl = doc.URL;
  const articles = extractPageContext(doc,pageUrl,options);
  const pages = [{url:pageUrl,status:'loaded' as string}];
  if (options.discoverLinks) {
    const max = Math.max(1,Math.min(options.maxPages ?? 5,20));
    const origin = new URL(pageUrl).origin;
    const seen = new Set([pageUrl.split('#')[0]]);
    for (const link of Array.from(doc.querySelectorAll(options.linkSelector ?? 'a[data-sense-source],link[rel="sense-source"]'))) {
      if (seen.size >= max) break;
      const resolved = resolveSourceUrl(link.getAttribute('href') ?? '',pageUrl);
      if (!resolved) continue;
      const url = new URL(resolved);url.hash='';
      if (url.origin !== origin || seen.has(url.href)) continue;
      seen.add(url.href);
      const controller = new AbortController(),timeout=setTimeout(()=>controller.abort(),5000);
      try {
        const response = await fetch(url.href,{credentials:'omit',redirect:'error',signal:controller.signal});
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) throw new Error('Page HTML indisponible');
        // Enforce the cap while streaming, even without Content-Length.
        const reader=response.body?.getReader();if(!reader)throw new Error('Page vide');
        const decoder=new TextDecoder();let html='',bytes=0;
        try {while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>512000)throw new Error('Page trop volumineuse');html+=decoder.decode(part.value,{stream:true});}html+=decoder.decode();}
        finally{await reader.cancel();}
        const imported = new DOMParser().parseFromString(html,'text/html');
        articles.push(...extractPageContext(imported,url.href,options));
        pages.push({url:url.href,status:'loaded'});
      } catch { pages.push({url:url.href,status:'unavailable'}); }
      finally {clearTimeout(timeout);}
    }
  }
  const pack=compileKnowledgePack(articles,doc.documentElement.lang?.split('-')[0]||'fr');
  return {pack,pages};
}
