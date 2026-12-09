/*!
 * Pixxle Sense by the Pixxle Developer team
 * Pixxle SAS - France
 * SPDX-License-Identifier: Apache-2.0
 */
import type { SourceArticle, SourceMedia } from './types';

/** No executable URLs or embedded credentials in portable source references. */
export function resolveSourceUrl(value: string, base?: string): string | undefined {
  try {
    const url = base ? new URL(value, base) : new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return;
    return url.href;
  } catch { return; }
}

/** Rebuild provider URLs from validated IDs; never embed arbitrary source HTML. */
export function videoPlayerUrl(value: string): string | undefined {
  const resolved=resolveSourceUrl(value);if(!resolved)return;
  const url=new URL(resolved),host=url.hostname;
  if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com','youtu.be'].includes(host)){
    const id=host==='youtu.be'?url.pathname.slice(1):url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)$/)?.[1];
    if(id&&/^[\w-]{11}$/.test(id))return `https://www.youtube-nocookie.com/embed/${id}?playsinline=1`;
  }
  if(['vimeo.com','www.vimeo.com','player.vimeo.com'].includes(host)){
    const match=url.pathname.match(host==='player.vimeo.com'?/^\/video\/(\d+)\/?$/:/^\/(\d+)(?:\/([a-f\d]+))?\/?$/i);
    if(match){
      const player=new URL(`https://player.vimeo.com/video/${match[1]}`),hash=match[2]??url.searchParams.get('h');
      if(hash&&/^[a-f\d]+$/i.test(hash))player.searchParams.set('h',hash);
      return player.href;
    }
  }
  // Dailymotion requires the publisher's Player ID. Do not invent one for share links.
  if(host==='geo.dailymotion.com'){
    const player=url.pathname.match(/^\/player\/([a-z\d]+)\.html$/i)?.[1],video=url.searchParams.get('video');
    if(player&&video&&/^[a-z\d]+$/i.test(video))return `https://geo.dailymotion.com/player/${player}.html?video=${video}`;
  }
  if(['loom.com','www.loom.com'].includes(host)){
    const id=url.pathname.match(/^\/(?:share|embed)\/([a-f\d]{32})\/?$/i)?.[1];
    if(id)return `https://www.loom.com/embed/${id}`;
  }
  if(['fast.wistia.net','fast.wistia.com','wistia.com'].includes(host)){
    const id=url.pathname.match(/^\/(?:embed\/iframe|medias)\/([a-z\d]{10})\/?$/i)?.[1];
    if(id)return `https://fast.wistia.net/embed/iframe/${id}`;
  }
}

export function validMedia(media: SourceMedia, article: SourceArticle): boolean {
  return Boolean(media && ['image','video'].includes(media.kind) && typeof media.title === 'string'
    && (media.language === undefined || (typeof media.language === 'string' && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(media.language)))
    && (media.playback === undefined || media.playback === 'native' || (media.kind === 'video' && media.playback === 'external'))
    && (media.targetUrl===undefined || resolveSourceUrl(media.targetUrl)===media.targetUrl)
    && resolveSourceUrl(media.url) === media.url && media.evidence
    && media.evidence.source === article.id && Number.isInteger(media.evidence.start)
    && Number.isInteger(media.evidence.end) && media.evidence.start >= 0
    && media.evidence.end > media.evidence.start && media.evidence.quote.trim()
    && article.text.slice(media.evidence.start,media.evidence.end) === media.evidence.quote);
}

/** Adjacent Markdown media illustrate the preceding paragraph, with its exact offsets. */
export function markdownMedia(article: SourceArticle): SourceMedia[] {
  const result: SourceMedia[] = [];
  let previous: {quote:string;start:number} | undefined;
  for (const match of article.text.matchAll(/[^\n]+/g)) {
    const line = match[0].trim(), start = match.index! + match[0].indexOf(line);
    const image = line.match(/^!\[([^\]]*)\]\(([^\s)]+)\)$/u);
    const video = line.match(/^\[(?:Vidéo|Video)\s*:\s*([^\]]+)\]\(([^\s)]+)\)$/iu);
    const media = image ?? video;
    if (media) {
      const url = resolveSourceUrl(media[2],article.url);
      if (url && previous) result.push({kind:image?'image':'video',url,title:media[1],...(image?{alt:media[1]}:{}),
        evidence:{source:article.id,start:previous.start,end:previous.start+previous.quote.length,quote:previous.quote}});
    } else if (/^[#>]/u.test(line)) previous = undefined;
    else previous = {quote:line,start};
  }
  return result;
}
