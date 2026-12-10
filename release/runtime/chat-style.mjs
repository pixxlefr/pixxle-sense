/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
const color=value=>typeof value==='string'&&/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value)?value:undefined;
const size=(value,min,max,fallback)=>/^(?:\d+(?:\.\d+)?)$/.test(String(value))?Math.min(max,Math.max(min,Number(value))):fallback;
/** Only bounded numbers and hex colors cross the CSS boundary. */
export function normalizeChatStyle(options={}){
 return {style:['bubbles','plain'].includes(options.chatStyle)?options.chatStyle:'auto',
  variables:{'--sense-bubble-radius':`${size(options.bubbleRadius,0,40,22)}px`,'--sense-message-gap':`${size(options.messageGap,8,40,16)}px`,'--sense-conversation-width':`${size(options.conversationWidth,480,1200,800)}px`,
   '--sense-user-bubble':color(options.userBubbleColor),'--sense-user-text':color(options.userTextColor),
   '--sense-answer-bubble':color(options.answerBubbleColor),'--sense-answer-text':color(options.answerTextColor)}};
}
export const chatStyleCss=`
:host .thread>.message{margin-block:var(--sense-message-gap);max-width:var(--sense-conversation-width)}
:host .thread>.user{margin-left:auto;margin-right:max(0px,calc((100% - var(--sense-conversation-width))/2));max-width:min(85%,var(--sense-conversation-width))}
:host .sense-conversation>form{max-width:var(--sense-conversation-width)}
:host([data-sense-chat-style="bubbles"]) .thread>.message{padding:20px 24px;border:1px solid var(--sense-border);border-radius:var(--sense-bubble-radius);background:var(--sense-answer-bubble,var(--sense-panel));color:var(--sense-answer-text,var(--sense-text));box-shadow:0 3px 14px #00000008}
:host([data-sense-chat-style="bubbles"]) .thread>.user{width:fit-content;padding:12px 18px;border-bottom-right-radius:min(8px,var(--sense-bubble-radius));background:var(--sense-user-bubble,var(--sense-user));color:var(--sense-user-text,var(--sense-text))}
:host([data-sense-chat-style="bubbles"]) .thread>.message:not(.user){border-bottom-left-radius:min(8px,var(--sense-bubble-radius))}
:host([data-sense-chat-style="plain"]) .thread>.message{padding:16px 0;border:0;border-radius:0;background:transparent;box-shadow:none}
:host([data-sense-answer-color]) .thread>.message:not(.user){background:var(--sense-answer-bubble)}
:host .thread>.message:not(.user){color:var(--sense-answer-text,var(--sense-text))}
:host([data-sense-user-color]) .thread>.user{background:var(--sense-user-bubble)}
:host .thread>.user{color:var(--sense-user-text,var(--sense-text))}
:host([data-sense-chat-style="bubbles"]) .thread>.message a{color:inherit;text-decoration:underline;text-underline-offset:3px}
@media(max-width:600px){:host([data-sense-chat-style="bubbles"]) .thread>.message{padding:16px}:host([data-sense-chat-style="bubbles"]) .thread>.user{padding:10px 14px}}
`;
