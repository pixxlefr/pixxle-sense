/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {build} from 'vite';
import {withHeader,headerFor} from '../scripts/source-header.mjs';
import {mkdir,cp,copyFile,readFile,writeFile,rm,readdir} from 'node:fs/promises';
import {resolve,relative,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const {version}=JSON.parse(await readFile('package.json','utf8'));
const root=resolve(`releases/sense-${version}`);
const runtime=name=>resolve(`release/runtime/${name}.mjs`);
const aliases=[{find:/^\.\/engine-session$/,replacement:runtime('engine')},{find:/^\.\/protocol$/,replacement:runtime('bridge')}];
const widgetPlugin=()=>({name:'sense-beta-runtime',enforce:'pre',
  resolveId(source,importer){if(source==='./embed'&&importer?.endsWith('/src/web/public.ts'))return resolve('release/runtime/embed.ts');if(source==='./worker-client'&&importer?.endsWith('/src/web/embed.ts'))return runtime('client');},
  transform(code,id){if(id.endsWith('/src/web/embed.ts'))return code.replace('options.subject??doc.title);','options.subject??doc.title,(next as any).contentCorpus);').replace('answerTitle(result)', 'answerTitle({...result,evidence:result.diagnostics.procedureVideo?result.evidence.filter(e=>!result.media.some(m=>JSON.stringify(m.evidence)===JSON.stringify(e.fact.evidence))):result.evidence})');}
});
async function bundle(entry,directory,name,formats=['es']){
  await build({configFile:false,base:'./',resolve:{alias:aliases},plugins:[widgetPlugin()],worker:{plugins:()=>[widgetPlugin()]},build:{outDir:resolve(root,directory),emptyOutDir:true,copyPublicDir:false,target:'es2022',lib:{entry,formats,name:'SenseWorker',fileName:()=>name}}});
}
await rm(root,{recursive:true,force:true});await mkdir(root,{recursive:true});
await bundle('release/runtime/core.mjs','core','sense-core.js');
await bundle('src/web/public.ts','web','sense-embed.js');
// Keep the element entry beside the existing widget and its Worker assets.
await build({configFile:false,base:'./',resolve:{alias:aliases},plugins:[widgetPlugin()],worker:{plugins:()=>[widgetPlugin()]},build:{outDir:resolve(root,'web'),emptyOutDir:false,copyPublicDir:false,target:'es2022',lib:{entry:resolve('release/runtime/element.ts'),formats:['es'],fileName:()=> 'sense-element.js'}}});
await bundle('src/adapters/capacitor.ts','capacitor','sense-capacitor.js');
await bundle('src/adapters/bridge.worker.ts','native','sense-worker.js',['iife']);
await build({configFile:false,build:{ssr:'scripts/index-site.ts',outDir:resolve(root,'indexer'),emptyOutDir:true,copyPublicDir:false,target:'node22',rollupOptions:{output:{entryFileNames:'sense-index.mjs'}}}});
await copyFile('adapters/native-host.js',`${root}/native/sense-host.js`);
for(const platform of ['swift','kotlin']){
  const dest=`${root}/${platform}`;
  await cp(`adapters/${platform}`,dest,{recursive:true,filter:path=>!path.split('/').some(p=>['build','.build','.build-ios','.gradle','.swiftpm','.DS_Store','local.properties'].includes(p))});
  const assets=platform==='swift'?`${dest}/Sources/SenseKit/Resources`:`${dest}/src/main/assets/sense`;
  await mkdir(assets,{recursive:true});
  for(const file of ['sense-worker.js','sense-host.js'])await copyFile(`${root}/native/${file}`,`${assets}/${file}`);
}
await copyFile('adapters/capacitor/README.md',`${root}/capacitor/README.md`);
// Keep the typed transport API, but ship the newly built Worker alongside it.
execFileSync(process.execPath,['node_modules/typescript/bin/tsc','-p','tsconfig.adapters.json'],{stdio:'inherit'});
await cp('dist/adapters/capacitor/types',`${root}/capacitor/types`,{recursive:true});
await writeFile(`${root}/capacitor/sense-capacitor.d.ts`,"export * from './types/adapters/capacitor';\n");
const wp=`${root}/wordpress/sense-local`;
await mkdir(`${wp}/assets`,{recursive:true});await cp(`${root}/web`,`${wp}/assets`,{recursive:true});
await writeFile(`${wp}/sense.php`,(await readFile('adapters/wordpress/sense.php','utf8')).replaceAll('1.0.0-beta.1',version));
await copyFile('adapters/wordpress/assets/bootstrap.js',`${wp}/assets/bootstrap.js`);
await copyFile('adapters/wordpress/README.md',`${wp}/README.md`);
for(const directory of ['', 'web','core','capacitor','native','indexer','wordpress/sense-local'])for(const file of ['LICENSE','NOTICE'])await copyFile(file,`${root}/${directory}/${file}`);
await copyFile('LISEZ-MOI.md',`${root}/LISEZ-MOI.md`);
await copyFile('CHANGELOG.md',`${root}/CHANGELOG.md`);
try{await copyFile('VERIFICATION.md',`${root}/VERIFICATION.md`);}catch(error){if(error.code!=='ENOENT')throw error;}
await copyFile('release/demo.html',`${root}/index.html`);
await copyFile('release/runtime/pixxle-logo.svg',`${root}/pixxle-logo.svg`);
await copyFile('release/sense-logo.png',`${root}/sense-logo.png`);
await copyFile('PERSONNALISATION.md',`${root}/PERSONNALISATION.md`);
await copyFile('MULTILINGUE.md',`${root}/MULTILINGUE.md`);
await cp('docs',`${root}/docs`,{recursive:true});
await writeFile(`${root}/README.md`,'# Pixxle Sense\n\n[English documentation](docs/en/README.md) · [Documentation française](docs/fr/README.md)\n');
await writeFile(`${root}/package.json`,JSON.stringify({name:'@pixxle/sense',version,type:'module',license:'Apache-2.0',description:'Pixxle Sense — moteur documentaire local sans LLM',exports:{'.':'./core/sense-core.js','./web':'./web/sense-embed.js','./capacitor':'./capacitor/sense-capacitor.js'},engines:{node:'>=22'}},null,2)+'\n');
// Rebuildable source, without website captures, reserved annotations or private files.
const source=`${root}/source`;await mkdir(source,{recursive:true});
await mkdir(`${source}/tests`,{recursive:true});await cp('tests/locales',`${source}/tests/locales`,{recursive:true});
for(const directory of ['src','release','docs'])await cp(directory,`${source}/${directory}`,{recursive:true});
for(const file of ['README.md','LISEZ-MOI.md','PERSONNALISATION.md','MULTILINGUE.md','VERIFICATION.md','CHANGELOG.md','chat-clarification.mjs','package.json','package-lock.json','tsconfig.json','tsconfig.adapters.json','LICENSE','NOTICE','AGENTS.md','CONTRIBUTING.md'])await copyFile(file,`${source}/${file}`);
await mkdir(`${source}/scripts`,{recursive:true});
for(const file of ['index-site.ts','source-header.mjs','check-headers.mjs'])await copyFile(`scripts/${file}`,`${source}/scripts/${file}`);
await mkdir(`${source}/experiments/relational-lab`,{recursive:true});
for(const file of ['relational.mjs','chat-model.json','chat-session.mjs','chat-languages.mjs','chat-support.mjs','chat-client.mjs','train-chat.mjs','chat-training.json'])await copyFile(`experiments/relational-lab/${file}`,`${source}/experiments/relational-lab/${file}`);
await mkdir(`${source}/experiments/semantic-bridge`,{recursive:true});await copyFile('experiments/semantic-bridge/expression.ts',`${source}/experiments/semantic-bridge/expression.ts`);
for(const platform of ['swift','kotlin','capacitor','wordpress'])await cp(`adapters/${platform}`,`${source}/adapters/${platform}`,{recursive:true,filter:path=>!path.split('/').some(p=>['build','.build','.build-ios','.gradle','.swiftpm','.DS_Store','local.properties'].includes(p))});
await copyFile('adapters/native-host.js',`${source}/adapters/native-host.js`);
// Restore attribution removed by bundling, including Workers and generated declarations.
for(const file of await files(root)){
  if(!headerFor(file))continue;
  const text=await readFile(file,'utf8'),next=withHeader(text,file);
  if(next!==text)await writeFile(file,next);
}
if(process.argv.includes('--native')){
  execFileSync('swift',['test','--package-path',`${root}/swift`],{stdio:'inherit'});
  execFileSync('./gradlew',['assembleRelease'],{cwd:`${root}/kotlin`,stdio:'inherit'});
  await copyFile(`${root}/kotlin/build/outputs/aar/sense-android-release.aar`,`${root}/kotlin/sense-android-release.aar`);
  for(const path of ['swift/.build','swift/.swiftpm','kotlin/build','kotlin/.gradle'])await rm(`${root}/${path}`,{recursive:true,force:true});
}
async function files(directory){let found=[];for(const e of await readdir(directory,{withFileTypes:true})){const p=`${directory}/${e.name}`;found.push(...(e.isDirectory()?await files(p):[p]));}return found;}
const zip=`sense-local-${version}.zip`;await rm(`${root}/wordpress/${zip}`,{force:true});
execFileSync('zip',['-q','-r',zip,'sense-local'],{cwd:`${root}/wordpress`});
const inventory=[];
for(const file of (await files(root)).sort()){
  const bytes=await readFile(file);inventory.push({path:relative(root,file),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
await writeFile(`${root}/MANIFEST.json`,JSON.stringify({version,createdAt:new Date().toISOString(),engine:'relational-chat-with-content-corpus',independentValidation:false,files:inventory},null,2)+'\n');
await rm(`${root}.zip`,{force:true});execFileSync('zip',['-q','-r',`${root}.zip`,root.split('/').at(-1)],{cwd:dirname(root)});
console.log(`\nDistribution : ${root}.zip\nWordPress : ${root}/wordpress/${zip}`);
