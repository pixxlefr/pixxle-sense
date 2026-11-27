/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
export { SemanticReader } from './semantic/reader';
export { compileKnowledgePack, loadKnowledgePack } from './semantic/knowledge-pack';
export { createConversation, SemanticConversation } from './semantic/conversation';
export type { ConversationEvidence, ConversationResult, ConversationOptions } from './semantic/conversation';
export type { SupportSituation, SupportReasoning, Elapsed } from './semantic/support-situation';
export type { EvidenceSpan, KnowledgeFact, KnowledgePack, KnowledgeValue, Qualifier, SourceArticle, SourceMedia, SourceLink } from './semantic/types';
export { resolveSourceUrl } from './semantic/media';

export { defaultLanguageAdapters } from './semantic/languages';
export type { LanguageAdapter, Messages, Intent } from './semantic/languages';
export { loadSiteIndex } from './semantic/site-index';
export type { SiteIndex, IndexedPage } from './semantic/site-index';
