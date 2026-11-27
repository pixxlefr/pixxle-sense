/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {loadSiteIndex} from '../semantic/site-index';
import {resolveSourceUrl} from '../semantic/media';
/** Fetch public static data, not a question/answer API. No credentials or redirects. */
export async function fetchSiteIndex(value:string,base=document.URL){
  const url=resolveSourceUrl(value,base);
  if(!url||new URL(url).origin!==new URL(base).origin)throw new Error('SENSE index must be hosted on the same origin');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
    const response=await fetch(url,{credentials:'omit',redirect:'error',signal:controller.signal});
    if(!response.ok||!response.headers.get('content-type')?.includes('json'))throw new Error('SENSE index unavailable or not JSON');
    const reader=response.body?.getReader();if(!reader)throw new Error('Empty SENSE index');
    let bytes=0,text='';const decoder=new TextDecoder();
    try{while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>10000000)throw new Error('SENSE index exceeds 10 MB');text+=decoder.decode(part.value,{stream:true});}text+=decoder.decode();}
    finally{await reader.cancel();}
    return loadSiteIndex(JSON.parse(text));
  }finally{clearTimeout(timer);}
}
