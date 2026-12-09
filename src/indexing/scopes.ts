/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {SiteIndex} from '../semantic/site-index';
import type {SourceArticle} from '../semantic/types';
import {compileKnowledgePack} from '../semantic/knowledge-pack';
import {localizedIndexes} from './locales';

/** Explicit publisher scopes, independent of CMS, product names or language. */
export function parseScopes(values:string[]){
  const groups=new Map<string,string[]>();
  for(const value of values){
    const split=value.indexOf('='),name=value.slice(0,split),path=value.slice(split+1);
    if(split<1||!/^[a-z0-9][a-z0-9-]{0,63}$/.test(name)||!path.startsWith('/')||path.startsWith('//')||/[?#\\%]/.test(path)||new URL(path,'https://scope.invalid').pathname!==path)throw Error('Scope must be name=/path with a safe lowercase name and a literal site path');
    const paths=groups.get(name)??[];if(!paths.includes(path))paths.push(path);groups.set(name,paths);
  }
  if(groups.size>30)throw Error('At most 30 scopes are supported');
  return groups;
}
export function scopedIndexes(source:SiteIndex,articles:SourceArticle[],groups:Map<string,string[]>,requested?:string){
  return [...groups].map(([name,paths])=>{
    const rows=articles.filter(a=>a.url&&paths.some(path=>{const p=new URL(a.url!).pathname;return path==='/'||p===path||p.startsWith(path.endsWith('/')?path:path+'/');}));
    if(!rows.length)throw Error(`Scope ${name} has no indexed content; existing output was kept`);
    const ids=new Set(rows.map(a=>a.id));
    const pages=source.pages.filter(p=>p.articleIds.some(id=>ids.has(id))).map(p=>({...p,articleIds:p.articleIds.filter(id=>ids.has(id))}));
    const scoped={...source,pack:compileKnowledgePack(rows,rows[0].language??source.pack.language),pages};
    return {name,paths,localized:localizedIndexes(scoped,rows,requested)};
  });
}
