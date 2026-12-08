/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Presentation only: never alter the documentary corpus or response engine. */
export function brandingUrl(value, base) {
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u0020\u007f]/u.test(value)) return undefined;
  try {
    const url = new URL(value, base);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}
const color=value=>typeof value==='string'&&/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value)?value:undefined;
const text=(value,fallback)=>typeof value==='string'?value.trim():fallback;
/** Accept a font-family list only, without CSS functions or declarations. */
export function normalizeFontFamily(value) {
  const fallback='system-ui, sans-serif';
  if(typeof value!=='string'||value.length>300)return fallback;
  const families=value.split(',').map(part=>part.trim());
  if(families.some(part=>/^(inherit|initial|unset|revert|revert-layer)$/i.test(part))||!families.length||families.some(part=>! /^(?:[\p{L}\p{N}_-][\p{L}\p{N}_ -]*|"[\p{L}\p{N}_ -]+"|'[\p{L}\p{N}_ -]+')$/u.test(part)))return fallback;
  return families.join(', ');
}
export function normalizeBranding(options={},base) {
  const accent=typeof options.accentColor==='string'&&/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(options.accentColor)?options.accentColor:'#53ddae';
  const hex=accent.slice(1).length===3?accent.slice(1).split('').map(c=>c+c).join(''):accent.slice(1);
  const rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
  const luminance=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  return {
    fontFamily:normalizeFontFamily(options.fontFamily),
    title:text(options.title,'Pixxle Sense · Aide sur cette page')||'Pixxle Sense · Aide sur cette page',
    subtitle:text(options.subtitle,''),logoUrl:brandingUrl(options.logoUrl,base),logoAlt:text(options.logoAlt,''),
    welcomeMessage:text(options.welcomeMessage,'Posez une question sur le contenu de ce site.'),
    placeholder:text(options.placeholder,'Posez votre question…')||'Posez votre question…',
    brandingText:text(options.brandingText,'Pixxle Sense'),
    brandingUrl:brandingUrl(options.brandingUrl,base),showBranding:options.showBranding!==false,
    design:options.design==='glass'?'glass':'modern',backgroundColor:color(options.backgroundColor),textColor:color(options.textColor),
    accentColor:accent,accentText:luminance>.179?'#000000':'#ffffff',theme:options.theme==='light'?'light':'dark'
  };
}
export const brandingCss=`
:host{--sense-bg:#0c1019;--sense-panel:#151c29;--sense-border:#313e55;--sense-text:#ebeff7;--sense-muted:#a1afc5;--sense-link:#9cebd2;--sense-user:#284b4b;--sense-action:#1e283a;--sense-selected:#173532;color:var(--sense-text);color-scheme:dark}
:host([data-sense-theme="light"]){--sense-bg:#fff;--sense-panel:#f3f5f8;--sense-border:#c8d0dd;--sense-text:#172131;--sense-muted:#526075;--sense-link:#16624e;--sense-user:#e0f2ed;--sense-action:#e7ecf3;--sense-selected:#e0f2ed;color-scheme:light}
.shell{background:var(--sense-bg);border-color:var(--sense-border)}
header,.message,input{background:var(--sense-panel);border-color:var(--sense-border)}
small,figcaption{color:var(--sense-muted)}.user{background:var(--sense-user)}
button{background:var(--sense-accent);color:var(--sense-accent-text)}button:disabled{cursor:default;opacity:.6}
a{color:var(--sense-link)}.actions button{background:var(--sense-action);color:var(--sense-text)}
.sense-media img,.sense-media video{background:var(--sense-bg)}
.sense-heading{display:flex;align-items:center;gap:12px;min-width:0}.sense-heading>div{min-width:0}
.sense-logo{width:44px;height:44px;flex:0 0 44px;object-fit:contain;border-radius:8px}
.sense-subtitle{font-size:13px;color:var(--sense-muted);margin:0 0 6px;overflow-wrap:anywhere}
h2{overflow-wrap:anywhere}.notice{display:block}.sense-branding{padding:0 14px 14px;font-size:12px;color:var(--sense-muted)}
.sense-branding{display:flex;align-items:center;justify-content:center;gap:8px 18px;flex-wrap:wrap;line-height:1.5}
.sense-branding a{display:inline;font-size:inherit;margin:0;color:inherit}
.sense-publisher{display:flex!important;align-items:center;gap:10px;min-height:28px;text-decoration:none;border-radius:8px}
.sense-publisher svg{display:block;width:68px;height:auto;max-height:24px;flex-shrink:0;fill:currentColor}
.sense-copyright{font-size:11px;white-space:nowrap;font-weight:600}.sense-publisher:hover{color:var(--sense-text)}
.sense-publisher:focus-visible{outline:2px solid var(--sense-accent);outline-offset:4px}
.sense-clarification-options label{background:var(--sense-bg);border-color:var(--sense-border)}
.sense-clarification-options label:has(input:checked){border-color:var(--sense-accent);background:var(--sense-selected)}
.sense-clarification-options input{accent-color:var(--sense-accent)}
`;

/** Glass degrades to the opaque modern palette when blur is unavailable. */
export const designCss=`
:host([data-sense-design="glass"]){--sense-glass-highlight:#ffffff32;--sense-glass-edge:#ffffff40}
:host([data-sense-design="glass"]) .sense-search,:host([data-sense-design="glass"]) .sense-launch-button{box-shadow:0 12px 36px #0002,inset 0 1px 0 #ffffff80,inset 0 -1px 0 #ffffff18}
:host([data-sense-design="glass"]) .sense-search{border-radius:28px}
:host([data-sense-design="glass"]) button,:host([data-sense-design="glass"]) select,:host([data-sense-design="glass"]) .sense-conversation>form input{border-radius:999px;min-height:44px}
:host([data-sense-design="glass"]) button{padding-inline:18px}
:host([data-sense-design="glass"]) .sense-close,:host([data-sense-design="glass"]) .sense-send{display:inline-grid;place-items:center;flex:0 0 44px;width:44px;height:44px;min-width:44px;padding:0;border-radius:50%;font-size:24px;line-height:1}
:host([data-sense-design="glass"]) .sense-clarification-options label{border-radius:22px}

:host([data-sense-design="glass"]) .sense-dialog{box-shadow:0 24px 90px #0005,inset 0 1px 0 #ffffff70,inset 1px 0 0 #ffffff24,inset 0 -1px 0 #ffffff18}
@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){
 :host([data-sense-design="glass"]){--sense-glass-bg:color-mix(in srgb,var(--sense-bg) 60%,transparent);--sense-glass-panel:color-mix(in srgb,var(--sense-panel) 32%,transparent);--sense-glass-control:color-mix(in srgb,var(--sense-panel) 54%,transparent);--sense-glass-sheen:linear-gradient(135deg,#ffffff12,transparent 38%,#ffffff05 72%,#ffffff0c)}
 :host([data-sense-design="glass"][data-sense-theme="light"]){--sense-glass-bg:color-mix(in srgb,var(--sense-bg) 52%,transparent);--sense-glass-panel:color-mix(in srgb,var(--sense-panel) 26%,transparent);--sense-glass-highlight:#ffffff70;--sense-glass-edge:#ffffff80}
 :host([data-sense-design="glass"]) .sense-dialog,:host([data-sense-design="glass"]) .sense-search,:host([data-sense-design="glass"])>.shell{background:var(--sense-glass-sheen),var(--sense-glass-bg);backdrop-filter:blur(48px) saturate(180%);-webkit-backdrop-filter:blur(48px) saturate(180%);border-color:var(--sense-glass-edge)}
 :host([data-sense-design="glass"]) .sense-dialog .shell{background:transparent}
 :host([data-sense-design="glass"]) .sense-conversation header,:host([data-sense-design="glass"]) .sense-conversation>form{background:linear-gradient(180deg,#ffffff0d,transparent),var(--sense-glass-panel);border-color:var(--sense-glass-highlight)}
 :host([data-sense-design="glass"]) .sense-dialog::backdrop{background:#00000018;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
 :host([data-sense-design="glass"]) .sense-conversation .user{background:color-mix(in srgb,var(--sense-accent) 16%,var(--sense-glass-panel));border:1px solid var(--sense-glass-highlight);box-shadow:inset 0 1px 0 #ffffff50}
 :host([data-sense-design="glass"]) .sense-launch-button{background:linear-gradient(135deg,#ffffff38,transparent 65%),color-mix(in srgb,var(--sense-accent) 72%,transparent);backdrop-filter:blur(32px) saturate(180%);-webkit-backdrop-filter:blur(32px) saturate(180%);border:1px solid var(--sense-glass-edge)}
 :host([data-sense-design="glass"]) .sense-close,:host([data-sense-design="glass"]) .actions button,:host([data-sense-design="glass"]) select,:host([data-sense-design="glass"]) .sense-conversation>form input,:host([data-sense-design="glass"]) .sense-clarification-options label{background:linear-gradient(135deg,#ffffff12,transparent 70%),var(--sense-glass-control);border:1px solid var(--sense-glass-highlight);box-shadow:inset 0 1px 0 #ffffff20}
 :host([data-sense-design="glass"]) .sense-clarification-options label:has(input:checked){background:var(--sense-selected);border-color:var(--sense-accent)}
}
/* One floating composer rather than a full-width band and nested input borders. */
:host([data-sense-design="glass"]) .sense-conversation>form{align-items:center;width:calc(100% - 48px);max-width:900px;margin:12px auto;padding:8px;gap:8px;border:1px solid var(--sense-glass-highlight);border-radius:32px;background:var(--sense-glass-control,var(--sense-panel));box-shadow:0 8px 28px #00000014,inset 0 1px 0 #ffffff28}
:host([data-sense-design="glass"]) .sense-conversation>form:focus-within{border-color:color-mix(in srgb,var(--sense-accent) 50%,var(--sense-border));box-shadow:0 8px 28px #00000014,0 0 0 2px color-mix(in srgb,var(--sense-accent) 12%,transparent)}
:host([data-sense-design="glass"]) .sense-conversation>form input{height:44px;padding:10px 14px;border:0;background:transparent;box-shadow:none;outline:none;font:inherit;color:var(--sense-text)}
:host([data-sense-design="glass"]) .sense-conversation>form input::placeholder{color:var(--sense-muted);opacity:1}
:host([data-sense-design="glass"]) .sense-send{background:var(--sense-accent);color:var(--sense-accent-text);border:1px solid #ffffff20;box-shadow:inset 0 1px 0 #ffffff30}
:host([data-sense-design="glass"]) .sense-send svg{display:block;width:20px;height:20px}
:host([data-sense-design="glass"]) .sense-send:disabled{opacity:.45;cursor:default}
@media(max-width:600px){:host([data-sense-design="glass"]) .sense-conversation>form{width:calc(100% - 24px);margin:10px auto;padding:6px;gap:4px}:host([data-sense-design="glass"]) .sense-conversation>form input{padding-inline:10px}}
@media(prefers-reduced-transparency:reduce){
 :host([data-sense-design="glass"]),:host([data-sense-design="glass"][data-sense-theme="light"]){--sense-glass-bg:var(--sense-bg);--sense-glass-panel:var(--sense-panel);--sense-glass-control:var(--sense-panel);--sense-glass-sheen:linear-gradient(transparent,transparent)}
 :host([data-sense-design="glass"]) .sense-dialog,:host([data-sense-design="glass"]) .sense-search,:host([data-sense-design="glass"])>.shell,:host([data-sense-design="glass"]) .sense-launch-button{backdrop-filter:none;-webkit-backdrop-filter:none}
 :host([data-sense-design="glass"]) .sense-launch-button{background:var(--sense-accent)}
 :host([data-sense-design="glass"]) .sense-dialog::backdrop{backdrop-filter:none;-webkit-backdrop-filter:none;background:#0009}
}
`;
