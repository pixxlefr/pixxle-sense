/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Declarative configuration is text, never executable code or HTML. */
export function elementOptions(element) {
  const options={trigger:element.getAttribute('appearance')==='button'?'button':'search',responseMode:element.getAttribute('response-mode')==='instant'?'instant':'word'};
  const attributes={'font-family':'fontFamily','lang':'language','index':'indexUrl','root':'rootSelector','title':'title','subtitle':'subtitle','logo':'logoUrl','logo-alt':'logoAlt','welcome':'welcomeMessage','placeholder':'placeholder','button-label':'buttonLabel','design':'design','background':'backgroundColor','color':'textColor','accent':'accentColor','theme':'theme','brand':'brandingText','brand-url':'brandingUrl','subject':'subject'};
  for(const [attribute,key] of Object.entries(attributes))if(element.hasAttribute(attribute))options[key]=element.getAttribute(attribute);
  if(element.hasAttribute('branding'))options.showBranding=!['false','0','off','no'].includes(element.getAttribute('branding').trim().toLowerCase());
  return options;
}
export const senseAttributes=['font-family','lang','design','background','color','appearance','response-mode','index','root','title','subtitle','logo','logo-alt','welcome','placeholder','button-label','accent','theme','brand','brand-url','subject','branding'];
