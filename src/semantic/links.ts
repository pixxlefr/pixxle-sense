/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {SourceArticle,SourceLink} from './types';
import {resolveSourceUrl} from './media';
export function validLink(link:SourceLink,article:SourceArticle):boolean {
  const e=link?.evidence;
  return Boolean(link&&typeof link.title==='string'&&link.title.trim()&&resolveSourceUrl(link.url)===link.url&&e&&e.source===article.id&&Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.quote==='string'&&e.quote.trim()&&article.text.slice(e.start,e.end)===e.quote);
}

export function sourceLinkTitle(url:string,label?:string|null):string {
  if(label?.trim())return label.trim().replace(/\s+/gu,' ').slice(0,300);
  const host=new URL(url).hostname;
  if(['apps.apple.com','apple.co'].includes(host))return 'App Store';
  if(host==='play.google.com')return 'Google Play';
  return host;
}
