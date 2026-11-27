/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {extname} from 'node:path';

export const attribution = [
  'Pixxle Sense by the Pixxle Developer team',
  'Pixxle SAS - France',
  'SPDX-License-Identifier: Apache-2.0'
];
const block = new Set(['.js','.mjs','.cjs','.ts','.tsx','.jsx','.swift','.kt','.kts','.php','.css','.scss','.c','.cpp','.h','.hpp','.java','.cs','.go','.rs']);
const hash = new Set(['.sh','.py','.rb','.yml','.yaml','.pro','.properties']);
const xml = new Set(['.xml','.svg','.html','.htm']);

export function headerFor(path) {
  const normalized = path.replaceAll('\\','/');
  // Preserve upstream Gradle wrapper files and their original attribution.
  if (/(^|\/)(gradlew(?:\.bat)?|gradle\/wrapper\/[^/]+)$/.test(normalized)) return undefined;
  const extension = extname(path);
  if (block.has(extension)) return `/*!\n${attribution.map(line=>` * ${line}`).join('\n')}\n */\n`;
  if (hash.has(extension)) return attribution.map(line=>`# ${line}`).join('\n')+'\n';
  if (xml.has(extension)) return `<!--\n${attribution.map(line=>`  ${line}`).join('\n')}\n-->\n`;
}

function leadingDirective(text,path) {
  // These declarations must remain before the attribution comment.
  const expressions = [ /^#![^\n]*(?:\n|$)/, /^<\?xml[^>]*\?>\s*\n?/, /^<!doctype[^>]*>\s*\n?/i ];
  if (extname(path)==='.swift') expressions.push(/^\/\/ swift-tools-version:[^\n]*(?:\n|$)/);
  if (extname(path)==='.php') expressions.push(/^<\?php\s*\n?/);
  return expressions.map(pattern=>text.match(pattern)?.[0]).find(Boolean)??'';
}

export function withHeader(text,path) {
  const header=headerFor(path);
  if (!header) return text;
  const prefix=leadingDirective(text,path);
  const rest=text.slice(prefix.length);
  if (rest.startsWith(header)) return text;
  return prefix+(prefix&&!prefix.endsWith('\n')?'\n':'')+header+rest;
}
