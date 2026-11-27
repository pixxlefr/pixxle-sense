/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {ConversationResult} from '../semantic/conversation';

export type AnswerBlock={kind:'paragraph'|'ordered'|'unordered';items:string[]};
/** Presentation only: keep source wording, and use existing list markers.
 * Never interpret source HTML or generate procedural steps from sentences. */
export function answerBlocks(text:string):AnswerBlock[]{
  const blocks:AnswerBlock[]=[];
  for(const paragraph of text.split(/\n\s*\n|\s+(?=Afin de |Ensuite,|Et ensuite \?)/u).filter(p=>p.trim())){
    const markers=[...paragraph.matchAll(/(?:^|\s)(\d{1,2})\.\s*(?=\p{L})/gu)];
    const first=markers.findIndex(m=>m[1]==='1');
    const sequence=first>=0?markers.slice(first):[];
    if(sequence.length>=2&&sequence.every((m,i)=>Number(m[1])===i+1)){
      const prefix=paragraph.slice(0,sequence[0].index).trim();if(prefix)blocks.push({kind:'paragraph',items:[prefix]});
      blocks.push({kind:'ordered',items:sequence.map((m,i)=>paragraph.slice(m.index!+m[0].length,sequence[i+1]?.index??paragraph.length).trim())});
    }else if(/(?:^|\s)•\s/u.test(paragraph)){
      const parts=paragraph.split(/(?:^|\s)•\s/u),prefix=parts.shift()!.trim();
      if(prefix)blocks.push({kind:'paragraph',items:[prefix]});
      blocks.push({kind:'unordered',items:parts.map(p=>p.trim()).filter(Boolean)});
    }else blocks.push({kind:'paragraph',items:[paragraph.trim()]});
  }
  return blocks;
}
export function answerTitle(result:ConversationResult):string|undefined{
  if(result.status!=='answered')return;
  const subjects=[...new Set(result.evidence.map(e=>e.fact.subject))];
  if(subjects.length!==1)return;
  return subjects[0].split(' — ').at(-1);
}
export const answerLayoutCss=`.sense-answer{white-space:normal}.sense-answer h3{font-size:1.12em;line-height:1.4;margin:0 0 16px;font-weight:700}.sense-answer p{margin:0 0 16px;white-space:pre-wrap}.sense-answer ol,.sense-answer ul{margin:8px 0 18px;padding-left:25px}.sense-answer li{padding-left:5px;margin:0 0 13px;white-space:pre-wrap}.sense-answer>:last-child{margin-bottom:0}`;
export function appendAnswerLayout(parent:HTMLElement,text:string,title?:string):Text[]{
  const doc=parent.ownerDocument,body=doc.createElement('div');body.className='sense-answer';parent.append(body);
  const nodes:Text[]=[];
  const add=(tag:string,value:string,container:HTMLElement)=>{const el=doc.createElement(tag),node=doc.createTextNode(value);el.append(node);container.append(el);nodes.push(node);return el;};
  if(title)add('h3',title,body);
  for(const block of answerBlocks(text)){
    if(block.kind==='paragraph')add('p',block.items[0],body);
    else{const list=doc.createElement(block.kind==='ordered'?'ol':'ul');body.append(list);for(const item of block.items)add('li',item,list);}
  }
  return nodes;
}
