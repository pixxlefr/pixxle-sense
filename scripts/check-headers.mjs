/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {headerFor,withHeader} from './source-header.mjs';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const ignored=new Set(['.git','node_modules','releases','dist','build','.build','.build-ios','.gradle','.swiftpm']);
const fix=process.argv.includes('--write');
let checked=0,changed=0;
async function scan(directory) {
  for (const entry of await readdir(directory,{withFileTypes:true})) {
    if (ignored.has(entry.name)||entry.isSymbolicLink()) continue;
    const path=resolve(directory,entry.name);
    if (entry.isDirectory()) {await scan(path);continue;}
    if (!entry.isFile()||!headerFor(path)) continue;
    checked++;
    const text=await readFile(path,'utf8'),next=withHeader(text,path);
    if (next===text) continue;
    changed++;
    if (fix) await writeFile(path,next);
    else console.error(`Missing Pixxle header: ${relative(root,path)}`);
  }
}
await scan(root);
console.log(`${checked} maintained code/configuration files checked; ${changed} ${fix?'updated':'missing headers'}.`);
if(changed&&!fix)process.exitCode=1;
