"""Exercise gallery via local HTTP on an ephemeral loopback port."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
import sys
from PIL import Image
from playwright.sync_api import sync_playwright
from catalog import ROOT

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*_):
        pass

dest=Path(sys.argv[1])
dest.mkdir(exist_ok=True,parents=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=sys.argv[2] if len(sys.argv)>2 else None)
    p=b.new_page(viewport={'width':1280,'height':800})
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.on('response',lambda response:errors.append(response.url) if not response.ok else None)
    p.add_init_script("""for(const key of ['localStorage','sessionStorage','indexedDB']){
      Object.defineProperty(window,key,{get(){throw Error(key)}})
    }""")
    p.goto(f'http://127.0.0.1:{server.server_port}/')
    p.set_default_timeout(3500)
    def click(selector):p.locator(selector).click()
    def tab(group):click('nav [data-group='+group+']')
    def choose(group,n):
        name=f'csb-{group}-{n:02}'
        click('#'+name)
        assert p.locator('#code').inner_text()==name
    def image(selector='#scene'):
        p.evaluate("Promise.all([...document.querySelectorAll('#actors img')].map(i=>i.decode()))")
        return Image.open(BytesIO(p.locator(selector).screenshot())).convert('RGB')
    def sheet(name,rows,cols,w,h,frames):
        page=Image.new('RGB',(w*cols,h*rows),'#131533')
        for n,f in enumerate(frames):
            f.thumbnail((w-3,h-3))
            page.paste(f,(n%cols*w,n//cols*h))
        page.save(dest/(name+'.webp'),quality=91)
    image().save(dest/'default.png')
    for width,height in [(320,720),(390,844),(960,680),(1280,720),(1920,1080),(1280,800)]:
        p.set_viewport_size({'width':width,'height':height})
        assert p.evaluate("document.body.scrollWidth<=innerWidth && document.querySelector('.sprite').clientHeight>0"),width
    p.locator('#series').select_option(label='アイドル')
    p.locator('#rarity').select_option('UR')
    assert p.locator('.item').count()==1
    click('#next')
    click('#remove')
    assert p.locator('#code').inner_text()=='csb-wear-01'
    click('#prev')
    assert p.locator('#code').inner_text()=='csb-wear-24'
    click('#next')
    for i in range(1,25):
        choose('wear',i)
        for j in range(1,5):
            click(f'#actions button:nth-child({j})')
            assert p.locator('.sprite img').first.evaluate('img=>img.decode().then(()=>img.naturalWidth)')==(384 if j==1 else 418)
    for n in [1,7,11,18]:
        choose('wear',n)
        click('#actions button:nth-child(5)')
        p.wait_for_timeout(1250)
        assert '-stand-' in p.locator('.sprite img').first.get_attribute('src')
        click('#play')
        assert p.locator('.film strong').inner_text()
    choose('wear',9)
    click('#play')
    assert 'fx-07' in p.locator('.film i').get_attribute('style')
    tab('head')
    for n in range(1,21):choose('head',n)
    click('#remove')
    assert not p.locator('.ornament').count()
    tab('pet')
    frames=[]
    for n in range(1,11):
        choose('pet',n)
        click('#play')
        click('#actions button:last-child')
        click('#actions button:last-child')
        assert f'pet-{n:02}-' in p.locator('.pet').get_attribute('src')
        frames.append(image())
    sheet('friends',2,5,240,275,frames)
    for group,selector,width in [('pet','.pet',320),('fx','.aura',512)]:
        tab(group)
        for ratio in (1,1.5):
            click('#zoom')
            assert p.locator(selector).evaluate('e=>e.clientWidth')==width*ratio
        click('#stageMode')
    tab('room')
    frames=[]
    desk=[]
    for n in range(1,31):
        choose('room',n)
        for _ in range(2):
            frames.append(image('.roomPanel'))
            click('#day')
        if n>10:
            click('#play')
            desk.append(image('.roomPanel'))
            click('#play')
    sheet('rooms',15,4,320,180,frames)
    sheet('desks',5,4,320,180,desk)
    click('#zoom')
    for w in [1672,2508]:
        assert p.locator('.roomPanel').evaluate('e=>e.clientWidth')==w
        assert p.locator('.obj').evaluate("""e=>{let b=e.getBoundingClientRect(),a=document.querySelector('#actors').getBoundingClientRect()
            return b.left<a.right && b.right>a.left && b.top<a.bottom && b.bottom>a.top}""")
        click('#zoom')
    for group,count in [('cut',6),('fx',12)]:
        tab(group)
        frames=[]
        for n in range(1,count+1):
            choose(group,n)
            click('#play')
            if group=='fx':
                p.wait_for_selector('.aura[data-frame="3"]')
                frames.append(image())
                p.wait_for_selector('.aura',state='detached')
            else:
                p.wait_for_timeout(680)
                frames.append(image('.film'))
        sheet(group,3,2 if group=='cut' else 4,500 if group=='cut' else 245,210 if group=='cut' else 290,frames)
        p.emulate_media(reduced_motion='reduce')
        for n in range(1,count+1):
            choose(group,n)
            if group=='fx':assert '-still.webp' in p.locator('.aura').get_attribute('style')
            assert p.evaluate("document.querySelector('#actors').getAnimations({subtree:true}).length===0")
        p.emulate_media(reduced_motion='no-preference')
    p.set_viewport_size({'width':390,'height':844})
    for group in ['cut','fx']:
        tab(group)
        click('#play')
        assert p.locator('#scene').bounding_box()['y']>=-1
    assert not errors,errors
    b.close()
server.shutdown()
print('OK: widths 320–1920, 24x4 poses, 20 head items, 10 pairs, 30x2 room, 20 study, 6 cut + 12 fx normal/reduced, no storage')

