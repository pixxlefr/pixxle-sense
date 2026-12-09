/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {loadSiteIndex} from '../../src/semantic/site-index';
export const normalizeLocale=value=>typeof value==='string'&&/^[a-z]{2,3}(?:[-_][a-z0-9]{2,8})*$/i.test(value)?value.toLowerCase().split(/[-_]/)[0]:undefined;
export function chooseLocale(manifest,requested,automatic){
 if(manifest?.format!=='sense-language-index/1'||!manifest.indexes||typeof manifest.indexes!=='object'||Array.isArray(manifest.indexes))throw Error('Invalid language index');
 const languages=Object.keys(manifest.indexes);
 if(!languages.length||languages.length>30||languages.some(l=>normalizeLocale(l)!==l||typeof manifest.indexes[l]!=='string')||!languages.includes(manifest.defaultLanguage))throw Error('Invalid language mapping');
 const explicit=requested&&requested!=='auto'?normalizeLocale(requested):undefined;
 if(requested&&requested!=='auto'&&!explicit)throw Error('Invalid language');
 if(explicit&&!languages.includes(explicit))throw Error('Requested language is unavailable');
 const language=explicit||(languages.includes(normalizeLocale(automatic))?normalizeLocale(automatic):manifest.defaultLanguage);
 return {language,languages,path:manifest.indexes[language]};
}
async function jsonResource(value,base){
 const url=new URL(value,base);
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.origin!==new URL(base).origin)throw Error('Pixxle Sense index must be same-origin');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await fetch(url.href,{credentials:'omit',redirect:'error',signal:controller.signal});
  if(!response.ok)throw Object.assign(Error(`Index unavailable (HTTP ${response.status}): ${url.pathname}`),{code:'index_unavailable',status:response.status,indexPath:url.pathname});
  if(!response.headers.get('content-type')?.includes('json'))throw Object.assign(Error(`JSON index expected: ${url.pathname}`),{code:'index_unavailable',indexPath:url.pathname});
  const reader=response.body?.getReader();if(!reader)throw Error('Empty index');
  let bytes=0,text='';const decoder=new TextDecoder();
  try{while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>10000000)throw Error('Index exceeds 10 MB');text+=decoder.decode(part.value,{stream:true});}text+=decoder.decode();}finally{await reader.cancel();}
  return {value:JSON.parse(text),url:url.href};
 }finally{clearTimeout(timer);}
}
export async function fetchLocalizedIndex(value,base,requested,automatic){
 const first=await jsonResource(value,base);let data=first.value,selection;
 if(data?.format==='sense-language-index/1'){
  selection=chooseLocale(data,requested,automatic);
  data=(await jsonResource(selection.path,first.url)).value;
 }
 const index=loadSiteIndex(data),language=normalizeLocale(index.pack.language);
 if(selection&&language!==selection.language)throw Error('Index language does not match manifest');
 if(selection&&index.pack.articles.some(a=>normalizeLocale(a.language)!==language))throw Error('Mixed language partition');
 if(!selection&&requested&&requested!=='auto'&&normalizeLocale(requested)!==language)throw Error('Requested language does not match index');
 return {...index,languageSelection:{language,languages:selection?.languages||[language]}};
}
