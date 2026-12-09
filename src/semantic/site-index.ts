/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {compileSiteStructure} from '../indexing/site-structure';
import type {SiteStructure} from '../indexing/site-structure';
import {loadKnowledgePack} from './knowledge-pack';
import type {KnowledgePack} from './types';
import {resolveSourceUrl} from './media';
export type IndexedPage={url:string;status:'indexed'|'empty'|'noindex'|'blocked'|'error'|'duplicate';title?:string;sha256?:string;etag?:string;lastModified?:string;links:string[];articleIds:string[];reused?:boolean;truncated?:boolean;error?:string};
export type SiteIndex={
  structure?:SiteStructure;format:'sense-site-index/1';createdAt:string;startUrl:string;configuration:string;
  pack:KnowledgePack;pages:IndexedPage[];
  stats:{pages:number;sections:number;characters:number;media:number;reused:number};
  limits:{maxPages:number;maxDepth:number;maxBytesPerPage:number;maxTotalBytes:number;maxCharacters:number};
  warnings:string[];
};
/** Portable static artifact shared by the CLI, chat and embedded SDK. */
export function loadSiteIndex(value:unknown):SiteIndex{
  if(!value||typeof value!=='object')throw new Error('Invalid SENSE site index');
  const index=value as SiteIndex;
  if(index.format!=='sense-site-index/1'||!Array.isArray(index.pages)||typeof index.createdAt!=='string'
    ||!Number.isFinite(Date.parse(index.createdAt))||typeof index.configuration!=='string'
    ||typeof index.startUrl!=='string'||!resolveSourceUrl(index.startUrl)||!index.stats||!index.limits||!Array.isArray(index.warnings))throw new Error('Unsupported SENSE site index');
  const pack=loadKnowledgePack(index.pack);
  const origin=new URL(index.startUrl).origin;
  for(const article of pack.articles)if(!article.url||!resolveSourceUrl(article.url)||new URL(article.url).origin!==origin)throw new Error('Invalid indexed source URL');
  const ids=new Set(pack.articles.map(a=>a.id));
  for(const page of index.pages){
    if(!page||typeof page.url!=='string'||!resolveSourceUrl(page.url)||new URL(page.url).origin!==origin
      ||!['indexed','empty','noindex','blocked','error','duplicate'].includes(page.status)
      ||!Array.isArray(page.links)||!page.links.every(l=>typeof l==='string')
      ||!Array.isArray(page.articleIds)||!page.articleIds.every(id=>ids.has(id)))throw new Error('Invalid indexed page');
  }
  // Rebuild optional structure from validated source articles, including legacy indexes.
  return {...index,pack,structure:compileSiteStructure(pack.articles)};
}
