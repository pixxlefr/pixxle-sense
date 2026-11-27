/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {appendPublisherSignature,publisher} from './publisher.mjs';
import {pixxleArtwork} from './publisher-artwork.mjs';
test('publisher signature preserves the supplied local logo and safe attribution link independently of custom site identity',async()=>{
 const original=await readFile(new URL('./pixxle-logo.svg',import.meta.url),'utf8');
 assert.equal(pixxleArtwork.viewBox,'0 0 1800 580');assert.equal(pixxleArtwork.shapes.filter(s=>s.tag==='path').length,(original.match(/<path /g)||[]).length);for(const s of pixxleArtwork.shapes)if(s.tag==='path')assert.ok(original.includes(s.attributes.d));
 const doc={createElement:tag=>({tag,children:[],attributes:{},append(...nodes){this.children.push(...nodes);},setAttribute(k,v){this.attributes[k]=v;}})};doc.createElementNS=(_ns,tag)=>doc.createElement(tag);
 const footer={ownerDocument:doc,children:[],append(node){this.children.push(node);}};const link=appendPublisherSignature(footer);
 assert.equal(link.href,publisher.url);assert.equal(link.rel,'noopener noreferrer');assert.equal(link.referrerPolicy,'no-referrer');assert.equal(link.target,'_blank');assert.equal(link.children.length,1);assert.equal(footer.children[1].tag,'strong');assert.equal(footer.children[1].textContent,`— © ${new Date().getFullYear()} - Pixxle`);assert.equal(link.children[0].attributes['aria-hidden'],'true');assert.equal(link.children[0].children.length,pixxleArtwork.shapes.length);
});
