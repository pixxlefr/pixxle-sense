/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
// Development synthesis only. Never reads intermediate/human or experience 1 labels.
import fs from 'node:fs';
import {trainRelations} from './relational.mjs';
const specifications=[
 ['Le {t} est {v} dans le {l}.','visible','positive'],
 ['Le {t} est {v} dans le {l}.','invisible','negative'],
 ['Dans le {l}, le {t} reste {v}.','visible','positive'],
 ['Dans le {l}, le {t} est {v}.','introuvable','negative'],
 ['Dans le {l}, impossible de {v} le {t}.','voir','negative'],
 ['Je peux {v} le {t} dans le {l}.','voir','positive'],
 ['Je ne {v} pas le {t} dans le {l}.','vois','negative'],
 ['Je {v} le {t} dans le {l}.','vois','positive'],
 ['Le {t} ne s’{v} pas dans le {l}.','affiche','negative'],
 ['Le {t} s’{v} dans le {l}.','affiche','positive'],
 ['Je {v} le {t} dans le {l}, sans succès.','retrouve','negative'],
 ['Je {v} le {t} dans le {l}, tout fonctionne.','retrouve','positive'],
 ['Le {t} demeure {v}.','introuvable','negative'],
 ['Le {t} est {v}.','visible','positive'],
 ['Je viens de {v} le {t}.','creer','positive'],
 ['J’ai {v} le {t}.','cree','positive'],
 ['J’ai {v} le {t} dans le {l}.','ajoute','positive'],
 ['Nous avons {v} le {t}.','enregistre','positive'],
 ['Je n’ai pas {v} le {t}.','cree','negative'],
 ['Je veux {v} le {t}.','supprimer','positive'],
 ['Je ne veux pas {v} le {t}.','supprimer','negative'],
 ['J’ai {v} le {t}, mais mon {t2} est invisible dans le {l}.','cree','positive'],
 ['J’ai {v} le {t} hier, mais le {t2} ne s’affiche pas dans le {l}.','ajoute','positive'],
];
const names=['module','coffre','panneau','dossier','widget','atelier','tableau','portail','registre','fichier'];
const rows=[];
const varied=specifications.flatMap(([template,verb,polarity])=>[...new Set([template,template.replaceAll('dans le','sur le'),template.replaceAll('dans le','dans la'),template.replaceAll('dans le','sur la')])].map(t=>[t,verb,polarity]));
for(let i=0;i<names.length;i++)for(let j=0;j<names.length;j++)if(i!==j)for(const [template,verb,polarity]of varied){
 const values={t:names[i],t2:names[i],l:names[j],v:verb},spans={};let text='';let cursor=0;
 for(const m of template.matchAll(/\{(t2|t|l|v)\}/g)){text+=template.slice(cursor,m.index);spans[m[1]]=text.length;text+=values[m[1]];cursor=m.index+m[0].length;}text+=template.slice(cursor);
 const relations=[{anchor:spans.v,target:spans.t,location:spans.t2===undefined?spans.l:undefined,polarity}];
 if(spans.t2!==undefined){const word=template.includes('affiche')?'affiche':'invisible';relations.push({anchor:text.indexOf(word),target:spans.t2,location:spans.l,polarity:'negative'});}
 rows.push({text,entities:[names[i],names[j]],relations});
}
const model=trainRelations(rows);fs.writeFileSync(new URL('./chat-model.json',import.meta.url),JSON.stringify(model));
fs.writeFileSync(new URL('./chat-training.json',import.meta.url),JSON.stringify({format:'sense-relational-development-training/1',synthetic:true,independentValidation:false,generator:'train-chat.mjs',rows},null,2));
console.log(JSON.stringify({syntheticDevelopmentRows:rows.length,bytes:JSON.stringify(model).length,finalDataRead:false}));
