/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {extractStaticHtml} from '../indexing/html';
import { compileKnowledgePack } from '../semantic/knowledge-pack';
import { resolveSourceUrl } from '../semantic/media';
import type { SourceArticle } from '../semantic/types';

export type SiteContextOptions = {
  document?: Document; rootSelector?: string; discoverLinks?: boolean;
  linkSelector?: string; maxPages?: number; maxCharacters?: number;
};
/** DOM capture and offline crawling share one content extractor. The selected
 * DOM is cloned and serialized; source scripts and iframe HTML are never run. */
export function extractPageContext(doc: Document, pageUrl: string, options: Pick<SiteContextOptions,'rootSelector'|'maxCharacters'> = {}): SourceArticle[] {
  const base=resolveSourceUrl(pageUrl);if(!base)throw new Error('SENSE requires an HTTP(S) page URL.');
  if(!options.rootSelector)return extractStaticHtml(doc.documentElement.outerHTML,base,{maxCharacters:options.maxCharacters}).articles;
  const original=doc.querySelector(options.rootSelector);if(!original)return [];
  const clone=doc.implementation.createHTMLDocument(doc.title);
  clone.documentElement.lang=doc.documentElement.lang;
  clone.body.append(original.cloneNode(true));
  // Avoid embedding any caller-provided selector into markup or reinterpreting it
  // with the static extractor's intentionally smaller selector grammar.
  const root=clone.body.firstElementChild!;root.setAttribute('data-sense-content','');
  for(const meta of Array.from(doc.head.querySelectorAll('meta[name="robots"],meta[name="senseindexer"]')))clone.head.append(meta.cloneNode(true));
  return extractStaticHtml(clone.documentElement.outerHTML,base,{maxCharacters:options.maxCharacters}).articles;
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
