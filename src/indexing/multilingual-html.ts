/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {extractStaticHtml,decodeEntities} from './html';
import {resolveSourceUrl} from '../semantic/media';
const locale=(value:string)=>value.trim().toLowerCase().match(/^([a-z]{2,3})(?:-[a-z0-9]{2,8})*$/)?.[1];
/** Metadata-only extension; the historical content extractor remains unchanged. */
export function extractMultilingualHtml(html:string,pageUrl:string,options:{contentSelector?:string;maxCharacters?:number}={}){
 const result=extractStaticHtml(html,pageUrl,options);
 const clean=html.replace(/<!--[\s\S]*?(?:-->|$)/g,'').replace(/<(script|style|textarea|noscript|template)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'');
 let declared:string|undefined;const alternates:Array<{url:string;language:string}>=[];
 for(const match of clean.matchAll(/<(html|link|a)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi)){
  const attrs:Record<string,string>=Object.create(null);
  for(const a of match[0].slice(match[1].length+1).matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)){
   const name=a[1].toLowerCase();if(!(name in attrs))attrs[name]=decodeEntities(a[2]??a[3]??a[4]??'');
  }
  const tag=match[1].toLowerCase();if(tag==='html'){declared??=locale(attrs.lang??attrs['xml:lang']??'');continue;}
  const rel=(attrs.rel??'').toLowerCase().split(/\s+/);
  if((tag==='link'&&!rel.includes('alternate'))||rel.includes('nofollow'))continue;
  const language=locale(attrs.hreflang??''),url=resolveSourceUrl(attrs.href??'',pageUrl);
  if(language&&url)alternates.push({url,language});
 }
 const canonical=(url:string)=>{const u=new URL(url);u.hash='';return u.href;};
 const language=declared??alternates.find(a=>canonical(a.url)===canonical(pageUrl))?.language??result.language;
 result.language=language;result.articles=result.articles.map(a=>({...a,language}));
 if(!result.nofollow)result.links=[...new Set([...result.links,...alternates.map(a=>a.url)])];
 return result;
}
