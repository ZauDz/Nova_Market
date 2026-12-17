import pymupdf, sys, zipfile, re, os
pdf = r'..\Entrega_Semana6\AP6_Diaz_Zaury.pdf'
d = pymupdf.open(pdf)
print('pages', len(d))
for i, pg in enumerate(d):
    t = pg.get_text()
    if 'Video de funcionamiento' in t or 'Enlace del video' in t or 'Contenido' in t[:200]:
        print('--- page', i + 1, '---')
        print(t[:1400])
    links = [l for l in pg.get_links() if l.get('uri')]
    for l in links:
        if 'jsdelivr' in l['uri'] or 'Video' in l['uri']:
            print('LINK p', i + 1, l['uri'], l['from'])
z = zipfile.ZipFile(r'..\Entrega_Semana6\AP6_Diaz_Zaury.docx')
x = z.read('word/_rels/document.xml.rels').decode()
for m in re.finditer(r'Target="(http[^"]+)"', x):
    if 'Video' in m.group(1) or 'jsdelivr' in m.group(1) or 'PENDIENTE' in m.group(1):
        print('REL', m.group(1))
doc = z.read('word/document.xml').decode()
print('PENDIENTE en docx:', 'PENDIENTE' in doc)
outdir = sys.argv[1] if len(sys.argv) > 1 else None
if outdir:
    os.makedirs(outdir, exist_ok=True)
    for i, pg in enumerate(d):
        if 'Enlace del video' in pg.get_text():
            pg.get_pixmap(dpi=100).save(os.path.join(outdir, 'video.png'))
        if i in (0, 1, 2):
            pg.get_pixmap(dpi=80).save(os.path.join(outdir, f'p{i+1}.png'))
