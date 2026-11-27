/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {pixxleArtwork} from './publisher-artwork.mjs';
export const publisher={name:'Pixxle',url:'https://www.pixxle.io/'};
/** Fixed local brand artwork; no fetched SVG, HTML interpolation or tracking. */
export function appendPublisherSignature(footer){
 const doc=footer.ownerDocument,ns='http://www.w3.org/2000/svg';
 const link=doc.createElement('a');link.className='sense-publisher';link.href=publisher.url;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';link.setAttribute('aria-label','Pixxle — www.pixxle.io');
 const svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox',pixxleArtwork.viewBox);svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 for(const shape of pixxleArtwork.shapes){const element=doc.createElementNS(ns,shape.tag);for(const [key,value] of Object.entries(shape.attributes))element.setAttribute(key,value);svg.append(element);}
 const copyright=doc.createElement('strong');copyright.className='sense-copyright';copyright.textContent=`— © ${new Date().getFullYear()} - Pixxle`;link.append(svg);footer.append(link);footer.append(copyright);return link;
}
