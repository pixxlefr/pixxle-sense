/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {elementOptions,senseAttributes} from './element-options.mjs';
const element=attributes=>({hasAttribute:key=>key in attributes,getAttribute:key=>attributes[key]??null});
test('HTML integration accepts only explicit attributes and preserves literal text',()=>{
  const options=elementOptions(element({'appearance':'button','button-label':'Aide','index':'/data/index.json','title':'<img onerror=evil()>','response-mode':'instant','branding':'false','onclick':'evil()'}));
  assert.equal(options.trigger,'button');assert.equal(options.responseMode,'instant');assert.equal(options.buttonLabel,'Aide');assert.equal(options.title,'<img onerror=evil()>');assert.equal(options.showBranding,false);assert.equal(options.onclick,undefined);
});
test('unknown appearance and response mode use search and word defaults',()=>{
  assert.deepEqual(elementOptions(element({'appearance':'unknown','response-mode':'unknown'})),{trigger:'search',responseMode:'word'});
});

test('declarative design and palette are forwarded for validated normalization',()=>{
 const options=elementOptions(element({design:'glass',background:'#fff',color:'#123',accent:'#789',theme:'light'}));
 assert.equal(options.design,'glass');assert.equal(options.backgroundColor,'#fff');assert.equal(options.textColor,'#123');assert.equal(options.accentColor,'#789');assert.equal(options.theme,'light');
});

test('HTML font family is an explicit observed option',()=>{
 assert.equal(elementOptions(element({'font-family':'Nunito, sans-serif'})).fontFamily,'Nunito, sans-serif');
 assert.ok(senseAttributes.includes('font-family'));
});
