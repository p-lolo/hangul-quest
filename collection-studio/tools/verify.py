"""Check the shipping folder and generate reproducible visual inspection sheets."""
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from catalog import ROOT, OUT

dest=ROOT.parent/'docs/collection-studio'
dest.mkdir(exist_ok=True)
manifest=json.loads((OUT/'manifest.json').read_text())
items=manifest['items']
table={i['id']:i for i in items}
assert len(items)==len(table)==102
groups={g:[i for i in items if i['group']==g] for g in ['wear','head','fx','room','pet','cut']}
wear,head,fx,room,pet,cut=groups.values()
assert [len(v) for v in groups.values()]==[24,20,12,30,10,6]
def fetch(i,key):
    return Image.open(OUT/i['files'][key]['path']).convert('RGBA')
def board(w,h,cols,num):
    return Image.new('RGB',(w*cols,h*((num+cols-1)//cols)),'#131832')
def put(sheet,im,n,cols,w,h,label=''):
    im.thumbnail((w-5,h-(20 if label else 3)),Image.Resampling.LANCZOS)
    x=n%cols*w
    y=n//cols*h
    sheet.paste(im,(x+(w-im.width)//2,y+(h-im.height)//2-(8 if label else 0)),im)
    if label:
        ImageDraw.Draw(sheet).text((x+w//2,y+h-10),label,fill='#ffdfac',anchor='mm')
hashes={}
thumbs=board(112,125,10,len(items))
paths=set(manifest['scenes'].values())|set(manifest['sheets'].values())
for n,i in enumerate(items):
    assert set(i['compat'])<=table.keys()
    for key in ('cut','effect','pair'):
        if key in i: assert i[key] in table
    for key,f in i['files'].items():
        name=f['path']
        assert name not in paths
        paths.add(name)
        im=fetch(i,key)
        assert list(im.size)==f['size']
        a=im.getchannel('A')
        assert a.getextrema()[0]==0 and a.getextrema()[1]>150,name
        x,y=f['grid']
        assert len(f['order'])==len(f['ms'])==x*y
        assert im.width%x==im.height%y==0
        if key=='motion':
            assert (x,y)==(3,2)
            assert len({im.crop((k%3*512,k//3*512,k%3*512+512,k//3*512+512)).tobytes() for k in range(6)})==6
        digest=hashlib.sha256(im.tobytes()).hexdigest()
        assert digest not in hashes,(name,hashes.get(digest))
        hashes[digest]=name
    put(thumbs,fetch(i,'icon'),n,10,112,125,i['id'])
thumbs.save(dest/'contact.webp',quality=92)
assert paths=={p.name for p in OUT.glob('*.webp')}
for k,path in manifest['sheets'].items():
    with Image.open(OUT/path) as im:
        assert im.size==((1536,512) if k.startswith('looks') else (1254,1254))
        assert im.mode=='RGBA'
        im.load()
for name in manifest['scenes'].values():
    Image.open(OUT/name).load()
grid=board(84,108,20,480)
battle=board(140,140,12,72)
sample=board(418,512,4,8)
bounds=[]
for row,i in enumerate(wear):
    assert i['sheets']['columns']==[0,1,2,1,0,2]
    for p,key in enumerate(['stand','idle','attack','jump']):
        im=fetch(i,key+'-body')
        im.alpha_composite(fetch(i,key+'-base'))
        assert im.getchannel('A').tobytes()==fetch(i,key).getchannel('A').tobytes()
        if p: put(battle,im.copy(),row*3+p-1,12,140,140)
        for col,h in enumerate(head):
            x,y,d=i['mounts'][key]
            dx,dy,mw,mh=h['mount']
            part=fetch(h,'part')
            ratio=min(d*mw/part.width,d*mh/part.height,(y+d*dy-h['paddingTop'])/part.height)
            w,ht=round(part.width*ratio),round(part.height*ratio)
            left,top=round(x+dx*d-w/2),round(y+dy*d-ht)
            if min(left,top,im.width-left-w,im.height-top-ht)<0:
                bounds.append((i['id'],key,h['id'],top))
            if not p or (row,col) in [(0,12),(23,18)]:
                combo=im.copy()
                combo.alpha_composite(part.resize((w,ht),Image.Resampling.LANCZOS),(left,top))
                if (row,col) in [(0,12),(23,18)]:
                    put(sample,combo.copy(),(0 if row==0 else 4)+p,4,418,512)
                if not p: put(grid,combo,row*20+col,20,84,108)
for f,im in [('pairs',grid),('battle',battle),('sample',sample)]:
    im.save(dest/(f+'.webp'),quality=90)
assert not bounds, bounds[:5]
print(len(bounds),'outside',bounds[:4])
print(len(hashes),'unique',len(paths),'files',sum(f.stat().st_size for f in OUT.iterdir()),'bytes')
for i in cut:
    for key in ('trail','portrait'):
        x,y,w,h=i['titleBox']
        assert not fetch(i,key).crop((x,y,x+w,y+h)).getbbox(),(i['id'],key)

# Keep the source ZIP independently usable and the product tree untouched.
import subprocess
assert (ROOT/'data.js').read_text()=='const studio='+json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n'
for item in items:
    assert (ROOT/item['source']).is_file()
    if item.get('portraitSource'):assert (ROOT/item['portraitSource']).is_file()
    if item['group']=='wear' and item['rarity'] in ('SSR','UR'):
        assert item['effect'] in table
        assert item['illustration'] in table or item['illustration'] in item['files']
        if item['rarity']=='UR':
            assert item['cut'] in table and all(p in item['files'] and ms>0 for p,ms in item['action'])
if (ROOT.parent/'.git').exists():
    def git(*args):
        return subprocess.check_output(['git',*args],cwd=ROOT.parent,text=True).splitlines()
    changed=git('diff','--name-only','f184f70563533147049b68322ca2a0bb8051718e')
    changed+=git('ls-files','--others','--exclude-standard')
    assert all(name.startswith(('collection-studio/','docs/collection-studio/')) for name in changed)
    print('Scope OK:',len(set(changed)),'changed files')
    assert (ROOT/'art/attic.webp').read_bytes()==(ROOT.parent/'src/chronicle/room.webp').read_bytes()
print('OK: 102 IDs, alpha, dimensions, frame count, layers, title safe areas, 1920 mounts, sources and runtime references')
