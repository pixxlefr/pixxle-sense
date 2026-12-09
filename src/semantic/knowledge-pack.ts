/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import {validLink} from './links';
import { SemanticReader } from './reader';
import type { KnowledgePack, SourceArticle } from './types';
import { markdownMedia, validMedia } from './media';

const validHeadingPath=(article:SourceArticle)=>article.headingPath===undefined||(Array.isArray(article.headingPath)&&article.headingPath.length>0&&article.headingPath.length<=7&&article.headingPath.every(h=>typeof h==='string'&&h.length>0&&h.length<=500)&&article.text.startsWith(`# ${article.headingPath.join(' — ')}\n`));

/** Compile ordinary articles into a portable corpus artifact. No runtime, DOM or network dependency. */
export function compileKnowledgePack(articles: SourceArticle[], language = 'fr'): KnowledgePack {
  const reader = new SemanticReader();
  const facts = reader.read(articles);
  const sentenceCount = articles.reduce((count, article) => count + (article.text.match(/[^\n.!?]+(?:[.!?]+|$)/g) ?? []).filter(s => s.trim()).length, 0);
  return {
    format: 'sense-knowledge-pack/1',
    language,
    articles: articles.map(article => {
      if(!validHeadingPath(article))throw new Error(`Invalid section headings: ${article.id}`);
      for(const link of article.links??[])if(!validLink(link,article))throw new Error(`Invalid link evidence: ${article.id}`);
      const media = [...(article.media ?? []),...markdownMedia(article)];
      for (const item of media) if (!validMedia(item,article)) throw new Error(`Invalid media evidence: ${article.id}`);
      return {...article,...(media.length?{media}:{} )};
    }),
    facts,
    coverage: { articles: articles.length, sentences: sentenceCount, extractedFacts: facts.length },
  };
}

/** Validate pack shape and provenance before a host application loads it. */
export function loadKnowledgePack(value: unknown): KnowledgePack {
  if (!value || typeof value !== 'object') throw new Error('Invalid SENSE knowledge pack.');
  const pack = value as Partial<KnowledgePack>;
  if (pack.format !== 'sense-knowledge-pack/1' || !Array.isArray(pack.articles) || !Array.isArray(pack.facts)) {
    throw new Error('Unsupported or malformed SENSE knowledge pack.');
  }
  if(typeof pack.language!=='string'||!pack.coverage)throw new Error('Missing knowledge pack metadata.');
  const ids=new Set<string>();
  for(const article of pack.articles){
    if(!article||typeof article.id!=='string'||!article.id||typeof article.text!=='string'||ids.has(article.id)
      ||(article.media!==undefined&&!Array.isArray(article.media))||(article.links!==undefined&&!Array.isArray(article.links)))throw new Error('Invalid or duplicate source article.');
    if(!validHeadingPath(article))throw new Error(`Invalid section headings: ${article.id}`);
    ids.add(article.id);
  }
  const articleIds = new Set(pack.articles.map(article => article.id));
  for (const article of pack.articles) {
    for(const link of article.links??[])if(!validLink(link,article))throw new Error(`Invalid link evidence: ${article.id}`);
    for (const media of article.media ?? []) if (!validMedia(media,article)) throw new Error(`Invalid media evidence: ${article.id}`);
  }
  for (const fact of pack.facts) {
    if(!fact||!fact.evidence||!Number.isInteger(fact.evidence.start)||!Number.isInteger(fact.evidence.end)
      ||fact.evidence.start<0||fact.evidence.end<=fact.evidence.start||typeof fact.evidence.quote!=='string')throw new Error('Invalid fact evidence.');
    const article = pack.articles.find(item => item.id === fact.evidence?.source);
    if (!article || article.text.slice(fact.evidence.start, fact.evidence.end) !== fact.evidence.quote) {
      throw new Error(`Knowledge pack contains evidence that does not match its source: ${fact.evidence?.source ?? 'unknown'}`);
    }
    if (!articleIds.has(fact.evidence.source)) throw new Error('Knowledge pack references an unknown article.');
  }
  return pack as KnowledgePack;
}
