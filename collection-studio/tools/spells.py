"""Vector masters for twelve six-frame spell atlases."""
from io import BytesIO
from math import pi, sin, cos
from PIL import Image, ImageFilter
import cairosvg

glyphs = [
'M0 14Q-18 -3 -4 -15L0 -10L5 -15Q17 -2 0 14Z',
'M0 -18L4 -4 16 0 4 4 0 18 -4 4 -16 0 -4 -4Z',
'M-9 6V-12L13 -17V7C12 16 -2 16 1 8Q4 3 10 4V-9L-6 -5V9C-9 20 -22 17 -19 10Q-16 5 -9 6Z',
'M-19 5Q-8 -13 8 -7Q-3 -4 0 1T19 0Q3 15 -19 5Z',
'M0 -18V18M-16 -9L16 9M-16 9L16 -9M-5 -14L0 -9L5 -14M-5 14L0 9L5 14M-14 2L-8 5L-9 11M14 -2L8 -5L9 -11M-14 -2L-8 -5L-9 -11M14 2L8 5L9 11',
'M0 -8A8 8 0 1 1 -.01 -8Z',
'M0 -21L11 -4L0 19L-11 -4ZM0 -21V19L-11 -4H11',
'M0 15C-30 -6 -10 -19 0 -8C12 -20 29 -5 0 15Z',
'M4 -16A16 16 0 1 0 16 9Q-6 12 4 -16Z',
'M0 11L-15 8L-11 4L-17 -6L-5 -3L0 -18L5 -3L17 -6L11 4L15 8L0 11V18Z',
'M-8 13Q-14 -6 11 -19L9 -4L3 -1L8 0L-8 13L2 -6L-12 18Z',
'M0 -12L4 -4L14 0L4 4L0 27L-4 4L-14 0L-4 -4Z']
colors='ff8bbc fadc60 ef95ff 42daff b6f4ff 71ffcb 918bff ff657b ffd67a ff8544 fff4c9 65dfff'.split()
times=[75,90,110,300,130,175]

def spell(k):
    frames=[]
    for j,(s,opacity) in enumerate(zip([.62,.8,.95,1,1.07,1.14],[.28,.65,.9,1,.65,.18])):
        ink='#'+colors[k]
        body=''
        points=[]
        for n in range(14):
            a=pi*(n/7 + (.025*j if k%2 else -.037*j))
            x=256+s*(178+12*sin(5*a))*cos(a)
            y=256+s*194*sin(a)
            points.append(f'{x:.1f},{y:.1f}')
            spin=0 if k in [2,7,8] else (n*37+j*9)%360
            r=(.62+.52*(n%2))*s
            body+=f'<path transform="translate({x} {y}) rotate({spin}) scale({r})" fill="{ink}" stroke="#fffce7" stroke-width="2.2" d="{glyphs[k]}"/>'
            body+=f'<path transform="translate({x+19} {y-17}) scale(.39)" fill="white" d="{glyphs[1]}"/>'
        if k==1:
            body=f'<polygon fill="none" stroke="{ink}" stroke-width="2.5" points="{" ".join(points)}"/>'+body
        for sign in [-1,1]:
            body+=f'<ellipse cx="256" cy="433" rx="{182*s}" ry="{27*s}" fill="none" stroke="{ink}" stroke-width="3" stroke-dasharray="120 12 5 9" stroke-dashoffset="{sign*j*18}" transform="rotate({sign*(4+k%4)} 256 433)"/>'
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">{body}</svg>'
        im=Image.open(BytesIO(cairosvg.svg2png(bytestring=svg.encode()))).convert('RGBA')
        light=Image.new('RGBA',im.size,ink)
        light.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(7)).point(lambda a:min(255,3*a)))
        light.alpha_composite(im)
        light.putalpha(light.getchannel('A').point(lambda a:round(opacity*a)))
        frames.append(light)
    return frames
