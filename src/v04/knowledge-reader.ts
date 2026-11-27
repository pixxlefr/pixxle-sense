/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type {Proposition,Property} from './types';
export type SourceDocument={source:string;text:string;subject?:string};
const unaccent=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('fr');
const nums:Record<string,number>={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10};
const n=(s:string)=>nums[unaccent(s)]??Number(s);
export class KnowledgeReader{
  read(docs:SourceDocument[]):Proposition[]{const out:Proposition[]=[];for(const d of docs){const subject=d.subject||d.text.match(/^#\s*(.+)$/m)?.[1]||'Document';for(const raw of d.text.split(/(?<=[.!?])\s+|\n+/).map(x=>x.trim()).filter(Boolean)){const t=unaccent(raw);const add=(property:Property,value:number|string|boolean,unit?:string,qualifier?:string,confidence:'explicit'|'inferred'='explicit')=>out.push({subject,property,value,unit,qualifier,source:d.source,quote:raw,confidence});
      let m=raw.match(/(?:jusqu['’ ]à|au maximum|maximum(?: de)?)\s*(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s*(?:espaces? de travail|espaces?|workspaces?)/i);if(m)add('workspace_limit',n(m[1]),'espaces','plafond');
      m=raw.match(/(?:chaque espace|un espace)\s+(?:peut accueillir|accueille|peut contenir)\s+(?:jusqu['’ ]à\s*)?(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+(collaborateurs?|personnes?)/i);if(m)add('collaborators_per_workspace',n(m[1]),'personnes','par espace');
      m=raw.match(/(?:offre gratuite|offre gratuite de|gratuit(?:e)?)\s+.*?(\d+)\s*(Go|GB|gigaoctets?)/i);if(m)add('storage_limit',Number(m[1]),m[2],'offre gratuite');
      if(/partage public.*(?:reserv|abonnements? payants?)/i.test(t)||/reserv.*partage public/i.test(t))add('public_sharing','payant','offre','réservé aux abonnements payants');
      if(/imprim(?:er|ez|able)/i.test(t))add('printability',true,undefined,'impression mentionnée');
      m=raw.match(/(?:portée|distance).{0,50}?(\d+)\s*(?:à|-)\s*(\d+)\s*mètres?/i);if(m)add('range_estimate',`${m[1]}–${m[2]}`,'mètres','estimation, pas une garantie');
      if(/référencer gratuitement|creation.*fiche.*gratuit|référencement de base.*gratuit/i.test(t))add('pricing','gratuit','fiche','référencement de base');
      if(/vous pouvez ajouter plusieurs établissements/i.test(t))add('registration','multiple','établissements','possible');
    }}return out;}
}
