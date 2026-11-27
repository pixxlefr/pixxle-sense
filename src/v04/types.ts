/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
export type Property = 'workspace_limit'|'collaborators_per_workspace'|'aggregate_collaborators'|'storage_limit'|'public_sharing'|'printer_compatibility'|'printability'|'range_estimate'|'registration'|'pricing'|'rationale'|'general';
export type QuestionFrame = { raw:string; subject:string; properties:Property[]; quantity?:number; spaceCount?:number; quantifier?:'all'|'at_least'|'exact'; followUp:boolean; unresolved:boolean };
export type Proposition = { subject:string; property:Property; value:number|string|boolean; unit?:string; qualifier?:string; source:string; quote:string; confidence:'explicit'|'inferred' };
export type Match = { property:Property; state:'supported'|'contradicted'|'insufficient'|'conflicting'; evidence:Proposition[]; reasoning?:string };
export type V04Result = { frame:QuestionFrame; matches:Match[]; answer:string; status:'answered'|'partial'|'unknown'|'clarification'; citations:string[]; conversationState:ConversationState };
export type ConversationState = { subject?:string; goal?:string; entities:Record<string,string|number>; alreadyExplained:Property[]; pending:Property[]; lastAnswerKey?:string };
