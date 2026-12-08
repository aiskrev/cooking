// Метаданни за обработката и правата, вградени в публичната производна (XMP). Нужни, за да НЕ се налага да „гадаем“ по пиксели
// дали файлът е със знак, и като декларация за произход. Не са защита (лесно се премахват) – защитата е знакът в пикселите.
import { WATERMARK_VERSION, PIPELINE_VERSION } from './config.mjs';

const NS = 'https://recipes.ai-commercestudio.com/ns/image-protection/1.0/';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** meta: { assetId, sourceSha256, identity, params, width, height, format, rights } */
export function buildXmp(meta) {
  const p = meta.params;
  const attrs = {
    'acs:watermarkVersion': WATERMARK_VERSION,
    'acs:pipelineVersion': PIPELINE_VERSION,
    'acs:watermarkApplied': p.enabled ? 'true' : 'false',
    'acs:variant': p.variant,
    'acs:role': p.role,
    'acs:identity': meta.identity,
    'acs:sourceSha256': meta.sourceSha256,
    'acs:outputWidth': String(meta.width),
    'acs:outputHeight': String(meta.height),
    'acs:format': meta.format,
    ...(meta.assetId ? { 'acs:assetId': meta.assetId } : {}),
  };
  const body = Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ');
  // Права: само ако носителят е изрично зададен. Никога не се измисля.
  const rights = meta.rights
    ? `<dc:rights><rdf:Alt><rdf:li xml:lang="x-default">${esc(meta.rights)}. All rights reserved.</rdf:li></rdf:Alt></dc:rights><xmpRights:Marked>True</xmpRights:Marked>`
    : '';
  return `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:acs="${NS}" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" ${body}>${rights}</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
}

/** Чете нашите полета от XMP буфер/низ (за проверки и тестове). Връща null, ако няма. */
export function parseXmp(buf) {
  if (!buf) return null;
  const s = Buffer.isBuffer(buf) ? buf.toString('utf8') : String(buf);
  const out = {};
  for (const m of s.matchAll(/acs:(\w+)="([^"]*)"/g)) out[m[1]] = m[2];
  return Object.keys(out).length ? out : null;
}
