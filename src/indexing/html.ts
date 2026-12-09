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
const excluded=new Set('script style noscript template nav footer form input textarea select button svg canvas'.split(' '));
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
const hidden=(n:Node)=>excluded.has(n.tag)||/^(?:navigation|banner|contentinfo)$/.test(n.attrs.role??'')||/(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*(?:!important)?\s*(?:;|$)/i.test(n.attrs.style??'')||'hidden' in n.attrs||n.attrs['aria-hidden']==='true'||'data-sense-ignore' in n.attrs||'contenteditable' in n.attrs;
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
  const language=all.find(n=>n.tag==='html')?.attrs.lang?.toLowerCase().split('-')[0]||'fr';
  const links=nofollow?[]:[...new Set(visible.filter(n=>n.tag==='a'&&!/\bnofollow\b/i.test(n.attrs.rel??'')).flatMap(n=>{
    const link=resolveSourceUrl(n.attrs.href??'',url);return link?[link]:[];
  }))];
  const root=options.contentSelector?visible.find(n=>selector(n,options.contentSelector!)):
    visible.find(n=>'data-sense-content' in n.attrs)??visible.find(n=>n.tag==='main'||n.attrs.role==='main')??visible.find(n=>n.tag==='article')??visible.find(n=>n.tag==='body')??tree;
  const result:ExtractedPage={title,language,articles:[],links,noindex,nofollow,truncated:false};
  if(noindex||!root)return result;
  type Block={text:string;media:Array<Omit<SourceMedia,'evidence'>>;links:Array<Omit<SourceLink,'evidence'>>};
  type Group={title:string;headingPath:string[];blocks:Block[];anchor?:string};
  const groups:Group[]=[{title,headingPath:[title],blocks:[]}];let group=groups[0],used=0;
  const headings:Array<{level:number;title:string}>=[];
  const limit=Math.max(0,Math.min(options.maxCharacters??80000,500000));
  const add=(value:string):Block|undefined=>{
    const clean=value.replace(/\s+/gu,' ').trim();if(!clean)return;
    if(used+clean.length>limit){result.truncated=true;return;}
    used+=clean.length;const block:Block={text:clean,media:[],links:[]};group.blocks.push(block);return block;
  };
  const locale=(value:string|undefined)=>value?.trim().toLowerCase().match(/^([a-z]{2,3})(?:-[a-z0-9]{2,8})*$/)?.[1];
  // Only explicit language labels are interpreted; this does not translate captions.
  const captionLanguage=(label:string)=>{
    const found=[[/\b(?:français|francais|french)\b/i,'fr'],[/\b(?:anglais|english|inglés|ingles)\b/i,'en'],[/\b(?:espagnol|spanish|español)\b/i,'es']]
      .filter(([pattern])=>(pattern as RegExp).test(label)).map(([,lang])=>lang as string);
    return found.length===1?found[0]:undefined;
  };
  function walk(n:Node,block?:Block,targetUrl?:string,inheritedLanguage=language,localCaption?:string){
    // Related cards are discovery links, not independent documentary rules.
    // Links were already collected above, including those in skipped regions.
    if(hidden(n)||/(?:^|\s)(?:related-(?:articles|posts|card|grid)|recommended-articles)(?:\s|$)/i.test(n.attrs.class??''))return;
    const ownLanguage=locale(n.attrs.lang??n.attrs['xml:lang']);
    const nodeLanguage=ownLanguage??inheritedLanguage;
    if(/^h[1-6]$/.test(n.tag)){
      const heading=plain(n).slice(0,500);if(heading){
        const level=Number(n.tag[1]);while(headings.length&&headings.at(-1)!.level>=level)headings.pop();
        headings.push({level,title:heading});
        const path=[title,...headings.map(h=>h.title)].filter((h,i,a)=>i===0||h!==a[i-1]);
        group={title:path.join(' — '),headingPath:path,blocks:[],anchor:n.attrs.id};groups.push(group);
      }return;
    }
    if(n.tag==='figure')localCaption=descendants(n).filter(c=>c.tag==='figcaption'&&!hidden(c)).map(plain).join(' ');
    // Keep a complete list as one passage so procedures remain usable together.
    if(!block&&['p','ul','ol','pre','figcaption','summary','dt','dd','tr'].includes(n.tag)){
      let value=plain(n);
      if(n.tag==='ol'||n.tag==='ul'){
        let ordinal=Number(n.attrs.start)||1;
        value=n.children.filter((c):c is Node=>typeof c!=='string'&&c.tag==='li'&&!hidden(c))
          .map(c=>`${n.tag==='ol'?ordinal+++'.':'•'} ${plain(c)}`).join(' ');
      }
      if(n.tag==='tr')value=n.children.filter((c):c is Node=>typeof c!=='string'&&['td','th'].includes(c.tag)&&!hidden(c)).map(plain).join(' | ');
      block=n.tag==='figcaption'&&group.blocks.at(-1)?.text===value?group.blocks.at(-1):add(value);
      // Do not assign resources to an earlier passage when this block is truncated.
      if(value.trim()&&!block)return;
    }
    if(n.tag==='a'){
      targetUrl=resolveSourceUrl(n.attrs.href??'',url);
      const label=plain(n)||n.attrs['aria-label']||n.attrs.title||descendants(n).find(c=>c.tag==='img')?.attrs.alt;
      if(targetUrl){
        // A standalone action badge/button immediately after prose belongs to
        // that local passage. Include its visible label in the evidence text.
        const previous=group.blocks.at(-1),actionLabel=label||sourceLinkTitle(targetUrl);
        let owner=block;
        if(!owner&&previous&&actionLabel.length<=160&&used+actionLabel.length+1<=limit){
          previous.text+=' '+actionLabel;used+=actionLabel.length+1;owner=previous;
        }
        owner??=add(actionLabel);
        if(owner&&owner.links.length<50)owner.links.push({url:targetUrl,title:sourceLinkTitle(targetUrl,label)});
        block=owner;
      }
    }
    if(['img','video','iframe'].includes(n.tag)){
      const raw=n.attrs.src||n.attrs['data-src']||n.attrs['data-lazy-src']||(n.tag==='video'?descendants(n).find(c=>c.tag==='source')?.attrs.src:undefined);
      let mediaUrl=raw&&resolveSourceUrl(raw,url);let external=false;
      if(n.tag==='iframe'){
        if(!mediaUrl)return;const player=videoPlayerUrl(mediaUrl);if(!player)return;
        const u=new URL(player),id=u.pathname.split('/').pop();
        mediaUrl=u.hostname==='www.youtube-nocookie.com'?`https://www.youtube.com/watch?v=${id}`:player;external=true;
      }
      if(mediaUrl&&n.attrs.width!=='1'&&n.attrs.height!=='1'){
        const alt=n.attrs.alt||undefined,label=alt||n.attrs.title||localCaption||(targetUrl?sourceLinkTitle(targetUrl):group.title);
        const owner=block??(localCaption?add(localCaption):undefined)??group.blocks.at(-1)??add(group.title);
        const mediaLanguage=locale(n.attrs.hreflang)??ownLanguage??captionLanguage([n.attrs.title,alt,localCaption,owner?.text].filter(Boolean).join(' '))??nodeLanguage;
        if(owner&&owner.media.length<100)owner.media.push({kind:n.tag==='img'?'image':'video',url:mediaUrl,title:label,language:mediaLanguage,...(targetUrl?{targetUrl}:{}),...(alt?{alt}:{}),...(external?{playback:'external' as const}:{})});
      }return;
    }
    // Preserve visible text in div/span-based CMS pages, once only. Flush at
    // block boundaries rather than flattening every descendant into its parent.
    let loose='';let inline:Node[]=[];
    const flush=()=>{
      const owner=!block&&loose.trim()?add(loose):block;
      for(const child of inline)walk(child,owner,targetUrl,nodeLanguage,localCaption);
      loose='';inline=[];
    };
    for(const child of n.children){
      if(typeof child==='string'){if(!block)loose+=child;continue;}
      if(hidden(child))continue;
      if(!block&&!blockTags.has(child.tag)&&!['ul','ol','table','figure','figcaption','details','summary','img','video','iframe','hr'].includes(child.tag)&&!descendants(child).some(c=>blockTags.has(c.tag))){
        if(child.tag==='br'){loose+=' ';continue;}
        // Include inline links in the whole surrounding sentence, while visiting
        // their resources only after that sentence has an evidence span.
        if(plain(child)){loose+=text(child);inline.push(child);continue;}
      }
      flush();walk(child,block,targetUrl,nodeLanguage,localCaption);
    }
    flush();
  }
  walk(root);
  result.articles=groups.filter(g=>g.blocks.length).map((g,i)=>{
    const id=`${url}#sense-${i+1}`,articleUrl=new URL(url);if(g.anchor)articleUrl.hash=g.anchor;
    let body=`# ${g.title}\n\n`;const links:SourceLink[]=[],media:SourceMedia[]=[];
    for(const block of g.blocks){
      const start=body.length;body+=block.text+'\n\n';
      const evidence={source:id,start,end:start+block.text.length,quote:block.text};
      links.push(...block.links.map(l=>({...l,evidence})));media.push(...block.media.map(m=>({...m,evidence})));
    }
    return {id,url:articleUrl.href,language,headingPath:g.headingPath,text:body,links:[...new Map(links.map(l=>[l.url,l])).values()],media:[...new Map(media.map(m=>[m.url,m])).values()]};
  });
  return result;
}
