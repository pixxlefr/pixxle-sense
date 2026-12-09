/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {indexSites} from '../src/indexing/multi-crawl';
import type {CrawlOptions} from '../src/indexing/crawl';
import {loadSiteIndex} from '../src/semantic/site-index';
import {parseScopes,scopedIndexes} from '../src/indexing/scopes';
import {compileContentCorpus} from '../src/indexing/content-corpus';
import {importContent,localizedIndexes,translationTemplate,locale} from '../src/indexing/locales';

const args=process.argv.slice(2);
if(!args.length||args.includes('--help')){
  console.log(`SENSE · indexation statique sans LLM\n\nUsage : npm run index:site -- https://example.org/aide --out public/sense-index\n\nRecompiler une capture existante sans réseau :\n  npm run index:site -- --from-index public/sense-index/capture.json --out public/sense-index\n\nOptions :\n  --scope catalog=/catalog  Index de rubrique sous apps/catalog (répétable)\n  --url https://example.org/en/help  Autre entrée du même site (répétable)\n  --multilingual        Option explicite ; séparation par langue déjà automatique\n  --include-path /aide    Périmètre autorisé (répétable ; défaut /)\n  --exclude-path /prive   Périmètre exclu (répétable)\n  --content-selector .documentation  Balise, #id, .classe ou [attribut]\n  --max-pages 50         Pages tentées au total, toutes entrées confondues\n  --max-depth 4          Profondeur des liens (sitemap : niveau 1)\n  --max-total-bytes 20000000\n  --max-bytes-per-page 2000000\n  --max-characters 80000 Texte par page\n  --delay-ms 100         Pause minimale entre requêtes\n  --import-content file.json  Contenus/traductions fournis (répétable)\n  --default-language fr   Langue par défaut (doit contenir des documents)\n  --translation-template en  Modèle à traduire manuellement\n  --no-sitemap           Désactiver la découverte sitemap\n\nPlusieurs URL peuvent aussi être écrites à la suite de la première.\nLes pages publiques HTML de même origine sont lues sans cookies. Les fichiers\nlanguages.json référence les index par langue ; capture.json conserve toutes les sources.\nindex.json garde le corpus par défaut. Ces fichiers peuvent être servis par un hébergement statique.\nUne nouvelle exécution remplace l’index ; les ETag/Last-Modified peuvent éviter\nles téléchargements inchangés. Aucun serveur de réponses n’est nécessaire.`);
  process.exit(args.length?0:1);
}
const start=args.shift()!;const fromIndex=start==='--from-index'?args.shift():undefined;
const starts=fromIndex?[]:[start];
const imports:string[]=[],scopeValues:string[]=[];let defaultLanguage:string|undefined,templateLanguage:string|undefined;
let out='public/sense-index';const options:CrawlOptions={};
const numbers:Record<string,keyof CrawlOptions>={'--max-pages':'maxPages','--max-depth':'maxDepth','--max-total-bytes':'maxTotalBytes','--max-bytes-per-page':'maxBytesPerPage','--max-characters':'maxCharacters','--delay-ms':'delayMs'};
try{
  while(args.length){
    const flag=args.shift()!;if(!flag.startsWith('--')){if(fromIndex)throw new Error('Cannot combine --from-index and start URLs');starts.push(flag);continue;}if(flag==='--multilingual')continue;if(flag==='--no-sitemap'){options.sitemap=false;continue;}
    const value=args.shift();if(value===undefined||value.startsWith('--'))throw new Error(`Missing value for ${flag}`);
    if(flag==='--url'){if(fromIndex)throw new Error('Cannot combine --from-index and --url');starts.push(value);}
    else if(flag==='--out')out=value;
    else if(flag==='--scope')scopeValues.push(value);
    else if(flag==='--import-content')imports.push(value);
    else if(flag==='--default-language'){defaultLanguage=locale(value);if(!defaultLanguage)throw Error('Invalid default language');}
    else if(flag==='--translation-template'){templateLanguage=locale(value);if(!templateLanguage)throw Error('Invalid translation language');}
    else if(flag==='--content-selector')options.contentSelector=value;
    else if(flag==='--include-path')(options.includePaths??=[]).push(value);
    else if(flag==='--exclude-path')(options.excludePaths??=[]).push(value);
    else if(numbers[flag])Object.assign(options,{[numbers[flag]]:Number(value)});
    else throw new Error(`Unknown option: ${flag}`);
  }
  const scopeGroups=parseScopes(scopeValues);
  const directory=resolve(out),path=join(directory,'index.json');
  for(const name of ['capture.json','index.json']){try{options.previous=loadSiteIndex(JSON.parse(await readFile(join(directory,name),'utf8')));break;}catch{/* First capture or invalid previous artifact: rebuild. */}}
  options.onPage=page=>console.log(`${page.status.padEnd(9)} ${page.url}${page.reused?' · cache HTTP':''}${page.error?' · '+page.error:''}`);
  if(start==='--from-index'&&!fromIndex)throw new Error('Missing source index path');
  const source=fromIndex?loadSiteIndex(JSON.parse(await readFile(resolve(fromIndex),'utf8'))):await indexSites(starts,options);
  const imported=await Promise.all(imports.map(async file=>{const data=await readFile(resolve(file),'utf8');if(Buffer.byteLength(data)>10000000)throw Error('Content import exceeds 10 MB');return JSON.parse(data);}));
  const allArticles=importContent(source,imported);
  const scoped=scopedIndexes(source,allArticles,scopeGroups,defaultLanguage);
  const localized=localizedIndexes(source,allArticles,defaultLanguage);
  const index=localized.indexes.get(localized.defaultLanguage)!;
  if(!index.pack.articles.length)throw new Error('No readable indexed content; existing index was kept');
  await mkdir(directory,{recursive:true});
  for(const [language,data] of localized.indexes){
    const folder=join(directory,language);await mkdir(folder,{recursive:true});
    const destination=join(folder,'index.json'),temp=destination+`.${process.pid}.tmp`;
    await writeFile(temp,JSON.stringify(data));await rename(temp,destination);
  }
  const languages={format:'sense-language-index/1',defaultLanguage:localized.defaultLanguage,indexes:Object.fromEntries([...localized.indexes.keys()].map(language=>[language,`${language}/index.json`]))};
  const captureTemp=join(directory,`capture.${process.pid}.tmp`);await writeFile(captureTemp,JSON.stringify(source));await rename(captureTemp,join(directory,'capture.json'));
  for(const group of scoped){
    const folder=join(directory,'apps',group.name);await mkdir(folder,{recursive:true});
    for(const [language,data] of group.localized.indexes){
      await mkdir(join(folder,language),{recursive:true});
      const target=join(folder,language,'index.json'),temp=target+`.${process.pid}.tmp`;
      await writeFile(temp,JSON.stringify(data));await rename(temp,target);
    }
    const target=join(folder,'languages.json'),temp=target+`.${process.pid}.tmp`;
    await writeFile(temp,JSON.stringify({format:'sense-language-index/1',defaultLanguage:group.localized.defaultLanguage,indexes:Object.fromEntries([...group.localized.indexes.keys()].map(language=>[language,`${language}/index.json`]))},null,2)+'\n');await rename(temp,target);
    console.log(`Scope ${group.name} : ${[...group.localized.indexes.values()].reduce((n,i)=>n+i.stats.pages,0)} pages · ${target}`);
  }
  const statuses=Object.fromEntries([...new Set(source.pages.map(p=>p.status))].map(status=>[status,source.pages.filter(p=>p.status===status).length]));
  const failures=source.pages.filter(p=>p.status==='error').map(p=>({url:p.url,error:p.error}));
  await writeFile(join(directory,'crawl-report.json'),JSON.stringify({format:'sense-crawl-report/1',createdAt:source.createdAt,statuses,failures,warnings:source.warnings,scopes:scoped.map(g=>({name:g.name,paths:g.paths,manifest:`apps/${g.name}/languages.json`}))},null,2)+'\n');
  console.log(`Crawl : ${JSON.stringify(statuses)} · rapport : ${join(directory,'crawl-report.json')}`);
  const languageTemp=join(directory,`languages.${process.pid}.tmp`);await writeFile(languageTemp,JSON.stringify(languages,null,2)+'\n');await rename(languageTemp,join(directory,'languages.json'));
  if(templateLanguage)await writeFile(join(directory,`translations-${templateLanguage}.json`),JSON.stringify(translationTemplate(source,templateLanguage),null,2)+'\n');
  const temporary=path+`.${process.pid}.tmp`;await writeFile(temporary,JSON.stringify(index));await rename(temporary,path);
  const {pack,contentCorpus,...manifest}=index;
  await writeFile(join(directory,'manifest.json'),JSON.stringify({...manifest,coverage:pack.coverage,contentCorpus:{format:contentCorpus.format,sourceFingerprint:contentCorpus.sourceFingerprint,stats:contentCorpus.stats}},null,2)+'\n');
  console.log('Langues : '+[...localized.indexes.keys()].join(', ')+' · capture complète : '+join(directory,'capture.json'));
  for(const [language,data] of localized.indexes)console.log(`${language} : ${data.stats.pages} pages · ${data.stats.sections} sections`);
  console.log('Corpus structuré : '+JSON.stringify(contentCorpus.stats));
  console.log(`\n${index.stats.pages} pages · ${index.stats.sections} sections · ${index.stats.media} médias\nIndex : ${path}\n${Buffer.byteLength(JSON.stringify(index))} octets non compressés. Réponses calculées chez le visiteur.`);
  for(const warning of index.warnings)console.log('Note : '+warning);
}catch(error){console.error('SENSE : '+(error instanceof Error?error.message:'Indexation impossible'));process.exitCode=1;}
