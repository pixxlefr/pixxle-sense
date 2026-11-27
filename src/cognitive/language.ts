/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
const STOP=new Set('a ai au aux avec ce ceci cela ces cet cette comment dans de des du elle en est et eux il ils je l la le les leur lui ma mais me mes moi mon ne nos notre nous on ou par pas pour pourquoi quand que quel quelle quels quelles qui quoi sa se ses si son sur ta te tes ton tu un une vos votre vous y'.split(' '));
export const normalize=(s:string)=>s.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
export const tokens=(s:string)=>normalize(s).split(/\s+/).filter(t=>t.length>2&&!STOP.has(t)).map(t=>t.replace(/(issements|issement|ations|ation|ements|ement|ments|ment|iques|ique|euses|euse|eurs|eur|ées|ée|es|s)$/,'')).filter(Boolean);
export const unique=(values:string[])=>[...new Set(values)];
export function splitClauses(input:string):string[]{return input.replace(/[?!.]+/g,' ').split(/\b(?:et aussi|ainsi que|et)\b|[;]/i).map(x=>x.trim()).filter(x=>tokens(x).length>=2);}
export function isAnaphoric(input:string):boolean{return /\b(ça|cela|ceci|c est|il|elle|ils|elles|en|y|celui|celle|ceux|celles|le meme|la meme|et pour|et combien)\b/i.test(normalize(input));}
export function namedPhrases(input:string):string[]{return [...input.matchAll(/\b(?:[A-ZÉÈÀÂÊÎÔÛÄËÏÖÜ][\p{L}0-9.-]+(?:\s+[A-ZÉÈÀÂÊÎÔÛÄËÏÖÜ][\p{L}0-9.-]+)*)/gu)].map(x=>x[0]).filter(x=>!['Je','Et','Mon','Ma','Dans','Pour','Quelle','Comment','Parlons','Est-ce'].includes(x));}
export function mentionedNouns(input:string):string[]{const nouns=[...input.matchAll(/\b(?:un|une|des|le|la|les|mon|ma|mes|plusieurs|deux|trois|quatre|cinq)\s+([\p{L}-]+)/giu)].map(x=>x[1].toLocaleLowerCase('fr').replace(/s$/,''));return unique(nouns);}
