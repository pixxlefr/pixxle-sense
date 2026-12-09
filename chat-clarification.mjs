/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Offer only alternatives actually returned by retrieval; never invent options. */
export function clarificationChoices(result,articles=[],base){
 if(result.status!=='ambiguous'||(!result.clarification?.choices?.length&&!result.answer.includes('\n• ')))return;
 const subjects=[...new Set(result.evidence.map(e=>e.fact.subject))];
 const short=subjects.map(s=>s.split(' — ').at(-1).trim());
 const guides=new Map();
 for(const {fact} of result.evidence){
  const article=articles.find(a=>a.id===fact.evidence.source);
  if(!article?.url)continue;
  let url;try{url=new URL(article.url,base);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)continue;}catch{continue;}
  url.hash='';
  const label=article.text.match(/^# (.+)/m)?.[1]??fact.subject;
  const guide=guides.get(url.href)??{url:url.href,label,excerpts:[]};
  if(fact.evidence.quote!==label&&!guide.excerpts.includes(fact.evidence.quote))guide.excerpts.push(fact.evidence.quote);
  guides.set(url.href,guide);
 }
 const choices=result.clarification?.choices??(subjects.length<2?[]:subjects.map((subject,i)=>({
  label:short.filter(s=>s===short[i]).length===1?short[i]:subject,
  question:short.filter(s=>s===short[i]).length===1?short[i]:subject,
 })));
 if(!choices.length&&!guides.size)return;
 return {prompt:result.clarification?result.answer:result.answer.split('\n• ')[0],choices,guides:[...guides.values()]};
}

/** Links remain available even when repeated headings cannot form useful radio choices. */
export function appendClarificationGuides(parent,guides,language='fr',showExcerpts=true){
 if(!guides?.length)return;
 const doc=parent.ownerDocument,nav=doc.createElement('nav');nav.className='sense-clarification-guides';
 const labels=language==='en'?['Related documentation','Open a guide below, or explain what you would like to do.']:language==='es'?['Documentación relacionada','Abra una guía o precise lo que desea hacer.']:['Documentation correspondante','Ouvrez un guide ci-dessous, ou précisez ce que vous souhaitez faire.'];
 nav.setAttribute('aria-label',labels[0]);
 const hint=doc.createElement('p');hint.textContent=labels[1];nav.append(hint);
 for(const guide of guides){
  const item=doc.createElement('div'),link=doc.createElement('a');link.textContent=guide.label;link.href=guide.url;link.target='_blank';link.rel='noopener noreferrer';item.append(link);
  const path=doc.createElement('small');path.textContent=new URL(guide.url).pathname;item.append(path);
  if(showExcerpts&&guide.excerpts.length){const excerpt=doc.createElement('p'),text=guide.excerpts.join(' ');excerpt.textContent=text.length>320?text.slice(0,320)+'…':text;item.append(excerpt);}
  nav.append(item);
 }
 parent.append(nav);
}

let sequence=0;
export function appendClarification(parent,clarification,onSelect){
 const doc=parent.ownerDocument,form=doc.createElement('form'),fieldset=doc.createElement('fieldset');
 form.className='sense-clarification';fieldset.className='sense-clarification-options';
 const legend=doc.createElement('legend');legend.textContent='Choisissez votre situation';fieldset.append(legend);
 const name=`sense-choice-${++sequence}`;
 for(const [i,choice] of clarification.choices.entries()){
  const label=doc.createElement('label'),radio=doc.createElement('input'),text=doc.createElement('span');
  radio.type='radio';radio.name=name;radio.value=String(i);radio.required=true;
  text.textContent=choice.label;label.append(radio,text);fieldset.append(label);
 }
 const submit=doc.createElement('button');submit.type='submit';submit.textContent='Afficher la réponse';submit.disabled=true;
 form.addEventListener('change',()=>{submit.disabled=!form.querySelector('input:checked');});
 form.addEventListener('submit',event=>{
  event.preventDefault();if(fieldset.disabled||submit.disabled)return;
  const selected=form.querySelector('input:checked'),choice=selected&&clarification.choices[Number(selected.value)];
  if(!choice)return;fieldset.disabled=true;submit.disabled=true;onSelect(choice.question);
 });
 form.append(fieldset,submit);parent.append(form);
}

export function disableClarifications(container){
 for(const form of container.querySelectorAll('.sense-clarification')){
  form.querySelector('fieldset').disabled=true;form.querySelector('button').disabled=true;
 }
}

export const clarificationCss=`
.sense-clarification-guides{white-space:normal;margin-top:16px}.sense-clarification-guides>div{padding:14px 0;border-top:1px solid var(--sense-border,#313e55)}.sense-clarification-guides a{font-size:14px;font-weight:700;overflow-wrap:anywhere}.sense-clarification-guides small{display:block;overflow-wrap:anywhere}.sense-clarification-guides p{margin:8px 0;line-height:1.6}
.sense-clarification{display:block;padding:0;margin:14px 0 0;border:0;white-space:normal}
.sense-clarification-options{padding:0;margin:0 0 16px;border:0;min-width:0}
.sense-clarification-options legend{font-weight:700;margin-bottom:12px}
.sense-clarification-options label{display:flex;align-items:center;gap:12px;padding:12px;margin:8px 0;border:1px solid var(--sense-border,#313e55);border-radius:12px;background:var(--sense-panel,#151c29);color:var(--sense-text,#edf3ff);cursor:pointer}
.sense-clarification-options label:has(input:checked){border-color:var(--sense-accent,#53ddae);background:color-mix(in srgb,var(--sense-accent,#53ddae) 12%,transparent)}
.sense-clarification-options input{width:18px;height:18px;flex:0 0 18px;accent-color:var(--sense-accent,#53ddae);margin:0}
.sense-clarification button{padding:11px 16px}
.sense-clarification button:disabled{opacity:.5;cursor:default}
.sense-clarification-options:disabled label{opacity:.65;cursor:default}
`;
