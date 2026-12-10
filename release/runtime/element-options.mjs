/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Declarative configuration is text, never executable code or HTML. */
export function elementOptions(element) {
  const options={trigger:element.getAttribute('appearance')==='button'?'button':'search',responseMode:element.getAttribute('response-mode')==='instant'?'instant':'word'};
  const attributes={'chat-style':'chatStyle','bubble-radius':'bubbleRadius','message-gap':'messageGap','conversation-width':'conversationWidth','user-bubble-color':'userBubbleColor','user-text-color':'userTextColor','answer-bubble-color':'answerBubbleColor','answer-text-color':'answerTextColor','font-family':'fontFamily','lang':'language','index':'indexUrl','root':'rootSelector','title':'title','subtitle':'subtitle','logo':'logoUrl','logo-alt':'logoAlt','welcome':'welcomeMessage','placeholder':'placeholder','button-label':'buttonLabel','design':'design','background':'backgroundColor','color':'textColor','accent':'accentColor','theme':'theme','brand':'brandingText','brand-url':'brandingUrl','subject':'subject'};
  for(const [attribute,key] of Object.entries(attributes))if(element.hasAttribute(attribute))options[key]=element.getAttribute(attribute);
  if(element.hasAttribute('branding'))options.showBranding=!['false','0','off','no'].includes(element.getAttribute('branding').trim().toLowerCase());
  return options;
}
export const senseAttributes=['chat-style','bubble-radius','message-gap','conversation-width','user-bubble-color','user-text-color','answer-bubble-color','answer-text-color','font-family','lang','design','background','color','appearance','response-mode','index','root','title','subtitle','logo','logo-alt','welcome','placeholder','button-label','accent','theme','brand','brand-url','subject','branding'];
