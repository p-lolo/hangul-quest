"""Build all runtime files offline. Run from anywhere with python tools/export.py."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from catalog import ART, ROOT, OUT, groups
from sprite import blank, fit, place, cells, avatar, atlas, landmarks, split
from spells import spell, times

OUT.mkdir(exist_ok=True)
wear, head, fx, room, pet, cut = groups.values()
cast=[0,2,6,10,12,17]
signature={0:0,2:8,6:2,8:6,10:1,12:3,17:4}
poses=['stand','idle','attack','jump']
allwear=[i['id'] for i in wear]

def save(im,name,quality=91,exact=False):
    im.save(OUT/(name+'.webp'),quality=quality,method=2 if exact else 4,lossless=exact)
    return name+'.webp'

def add(i,key,im,point,z,cols=1,rows=1,order=None,ms=None,exact=False):
    path=save(im,i['id']+'-'+key,exact=exact)
    i.setdefault('files',{})[key]=dict(path=path,size=im.size,pivot=point,z=z,
        grid=[cols,rows],order=order or [key],ms=ms or [0])
    return path

def icon(i,im):
    tile=fit(im.crop(im.getbbox()),142,142)
    add(i,'icon',place(tile,(160,160),80,80+tile.height/2),[80,80],0)

def source(i,master,who,rule,compatible=None):
    i.update(source=master,target=who,compat=allwear if compatible is None else compatible,
             limit=rule,rights='原作・提供資料参照の新規生成画／分割・透過・合成。ゲーム用、第三者の権利は付与しない。',
             qa='検品済・本体未接続（検査表参照）')

def clothes():
    still=[]
    battle=[]
    for page in range(1,9):
        name='wear'+str(page)
        raw=list(cells(name,3,3))
        for row in range(3):
            n=(page-1)*3+row
            i=wear[n]
            source(i,'art/'+name+'.png','主人公','同じID・姿勢のbody→base→髪飾り。右向き。',[i['id']])
            i['mounts']={}
            if n in signature:
                i['effect']=fx[signature[n]]['id']
            if i['rarity']=='UR':
                steps={
                    0:[('idle',210),('jump',330),('attack',420)],
                    6:[('attack',170),('idle',180),('jump',360),('attack',190)],
                    10:[('jump',360),('idle',150),('attack',310),('jump',250)],
                    17:[('idle',220),('attack',270),('jump',420),('idle',190)]
                }
                i['action']=steps[n]
            if n in cast:
                i['cut']=cut[cast.index(n)]['id']
            for p,key in enumerate(poses):
                im=avatar(raw[row*3+max(0,p-1)],p)
                (battle if p else still).append(im)
                pivot=[[192,487],[230,355],[180,352],[188,351]][p]
                headpoint=landmarks(im)
                i['mounts'][key]=headpoint
                body,face=split(im,headpoint,p)
                add(i,key+'-body',body,pivot,20,exact=True)
                add(i,key+'-base',face,pivot,30,exact=True)
                add(i,key,im,pivot,20)
                if not p:
                    icon(i,body)
    sheets={}
    for name,frames,count,cols in [('looks',still,4,4),('costumes',battle,9,3)]:
        for index in range(0,len(frames),count):
            key=f'{name}-{index//count+1}'
            sheets[key]=save(atlas(frames[index:index+count],cols),key)
    for n,i in enumerate(wear):
        i['sheets']=dict(stand=[sheets[f'looks-{n//4+1}'],n%4],
            battle=[sheets[f'costumes-{n//3+1}'],n%3],columns=[0,1,2,1,0,2],
            poses=poses[1:],ms=[500,230,420])
    return sheets

def objects():
    for category,items,cols,rows in [('head',head,5,4),('room',room,5,6),('pet',pet,5,2)]:
        for n,(i,raw) in enumerate(zip(items,cells(category,cols,rows),strict=True)):
            art='art/'+category+'.png'
            if category=='head':
                source(i,art,'主人公','1枠。各姿勢のmountsに配置。')
                # Fractions of hair diameter. The band overlaps the crown.
                i['mount']=([-.26,.41,.34,.34] if n<10 else [
                    [-.06,.14,.57,.41],[-.04,.32,.79,.50],[-.14,.38,.83,.62],
                    [-.02,.2,.89,.46],[.03,.23,.99,.47],[-.04,.24,.83,.53],
                    [-.08,.26,.93,.57],[-.03,.31,.79,.55],[-.03,.31,.72,.61],
                    [-.03,.21,.74,.47]][n-10])
                i['paddingTop']=4
                im=fit(raw,320,260)
                add(i,'part',im,[im.width//2,im.height],40)
            elif category=='room':
                floor=n<10
                source(i,art,'部屋','1点仮置き。座標は室内左上からの比率。',[])
                i['slots']={'attic':[.47,.866,.37] if floor else [.385,.572,.138]}
                if not floor:
                    i['slots']['study']=[.50,.82,.52]
                im=place(fit(raw,370,364),(384,384),192,376)
                add(i,'item',im,[192,376],10)
            else:
                source(i,art,'トッケビ','主人公の手前に独立配置。')
                i['pair']=wear[[0,3,6,9,12,17,18,19,21,22][n]]['id']
                im=place(fit(raw,288,296),(320,320),160,310)
                add(i,'friend',im,[160,310],50)
            icon(i,im)

def magic():
    for n,i in enumerate(fx):
        source(i,'tools/spells.py','主人公','背景側で再生。動き軽減はstill。')
        i['rights']='本作用に描いたベクター図形。外部素材なし。'
        frames=spell(n)
        add(i,'motion',atlas(frames,3),[256,433],10,3,2,
            ['出現','展開','上昇','頂点','拡散','消滅'],times)
        add(i,'still',frames[3],[256,433],10)
        icon(i,frames[3])

def special():
    for n,(i,raw) in enumerate(zip(cut,cells('cut',2,3),strict=True)):
        w=wear[cast[n]]
        source(i,'art/cut.png','主人公','右下に技名を別描画。専用絵では髪飾りを外す。',[w['id']])
        i['titleBox']=[520,290,412,96]
        i['effect']=w['effect']
        im=place(fit(raw,492,398),(960,400),251,400)
        add(i,'portrait',im,[251,400],20)
        w['illustration']=i['id']
        icon(i,raw)
        path=blank(960,400)
        ink=['#ff96bb','#ffd66e','#fc89e2','#ffdc7f','#51f6ff','#9edaff'][n]
        pen=ImageDraw.Draw(path)
        for k in range(3):
            y=[238,174,216,145,201,205][n]
            mid=[-120,86,-81,100,55,-128][n]
            pen.line([(int(510+414*t),int(y-71*t+4*t*(1-t)*(mid+k*23))) for t in [v/120 for v in range(121)]],fill=ink,width=6-k*2)
        # A small comet and a trail of sparks, clear of both face and type.
        for j in range(13):
            t=j/13
            x=510+414*t
            sy=y-71*t+4*t*(1-t)*mid
            sy+=(-1)**j*(16+4*(j%3))
            r=3+j%4
            pen.polygon([(x,sy-r*2),(x+r/2,sy-r/2),(x+r*1.5,sy),(x+r/2,sy+r/2),(x,sy+r*2),(x-r/2,sy+r/2),(x-r*1.5,sy),(x-r/2,sy-r/2)],fill='#fff5cf')
        x,sy=921,y-71
        pen.polygon([(x,sy-25),(x+6,sy-5),(x+22,sy),(x+6,sy+5),(x,sy+25),(x-6,sy+5),(x-30,sy),(x-6,sy-5)],fill='#fff7da',outline=ink,width=2)
        tail=path.filter(ImageFilter.GaussianBlur(5))
        tail.alpha_composite(path)
        add(i,'trail',tail,[510,y],15)
        i['playMs']=[190,410,620,180]
    pearl=Image.open(ART/'pearl.png').convert('RGBA')
    add(wear[8],'portrait',place(fit(pearl,492,398),(512,400),256,400),[256,400],20)
    wear[8]['illustration']='portrait'
    wear[8]['portraitSource']='art/pearl.png'

def publish():
    sheets=clothes()
    objects()
    magic()
    special()
    scenes={}
    for name,path in [('attic',ROOT.parent/'src/chronicle/room.webp'),('mirror',ART/'mirror.png'),('study',ART/'desk.png')]:
        im=Image.open(path)
        if name=='attic':
            import shutil
            shutil.copyfile(path,OUT/'attic.webp')
            scenes[name]='attic.webp'
        else:
            scenes[name]=save(im,name,89)
    data=dict(version=1,items=sum(groups.values(),[]),sheets=sheets,scenes=scenes)
    content=json.dumps(data,ensure_ascii=False,indent=1)
    (OUT/'manifest.json').write_text(content+'\n')
    (ROOT/'data.js').write_text('const studio='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')

if __name__=='__main__':
    publish()
