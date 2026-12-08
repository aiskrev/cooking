#!/usr/bin/env python3
"""
Еднократен инструмент: превръща контурите на шрифта Lora (SIL OFL – вече ползван от сайта, public/fonts) в векторни пътища,
за да се чертае watermark БЕЗ зависимост от шрифтове в системата/в контейнера (детерминиран резултат на всяка машина).
Резултатът е src/lib/watermark/glyphs.mjs (генериран файл – комитва се). Не е нужен при сглобяване/изпълнение.

Употреба (изисква: pip install fonttools brotli):
  python tools/image-protection/build-glyphs.py
"""
import json, os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import DecomposingRecordingPen

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FONTS = os.path.join(ROOT, 'public', 'fonts')
WGHT = 500  # лек, но четим „редакторски“ нюанс
fonts = []
for name in ('lora-latin-wght-normal.woff2', 'lora-cyrillic-wght-normal.woff2'):
    f = TTFont(os.path.join(FONTS, name))
    f = instancer.instantiateVariableFont(f, {'wght': WGHT})
    fonts.append(f)
latin, cyr = fonts
upm = latin['head'].unitsPerEm
assert cyr['head'].unitsPerEm == upm

chars = [chr(c) for c in range(0x21, 0x7F)] + [chr(c) for c in range(0x0410, 0x0450)] + ['©', '№', '–', '—', '«', '»', '„', '“', '”', '’', '‘', '·', '×', '…']
out = {}
def glyph(font, ch):
    cmap = font.getBestCmap()
    if ord(ch) not in cmap: return None
    gname = cmap[ord(ch)]
    gs = font.getGlyphSet()
    pen = SVGPathPen(gs, ntos=lambda v: str(int(round(v))))
    # Y се обръща (SVG е надолу), базовата линия е y=0
    gs[gname].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
    return [int(round(font['hmtx'][gname][0])), pen.getCommands()]
for ch in chars:
    g = glyph(cyr if 'Ѐ' <= ch <= 'ӿ' else latin, ch) or glyph(latin, ch) or glyph(cyr, ch)
    if g: out[ch] = g
os2 = latin['OS/2']
space = latin['hmtx'][latin.getBestCmap()[0x20]][0]
meta = {'upm': upm, 'capHeight': os2.sCapHeight, 'xHeight': os2.sxHeight, 'ascent': latin['hhea'].ascent, 'descent': latin['hhea'].descent, 'space': space, 'wght': WGHT}
js = ("// ГЕНЕРИРАН ФАЙЛ – не се редактира на ръка (tools/image-protection/build-glyphs.py).\n"
      "// Контури на Lora (SIL Open Font License 1.1), wght=%d, вече ползван от сайта. Само векторни пътища – без шрифт при изпълнение.\n"
      "export const GLYPH_META = %s;\nexport const GLYPHS = %s;\n") % (WGHT, json.dumps(meta), json.dumps(out, ensure_ascii=False, separators=(',', ':')))
dst = os.path.join(ROOT, 'src', 'lib', 'watermark', 'glyphs.mjs')
open(dst, 'w', encoding='utf-8').write(js)
print('glyphs:', len(out), 'bytes:', len(js.encode('utf-8')), 'meta:', meta)
