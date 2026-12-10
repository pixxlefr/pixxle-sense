/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeChatStyle} from './chat-style.mjs';
import {elementOptions,senseAttributes} from './element-options.mjs';
test('chat style bounds numeric controls and rejects CSS injection',()=>{
 const s=normalizeChatStyle({chatStyle:'evil',bubbleRadius:'50px; color:red',messageGap:999,conversationWidth:50,userBubbleColor:'url(https://evil.test)',answerTextColor:'#123'});
 assert.equal(s.style,'auto');assert.equal(s.variables['--sense-bubble-radius'],'22px');assert.equal(s.variables['--sense-message-gap'],'40px');assert.equal(s.variables['--sense-conversation-width'],'480px');assert.equal(s.variables['--sense-user-bubble'],undefined);assert.equal(s.variables['--sense-answer-text'],'#123');
});
test('HTML forwards customization and observes future attribute changes',()=>{
 const attributes={'chat-style':'bubbles','bubble-radius':'0','user-bubble-color':'#333','answer-text-color':'#fff','conversation-width':'960'};
 const options=elementOptions({hasAttribute:k=>k in attributes,getAttribute:k=>attributes[k]??null});
 const s=normalizeChatStyle(options);assert.equal(s.style,'bubbles');assert.equal(s.variables['--sense-bubble-radius'],'0px');assert.equal(s.variables['--sense-user-bubble'],'#333');assert.equal(s.variables['--sense-conversation-width'],'960px');
 for(const a of Object.keys(attributes))assert.ok(senseAttributes.includes(a));
});
