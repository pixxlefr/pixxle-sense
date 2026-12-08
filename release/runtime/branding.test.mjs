/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeBranding,brandingUrl,normalizeFontFamily} from './branding.mjs';
const base='https://help.example.test/aide/';
test('branding rejects executable URLs, credentials and CSS injection',()=>{
 for(const value of ['javascript:alert(1)','data:image/svg+xml,<svg/>','https://user:password@example.test/logo.png','\nhttps://example.test/logo.png','https://example.test/a b.png'])assert.equal(brandingUrl(value,base),undefined,value);
 assert.equal(brandingUrl('/logo.svg',base),'https://help.example.test/logo.svg');
 assert.equal(brandingUrl('https://cdn.example.test/logo.svg',base),'https://cdn.example.test/logo.svg');
 const config=normalizeBranding({accentColor:'red; background:url(https://other.test)',theme:'other',logoUrl:'javascript:alert(1)'},base);
 assert.equal(config.accentColor,'#53ddae');assert.equal(config.theme,'dark');assert.equal(config.logoUrl,undefined);
});
test('branding defaults remain local and support explicit removal and accessible button text',()=>{
 const defaults=normalizeBranding({},base);assert.equal(defaults.brandingText,'Pixxle Sense');assert.equal(defaults.brandingUrl,undefined);assert.equal(defaults.showBranding,true);
 assert.equal(normalizeBranding({showBranding:false},base).showBranding,false);
 assert.equal(normalizeBranding({brandingText:''},base).brandingText,'');
 assert.equal(normalizeBranding({accentColor:'#000'},base).accentText,'#ffffff');
 assert.equal(normalizeBranding({accentColor:'#fff'},base).accentText,'#000000');
});

test('design and colors reject arbitrary CSS while preserving preset defaults',()=>{
 const valid=normalizeBranding({design:'glass',backgroundColor:'#fff',textColor:'#123456',theme:'light'},base);
 assert.equal(valid.design,'glass');assert.equal(valid.backgroundColor,'#fff');assert.equal(valid.textColor,'#123456');
 const bad=normalizeBranding({design:'unknown',backgroundColor:'url(https://evil.test)',textColor:'red;display:none'},base);
 assert.equal(bad.design,'modern');assert.equal(bad.backgroundColor,undefined);assert.equal(bad.textColor,undefined);
});

test('font families accept explicit stacks and reject CSS injection and inherited values',()=>{
 for(const value of ['Nunito, sans-serif','"Open Sans", Arial, sans-serif',"'Nunito Sans', sans-serif"])assert.equal(normalizeFontFamily(value),value);
 for(const value of ['', 'inherit', 'initial', 'unset', 'revert', 'Arial; color:red', 'var(--site-font)', 'url(https://evil.test)', '"Nunito', 'Arial,,serif']) {
  assert.equal(normalizeFontFamily(value),'system-ui, sans-serif',value);
 }
 assert.equal(normalizeBranding({fontFamily:'Nunito, sans-serif'},base).fontFamily,'Nunito, sans-serif');
});
