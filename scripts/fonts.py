"""Optional maintainer build. Requires fonttools, brotli and the Fontsource packages below."""
from pathlib import Path
from sys import argv
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.fontBuilder import FontBuilder
from fontTools.varLib.instancer import instantiateVariableFont
import shutil
root=Path(argv[1])
for name,package,glob,weight in [
 ("PosterDisplay","@fontsource/archivo-black","*-latin-400-normal.woff2",400),
 ("PosterSC","@fontsource-variable/noto-sans-sc","*-wght-normal.woff2",700),
 ("PosterLight","@fontsource-variable/noto-sans-sc","*-wght-normal.woff2",350),
 ("PosterGrotesk","@fontsource-variable/space-grotesk","*-latin-wght-normal.woff2",500),
 ("PosterMono","@fontsource/ibm-plex-mono","*-latin-400-normal.woff2",400),
]:
    if argv[2:] and name not in argv[2:]: continue
    base=root/package
    shutil.copyfile(base/'LICENSE',f'assets/{name}-OFL.txt')
    glyphs={'.notdef':TTGlyphPen(None).glyph()}
    cmap={}
    metrics={'.notdef':(500,0)}
    for file in sorted((base/'files').glob(glob)):
        font=TTFont(file)
        if "fvar" in font:
            instantiateVariableFont(font,{'wght':weight},inplace=True)
        table=font.getGlyphSet()
        for cp,orig in font.getBestCmap().items():
            if cp in cmap: continue
            label=f'u{cp:04X}'
            pen=TTGlyphPen(table)
            from fontTools.pens.recordingPen import DecomposingRecordingPen
            temp=DecomposingRecordingPen(table)
            table[orig].draw(temp)
            temp.replay(pen)
            glyphs[label]=pen.glyph()
            cmap[cp]=label
            metrics[label]=font['hmtx'][orig]
    b=FontBuilder(font['head'].unitsPerEm,isTTF=True)
    b.setupGlyphOrder(list(glyphs))
    b.setupCharacterMap(cmap)
    b.setupGlyf(glyphs)
    b.setupHorizontalMetrics(metrics)
    b.setupHorizontalHeader(ascent=font['hhea'].ascent,descent=font['hhea'].descent)
    b.setupNameTable({'familyName':name,'styleName':'Regular','psName':name,'fullName':name,'version':'Version 1.0','copyright':font['name'].getDebugName(0) or 'See OFL','licenseDescription':'SIL Open Font License, Version 1.1'})
    b.setupOS2()
    b.setupPost()
    b.save(f'assets/{name}.ttf')
    print(name,len(cmap))
