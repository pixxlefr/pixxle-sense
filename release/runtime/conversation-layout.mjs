/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
/** Keep inherited site typography from centering or compressing the conversation. */
export const conversationLayoutCss=`
:host{text-align:start;line-height:1.5;letter-spacing:normal;text-transform:none;white-space:normal}
.shell{text-align:start;font-weight:400;letter-spacing:normal}
button,input,select{font-family:inherit;line-height:1.4}
.sense-conversation header{padding:22px 84px 18px 28px;text-align:start}
.sense-conversation header h2{font-size:20px;line-height:1.3}
.sense-conversation header>small{display:block;margin-top:8px;font-size:12px}
.sense-conversation .thread{padding:24px clamp(16px,4vw,56px) 36px;scroll-padding-block:24px;overscroll-behavior:contain}
.sense-conversation .message{font-size:16px;line-height:1.75;text-align:start}
.sense-dialog .thread>.message{max-width:800px;margin-block:16px}
.sense-dialog .thread>.user{max-width:min(85%,800px);margin-left:auto;margin-right:max(0px,calc((100% - 800px)/2));font-size:15px}
.sense-answer h3{font-size:21px;line-height:1.4;margin-bottom:20px}
.sense-answer ol,.sense-answer ul{padding-inline-start:28px;padding-inline-end:0}
.sense-answer li{padding-inline-start:8px;margin-bottom:14px}
.message>a{font-size:12px;line-height:1.6;overflow-wrap:anywhere;width:fit-content}
.sense-conversation .sense-media{width:100%;max-width:520px;margin:24px 0;text-align:start}
.sense-media iframe{max-width:100%}.sense-media figcaption{margin-top:8px;line-height:1.5}
.sense-conversation>form{width:calc(100% - 48px);max-width:800px;margin:12px auto;padding:8px;gap:8px;border:1px solid var(--sense-border);border-radius:24px}
.sense-conversation>form input{font-size:16px}
.sense-conversation .actions{width:100%;max-width:856px;margin-inline:auto;padding:0 28px 12px;align-items:center;gap:8px 12px}
.sense-conversation .actions button,.sense-conversation select{font-size:12px}
.sense-conversation .notice{text-align:center;font-size:11px;padding-bottom:8px}
.sense-conversation .sense-branding{padding-bottom:12px}
:host([data-sense-design="glass"]) .sense-conversation .message:not(.user){padding:24px;border:1px solid var(--sense-border);border-radius:20px;background:var(--sense-panel)}
@supports (background:color-mix(in srgb,white,transparent)){
 :host([data-sense-design="glass"]) .sense-conversation .message:not(.user){background:color-mix(in srgb,var(--sense-bg) 90%,transparent);border-color:color-mix(in srgb,var(--sense-border) 60%,transparent)}
}
:host([data-sense-design="glass"]) .sense-conversation>form{max-width:800px}
@media(max-width:600px){
 .sense-conversation header{padding:16px 70px 14px 18px}
 .sense-conversation header h2{font-size:18px}
 .sense-conversation .thread{padding:12px 12px 24px}
 .sense-conversation .message{font-size:16px}
 :host([data-sense-design="glass"]) .sense-conversation .message:not(.user){padding:18px;border-radius:16px}
 .sense-answer h3{font-size:19px}
 .sense-conversation>form{width:calc(100% - 24px)}
 .sense-conversation .actions{padding-inline:12px;gap:6px}
 .sense-response-mode{margin-left:0}
}
@media(max-height:520px){.sense-conversation header{padding-block:10px}.sense-conversation .actions{padding-bottom:6px}}
@media(prefers-reduced-transparency:reduce){:host([data-sense-design="glass"]) .sense-conversation .message:not(.user){background:var(--sense-bg)}}
`;
