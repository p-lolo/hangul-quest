"""Write local review artifacts outside the checkout."""
import base64
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from catalog import ROOT, OUT

dest=Path(sys.argv[1]).resolve()
assert not dest.is_relative_to(ROOT.parent)
dest.mkdir(exist_ok=True,parents=True)
data=json.loads((OUT/'manifest.json').read_text())
needed=set(data['scenes'].values())
for item in data['items']:
    for key,f in item['files'].items():
        if key not in ('stand','idle','attack','jump'):
            needed.add(f['path'])
bundled={name:'data:image/webp;base64,'+base64.b64encode((OUT/name).read_bytes()).decode() for name in sorted(needed)}
page=(ROOT/'index.html').read_text()
page=page.replace('<link rel="stylesheet" href="studio.css">','<style>'+(ROOT/'studio.css').read_text()+'</style>')
page=page.replace('<script src="data.js"></script>','<script>window.embedded='+json.dumps(bundled)+';\n'+(ROOT/'data.js').read_text()+'</script>')
page=page.replace('<script src="studio.js"></script>','<script>'+(ROOT/'studio.js').read_text()+'</script>')
(dest/'Collection-Studio.html').write_text(page)
with ZipFile(dest/'Collection-WebP.zip','w',compression=ZIP_DEFLATED) as archive:
    for f in sorted(OUT.iterdir()):archive.write(f,f.name)
with ZipFile(dest/'Collection-Source.zip','w',compression=ZIP_DEFLATED) as archive:
    for folder in [ROOT, ROOT.parent/'docs/collection-studio']:
        for f in sorted(folder.rglob('*')):
            if f.is_file() and '__pycache__' not in f.parts:
                archive.write(f,f.relative_to(ROOT.parent))
for z in ['Collection-WebP.zip','Collection-Source.zip']:
    with ZipFile(dest/z) as archive:
        assert archive.testzip() is None
        print(z,len(archive.namelist()),(dest/z).stat().st_size)
print('Embedded WebP count',len(needed),'HTML bytes',len(page.encode()))
