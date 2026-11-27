/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {sourceLinkTitle} from '../semantic/links';
import { resolveSourceUrl, videoPlayerUrl } from '../semantic/media';
import type { SourceArticle, SourceLink, SourceMedia } from '../semantic/types';

type Node = {tag:string;attrs:Record<string,string>;children:Array<Node|string>};
const voids=new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const excluded=new Set('script style noscript template nav header footer aside form input textarea select button svg canvas'.split(' '));
const entities:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',eacute:'é',egrave:'è',ecirc:'ê',agrave:'à',acirc:'â',ocirc:'ô',ugrave:'ù',ucirc:'û',icirc:'î',iuml:'ï',ccedil:'ç',laquo:'«',raquo:'»',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',ndash:'–',mdash:'—',hellip:'…',euro:'€',copy:'©'};
export function decodeEntities(text:string):string{
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]+);/gi,(raw,key:string)=>{
    if(key[0]!=='#')return entities[key]??raw;
    const n=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
    return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):'�';
  });
}
/** Bounded static-HTML tokenizer, not a browser/HTML5 repair engine. No scripts,
 * DOM execution, stylesheets, entities from DTDs or external resources are loaded. */
function parse(html:string):Node{
  const root:Node={tag:'document',attrs:{},children:[]},stack=[root];let count=0;
  const clean=html.replace(/<!--[\s\S]*?(?:-->|$)/g,'').replace(/<(script|style|textarea|noscript)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'');
  for(const m of clean.matchAll(/<(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+|</g)){
    const token=m[0];if(++count>150000)throw new Error('HTML node limit exceeded');
    if(!token.startsWith('<')){stack.at(-1)!.children.push(decodeEntities(token));continue;}
    const end=token.match(/^<\/([\w:-]+)/);if(end){const tag=end[1].toLowerCase();const i=stack.map(n=>n.tag).lastIndexOf(tag);if(i>0)stack.length=i;continue;}
    const start=token.match(/^<([\w:-]+)/);if(!start)continue;
    const tag=start[1].toLowerCase();
    if((tag==='p'&&stack.at(-1)!.tag==='p')||(tag==='li'&&stack.at(-1)!.tag==='li'))stack.pop();
    const attrs:Record<string,string>=Object.create(null);
    for(const a of token.slice(start[0].length).matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)){
      const name=a[1].toLowerCase();if(!(name in attrs))attrs[name]=decodeEntities(a[2]??a[3]??a[4]??'');
    }
    const node:Node={tag,attrs,children:[]};stack.at(-1)!.children.push(node);
    if(!voids.has(tag)&&!token.endsWith('/>')){if(stack.length>=256)throw new Error('HTML nesting limit exceeded');stack.push(node);}
  }
  return root;
}
const descendants=(node:Node):Node[]=>node.children.flatMap(c=>typeof c==='string'?[]:[c,...descendants(c)]);
const hidden=(n:Node)=>excluded.has(n.tag)||'hidden' in n.attrs||n.attrs['aria-hidden']==='true'||'data-sense-ignore' in n.attrs||'contenteditable' in n.attrs;
const blockTags=new Set('p div section article li pre h1 h2 h3 h4 h5 h6 tr td th dt dd'.split(' '));
const text=(n:Node):string=>n.children.map(c=>typeof c==='string'?c:hidden(c)?'':c.tag==='br'?' ':blockTags.has(c.tag)?' '+text(c)+' ':text(c)).join('');
const plain=(n:Node)=>text(n).replace(/\s+/gu,' ').trim();
function selector(node:Node,value:string):boolean{
  if(value.startsWith('#'))return node.attrs.id===value.slice(1);
  if(value.startsWith('.'))return (node.attrs.class??'').split(/\s+/).includes(value.slice(1));
  if(/^\[[\w-]+\]$/.test(value))return value.slice(1,-1) in node.attrs;
  if(/^[\w-]+$/.test(value))return node.tag===value.toLowerCase();
  throw new Error('Content selector must be a tag, #id, .class or [attribute]');
}
export type ExtractedPage={title:string;language:string;articles:SourceArticle[];links:string[];noindex:boolean;nofollow:boolean;truncated:boolean};
export function extractStaticHtml(html:string,pageUrl:string,options:{contentSelector?:string;maxCharacters?:number}={}):ExtractedPage{
  const url=resolveSourceUrl(pageUrl);if(!url)throw new Error('Invalid source URL');
  const tree=parse(html),all=descendants(tree);
  const visible:Node[]=[];
  const visitVisible=(n:Node)=>{if(hidden(n))return;visible.push(n);for(const c of n.children)if(typeof c!=='string')visitVisible(c);};visitVisible(tree);
  const robots=all.filter(n=>n.tag==='meta'&&['robots','senseindexer'].includes(n.attrs.name?.toLowerCase())).map(n=>n.attrs.content??'').join(',').toLowerCase();
  const noindex=/\b(?:noindex|none)\b/.test(robots),nofollow=/\b(?:nofollow|none)\b/.test(robots);
  const title=plain(visible.find(n=>n.tag==='h1')??all.find(n=>n.tag==='title')??tree).slice(0,500)||new URL(url).hostname;
  const language=all.find(n=>n.tag==='html')?.attrs.lang?.split('-')[0]||'fr';
  const links=nofollow?[]:[...new Set(visible.filter(n=>n.tag==='a'&&!/\bnofollow\b/i.test(n.attrs.rel??'')).flatMap(n=>{
    const link=resolveSourceUrl(n.attrs.href??'',url);return link?[link]:[];
  }))];
  const root=options.contentSelector?visible.find(n=>selector(n,options.contentSelector!)):
    visible.find(n=>'data-sense-content' in n.attrs)??visible.find(n=>n.tag==='main'||n.attrs.role==='main')??visible.find(n=>n.tag==='article')??visible.find(n=>n.tag==='body')??tree;
  const result:ExtractedPage={title,language,articles:[],links,noindex,nofollow,truncated:false};
  if(noindex||!root)return result;
  type Group={title:string;blocks:string[];media:Array<Omit<SourceMedia,'evidence'>>;links:Array<Omit<SourceLink,'evidence'>>;anchor?:string};
  const groups:Group[]=[{title,blocks:[],media:[],links:[]}];let group=groups[0],used=0;
  const limit=options.maxCharacters??80000;
  const add=(value:string)=>{if(!value)return;if(used+value.length>limit){result.truncated=true;return;}used+=value.length;group.blocks.push(value);};
  function walk(n:Node,inBlock=false,listIndex?:number,targetUrl?:string){
    if(hidden(n))return;
    if(n.tag==='a'){
      targetUrl=resolveSourceUrl(n.attrs.href??'',url);
      const label=plain(n)||n.attrs['aria-label']||n.attrs.title||descendants(n).find(c=>c.tag==='img')?.attrs.alt;
      if(targetUrl&&group.links.length<50)group.links.push({url:targetUrl,title:sourceLinkTitle(targetUrl,label)});
    }
    if(/^h[1-6]$/.test(n.tag)){
      const heading=plain(n);if(heading){group={title:heading,blocks:[],media:[],links:[],anchor:n.attrs.id};groups.push(group);}return;
    }
    if(['p','li','pre','figcaption','dt','dd','tr'].includes(n.tag)&&!inBlock){
      let value=plain(n);
      if(n.tag==='li')value=`${listIndex===undefined?'•':listIndex+'.'} ${value}`;
      if(n.tag==='tr')value=n.children.filter((c):c is Node=>typeof c!=='string'&&['td','th'].includes(c.tag)).map(plain).join(' | ');
      add(value);inBlock=true;
    }
    if(['img','video','iframe'].includes(n.tag)){
      let raw=n.attrs.src||n.attrs['data-src']||(n.tag==='video'?descendants(n).find(c=>c.tag==='source')?.attrs.src:undefined);
      let mediaUrl=raw&&resolveSourceUrl(raw,url);let external=false;
      if(n.tag==='iframe'){
        if(!mediaUrl)return;const player=videoPlayerUrl(mediaUrl);if(!player)return;
        const u=new URL(player),id=u.pathname.split('/').pop();
        mediaUrl=u.hostname==='www.youtube-nocookie.com'?`https://www.youtube.com/watch?v=${id}`:player;external=true;
      }
      if(mediaUrl&&n.attrs.width!=='1'&&n.attrs.height!=='1'){
        const alt=n.attrs.alt||undefined;
        group.media.push({kind:n.tag==='img'?'image':'video',url:mediaUrl,title:alt||n.attrs.title||(targetUrl?sourceLinkTitle(targetUrl):group.title),...(targetUrl?{targetUrl}:{}),...(alt?{alt}:{}),...(external?{playback:'external' as const}:{})});
      }
      return;
    }
    let ordinal=Number(n.attrs.start)||1;
    for(const child of n.children)if(typeof child!=='string')walk(child,inBlock,n.tag==='ol'&&child.tag==='li'?ordinal++:undefined,targetUrl);
  }
  walk(root);
  result.articles=groups.filter(g=>g.blocks.length||g.media.length).map((g,i)=>{
    // A media-only section retains its actual heading as documentary text.
    const quote=g.blocks.join(' ')||g.title,id=`${url}#sense-${i+1}`;
    const heading=g.title===title?title:`${title} — ${g.title}`;
    const prefix=`# ${heading}\n\n`,articleUrl=new URL(url);if(g.anchor)articleUrl.hash=g.anchor;
    return {id,url:articleUrl.href,language,text:prefix+quote+'\n',links:[...new Map(g.links.map(l=>[l.url,l])).values()].map(l=>({...l,evidence:{source:id,start:prefix.length,end:prefix.length+quote.length,quote}})),media:g.media.map(m=>({...m,evidence:{source:id,start:prefix.length,end:prefix.length+quote.length,quote}}))};
  });
  return result;
}
