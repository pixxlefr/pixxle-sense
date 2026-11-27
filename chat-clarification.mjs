/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Offer only alternatives actually returned by retrieval; never invent options. */
export function clarificationChoices(result){
 if(result.status!=='ambiguous'||!result.answer.includes('\n• '))return;
 const subjects=[...new Set(result.evidence.map(e=>e.fact.subject))];
 if(subjects.length<2)return;
 const short=subjects.map(s=>s.split(' — ').at(-1).trim());
 return {prompt:result.answer.split('\n• ')[0],choices:subjects.map((subject,i)=>({
  label:short.filter(s=>s===short[i]).length===1?short[i]:subject,
  question:short.filter(s=>s===short[i]).length===1?short[i]:subject,
 }))};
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
.sense-clarification{display:block;padding:0;margin:14px 0 0;border:0;white-space:normal}
.sense-clarification-options{padding:0;margin:0 0 16px;border:0;min-width:0}
.sense-clarification-options legend{font-weight:700;margin-bottom:12px}
.sense-clarification-options label{display:flex;align-items:center;gap:12px;padding:12px;margin:8px 0;border:1px solid #313e55;border-radius:10px;background:#0c1019;cursor:pointer}
.sense-clarification-options label:has(input:checked){border-color:#53ddae;background:#173532}
.sense-clarification-options input{width:18px;height:18px;flex:0 0 18px;accent-color:#53ddae;margin:0}
.sense-clarification button{padding:11px 16px}
.sense-clarification button:disabled{opacity:.5;cursor:default}
.sense-clarification-options:disabled label{opacity:.65;cursor:default}
`;
