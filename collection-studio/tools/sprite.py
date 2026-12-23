"""Slice padded source sheets into alpha-safe, anchored game layers."""
import numpy as np
from PIL import Image, ImageDraw
import cv2
from catalog import ART

def blank(w,h):
    return Image.new('RGBA',(w,h))

def cells(name,cols,rows):
    sheet=Image.open(ART/(name+'.png')).convert('RGBA')
    w,h=sheet.size
    a=np.array(sheet.getchannel('A'))
    _,labels,stats,centers=cv2.connectedComponentsWithStats((a>80).astype('uint8'))
    order=[[] for _ in range(cols*rows)]
    for i,(x,y) in enumerate(centers[1:],1):
        if stats[i,4]>35:
            order[int(y*rows/h)*cols+int(x*cols/w)].append(i)
    for ids in order:
        assert ids,name
        mask=np.isin(labels,ids).astype('uint8')
        near=cv2.dilate(mask,np.ones((7,7),np.uint8))
        obj=sheet.copy()
        obj.putalpha(Image.fromarray(a*near))
        yield obj.crop(obj.getbbox())

def fit(obj,w,h):
    s=min(w/obj.width,h/obj.height)
    return obj.resize((round(s*obj.width),round(s*obj.height)), Image.Resampling.LANCZOS)

def place(obj,size,x,y):
    result=blank(*size)
    result.alpha_composite(obj,(round(x-obj.width/2),round(y-obj.height)))
    return result

def avatar(obj,p):
    if not p:
        return place(fit(obj,324,407),(384,512),192,487)
    return place(fit(obj,310,296),(418,418),[0,230,188,194][p],[0,355,352,337][p])

def atlas(images,cols):
    w,h=images[0].size
    page=blank(w*cols,h*((len(images)+cols-1)//cols))
    for i,im in enumerate(images):
        page.alpha_composite(im,(i%cols*w,i//cols*h))
    return page

def landmarks(im):
    """Locate the crown from the pink hair, ignoring capes and wand."""
    rgba=np.array(im)
    r,g,b,a=rgba.astype('int16').transpose(2,0,1)
    l,t,right,bottom=im.getbbox()
    pink=((r>145)&(r-g>58)&(b-g>15)&(b>60)&(a>148))
    pink[t+int((bottom-t)*.34):]=False
    y,x=np.where(pink)
    assert len(x)>100
    # Center of top arc. Relative placement is independent of the skirt width.
    x0,x1=np.percentile(x,[1,99])
    mid=int((x0+x1)/2)
    return mid,int(y.min()),round((x1-x0)*1.11)

def split(im,head,p):
    """Use a minimum cost path on the ink outline from hair to collar.
    Two complementary masks preserve the original, including cuff overlaps."""
    cx,y,d=head
    a=np.array(im)
    r,g,b,alpha=a.astype('float32').transpose(2,0,1)
    h,w=r.shape
    u=(np.arange(w)-cx)/d
    profile=np.interp(u,[-.65,-.45,-.28,0,.2,.38,.55],[.64,.62,.72,.72,.68,.55,.38])
    if p in (0,1):
        profile=np.interp(u,[-.6,-.3,-.05,.1,.27,.41,.55],[.64,.72,.735,.68,.72,.69,.6])
    if p==3:
        profile=np.interp(u,[-.6,-.3,0,.25,.37,.49],[.64,.74,.67,.59,.47,.20])
    target=y+d*profile
    dist=(np.arange(h)[:,None]-target)/d
    cost=(r+g+b)/4+dist**2*1400
    cost[alpha<40]=0
    cost+=dist**2*1000
    cost[np.abs(dist)>.17]=1e5
    tracks=np.empty((h,w),dtype='int32')
    offsets=np.arange(-2,3)
    candidates=np.clip(np.arange(h)[:,None]+offsets,0,h-1)
    for col in range(1,w):
        last=cost[:,col-1][candidates]+np.abs(offsets)*2
        tracks[:,col]=np.arange(h)+last.argmin(axis=1)-2
        cost[:,col]+=last.min(axis=1)
    line=[int(cost[:,-1].argmin())]
    for col in range(w-1,0,-1):
        line.append(tracks[line[-1],col])
    mask=(np.arange(h)[:,None]<np.array(line[::-1])) & (np.abs(u)<.57)
    layers=[]
    for visible in (~mask,mask):
        layer=im.copy()
        layer.putalpha(Image.fromarray((visible*alpha).astype('uint8')))
        layers.append(layer)
    return layers
