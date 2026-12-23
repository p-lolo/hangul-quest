import {AcademyLink} from './academy/Academy.tsx'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Avatar,useGrowth} from './Avatar.tsx'
import {draw,edit,jewels,level,looks,odds,prizes,tiers,titles,type Growth} from './growth.ts'
import {cities,route} from './route.ts'
import {open,itinerary,loadBook,type RecordBook} from './progress.ts'
import {postcards,maps,panoramas} from './scenery.ts'
import {Stamp} from './Stamp.tsx'
import {souvenir} from './passport.ts'
import {Passport} from './Passport.tsx'
import {Journal} from './Journal.tsx'
import {useOptions} from './Options.tsx'
import {audio} from './sound.ts'
import {recommend} from './recommend.ts'
import {Tutor} from './learning.ts'
import {Recommended} from './GuideGame.tsx'
import type {Course} from './guided.ts'

import {AtDesk,panels,places,news,Notice,Progress,Goals,type Door} from './RoomLinks.tsx'

export function Residence(){
  const [door,set]=useState<Door>()
  const s=useGrowth()
  useLayoutEffect(()=>{
    function visit(e:Event){set(current=>current??(e as CustomEvent<Door>).detail)}
    window.addEventListener('quest-room',visit)
    return ()=>window.removeEventListener('quest-room',visit)
  },[])
  useLayoutEffect(()=>{document.documentElement.dataset.magic=String(Math.min(3,level(s.xp)))},[s])
  if(!door)return null
  return <Room door={door} close={()=>{
    set(undefined)
    requestAnimationFrame(()=>door.source.isConnected&&door.source.focus({preventScroll:true}))
  }}/>
}

// Each crop is anchored on a landmark. Interior scenes use the corresponding route panorama.
const vistas=[
  [0],[0],[0],[51],[23],[56],[49],[32],[64],[50],[52],[60],
  [36],[51],[75],[48],[48],[58],[49],[37]
]
const outdoor:Record<number,[number,number]>={4:[1,26],6:[1,68],12:[2,30],13:[2,51],15:[3,27]}
function WindowView({city}:{city:number}){
  const [x]=vistas[city]
  const area=outdoor[city]
  const style=city<3?{backgroundPosition:'center '+[2,50,99][city]+'%',backgroundSize:'auto 320%'}:
    {backgroundImage:'url("'+(area?maps[area[0]]:panoramas[city])+'")',backgroundPosition:(area?area[1]:x)+'% '+(area?22:50)+'%',backgroundSize:area?'350% auto':'auto 100%'}
  return <><div className="glass" aria-label={cities[city].name+'の窓'} style={style}/><div className="vase"/><div className="windowGlow"/></>
}

function Wardrobe({s,close}:{s:Growth,close:()=>void}){
  const [look,dress]=useState(s.look)
  const [jewel,wear]=useState(s.jewel)
  return <div className="closet"><div><Avatar look={look} jewel={jewel}/></div><div>
    <h3>衣装を試着</h3>{looks.map((v,i)=><button key={v} disabled={i>0&&!s.owned.includes(i+2)} aria-pressed={look===i} onClick={()=>dress(i)}>{v}</button>)}
    <h3>お守り</h3>{jewels.map((v,i)=><button key={v} disabled={i>0&&!s.owned.includes(i-1)} aria-pressed={jewel===i} onClick={()=>wear(i)}>{v}</button>)}
    <p>薄い文字は未入手。効果は見た目だけです。</p>
    <button className="jade" onClick={async()=>{if(await edit(g=>{g.look=look;g.jewel=jewel;return true}))close()}}>この姿に決定</button>
    <button onClick={()=>{dress(0);wear(0)}}>すべて解除</button>
  </div></div>
}
function Lottery({s,close}:{s:Growth,close:()=>void}){
  const busy=useRef(false)
  const {prefs}=useOptions()
  const [item,set]=useState(-1)
  const [skip,stop]=useState(false)
  async function spin(){
    if(busy.current)return
    busy.current=true
    const id=await edit(g=>draw(g,crypto.getRandomValues(new Uint32Array(1))[0]/4294967296))
    if(id!==undefined&&id>=0){
      stop(false);set(id);audio.chime(Math.max(0,id-2))
    }
    busy.current=false
  }
  if(item>=0)return <div className="prize" data-tier={tiers[item]} data-skip={skip}>
    <div className="nova"/><div className="orbitRing" aria-hidden="true">
      {Array.from({length:18},(_,i)=><i key={i} style={{rotate:(i*20)+'deg'}}>{i%3?'✦':'◇'}</i>)}
    </div><div className="rewardArt"><Avatar look={item<3?s.look:item-2} jewel={item<3?item+1:s.jewel}/></div>
    <h3>{tiers[item]}　{prizes[item]}</h3>
    <button className="jade" onClick={async()=>{if(await edit(g=>{if(item<3)g.jewel=item+1;else g.look=item-2;return true}))close()}}>今すぐ装備</button>
    <button onClick={()=>{audio.stopPreview();set(-1)}}>あとで</button>
    {!skip&&prefs.motion&&!prefs.effects&&<button onClick={()=>{stop(true);audio.stopPreview()}}>演出スキップ</button>}
  </div>
  const chance=odds(s)
  return <><h3>星のカプセル　／　切符 {s.tickets}枚</h3>
    <p>1枚で1回。未所持だけを抽選。等級の品切れ分は残りの比率で再配分します。</p>
    <div className="pool">{prizes.map((p,i)=><div key={p}><Avatar look={i<3?0:i-2} jewel={i<3?i+1:0}/>{tiers[i]}　{p}<br/>{s.owned.includes(i)?'所持済み':(chance[i]*100).toFixed(1)+' %'}</div>)}</div>
    {s.owned.length===prizes.length?<p>全種類そろいました！</p>:s.tickets?<button className="jade" onClick={spin}>切符1枚で引く</button>:<p>レベルアップか「今日の旅」全達成で切符が届きます。</p>}</>
}

function Trophies({book,s}:{book:RecordBook,s:Growth}){
  const earned=book.filter(Boolean).length
  const lv=level(s.xp)
  const items:[string,number,number,string?][]=[
    ['最初の称号',1,1],['レベル',lv,2],['自力で完成',s.solo,30],['レベル',lv,5],
    ['街のボスを初撃破',places(book).filter(p=>p.won).length,1,souvenir(0,book).clearDay],
    ['ステージクリア',earned,100]
  ]
  return <div className="sashes">{items.map(([name,n,max,day],i)=>
    <button key={name+i} disabled={n<max} aria-pressed={s.title===i} onClick={()=>void edit(g=>{g.title=i})}>
      <b>✦ {titles[i]}</b>　{name} {Math.min(max,n)}/{max}
      <span>{n<max?'挑戦中':i===0?'初期':s.dates[i]??day??'獲得日不明'} {i===s.title?'・装着中':''}</span></button>)}</div>
}
function Room({door,close}:{door:Door,close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const [book]=useState(loadBook)
  const [panel,set]=useState(door.panel)
  const [journal,read]=useState(false)
  const [practice,train]=useState<Course>()
  const [passport,show]=useState<number>()
  const s=useGrowth()
  const [city]=useState(()=>door.city!==undefined&&open(book,door.city*5)?door.city:open(book,s.last*5)?s.last:0)
  const gifts=places(book)
  const won=itinerary.filter(i=>gifts[i].won)
  const visits=itinerary.filter(i=>gifts[i].level)
  const [hour,clock]=useState(()=>new Date().getHours())
  const night=hour<6||hour>=18
  const {open:settings,prefs}=useOptions()
  const lv=level(s.xp)
  const seen=news(s,book)
  const acknowledged=useRef('')
  const [old]=useState(()=>audio.currentScene())
  const origin=useRef<HTMLElement|null>(null)
  function back(){
    if(practice){
      const finish=ref.current?.querySelector<HTMLButtonElement>('.deskPractice .endDesk')
      if(finish)finish.click()
      else train(undefined)
      return
    }
    if(panel){
      if(panel==='ガチャ')audio.stopPreview()
      set(undefined)
      requestAnimationFrame(()=>origin.current?.focus())
    }else close()
  }
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    audio.change(6)
    const t=setInterval(()=>clock(new Date().getHours()),30000)
    return ()=>{dialog.close();clearInterval(t);audio.change(old)}
  },[old])
  useEffect(()=>{
    // Two rooms can have different journey snapshots. Never acknowledge
    // the same view again merely because the other tab changed its marker.
    if(acknowledged.current===seen)return
    acknowledged.current=seen
    if(s.seen!==seen)void edit(g=>{
      // The default layout follows the journey until the player first curates it.
      if(!g.curated){
        g.pin=won.slice(-4).reverse()
        g.shelf=visits.slice(-2).reverse()
      }
      g.seen=seen
    })
  },[s.seen,seen])
  useLayoutEffect(()=>{
    if(!practice)audio.change(6)
    if(panel)ref.current?.querySelector<HTMLButtonElement>('.panelBack')?.focus()
  },[panel,practice])
  // A browser close request can become non-cancelable after successive Esc
  // presses. Handle the key before it requests a native dialog dismissal.
  useLayoutEffect(()=>{
    function escape(e:KeyboardEvent){
      if(e.key!=='Escape'||e.isComposing||document.querySelector('dialog[open]:not(.attic)'))return
      e.preventDefault()
      e.stopPropagation()
      if(!e.repeat)back()
    }
    window.addEventListener('keydown',escape,true)
    return ()=>window.removeEventListener('keydown',escape,true)
  })
  function start(){
    const pool=route.flatMap((t,i)=>open(book,i)?[...t.words,...t.lines]:[])
    const picks=recommend(pool,new Tutor().profile.recall)
    read(false)
    train({items:picks.map(p=>p.item),reasons:picks.map(p=>p.reason),count:picks.length,pool})
  }
  function decorate(id:number,kind:'pin'|'shelf'){
    void edit(g=>{
      g.curated=true
      const list=g[kind]
      g[kind]=list.includes(id)?list.filter(c=>c!==id):[id,...list].slice(0,kind==='pin'?4:2)
    })
  }
  const wall=panel==='旅の思い出'
  return <dialog ref={ref} className="attic" aria-label="マイルーム" data-night={night}
    data-animate={prefs.motion&&!prefs.effects} onCancel={e=>{if(e.target===ref.current){e.preventDefault();back()}}}>
    <div className="canvas" inert={!!panel}>
      <WindowView city={city}/>
      <div className="light"/>
      <div className="pins">{s.pin.map(i=>gifts[i].won&&<img key={i} src={postcards[i]} alt={cities[i].name}/>)}</div>
      <div className="shelf">{s.shelf.map(i=>gifts[i].level>0&&<Stamp key={i} city={i} level={gifts[i].level}/>)}</div>
      <div className="lamplight"/><div className="roomFriend"/><div className="roomHero"><Avatar/></div>
      <span className="welcomeHome">おかえり！</span>
      <div className="roomStatus plaque"><Progress s={s}/></div>
      <h2 className="plaque">✧　マイルーム　✧</h2>
      <span className="windowName plaque">{night?'☾':'☀'}　{cities[city].name} · <span lang="ko">{cities[city].ko}</span></span>
      <div className="hotspots">
        {panels.map((p,i)=><button key={p} className={'plaque spot spot'+i}
          onClick={e=>{origin.current=e.currentTarget;set(p)}}>{p==='今日の旅'?'切符 '+s.tickets+'枚　/　今日の旅':p}</button>)}
      </div>
      <button className="plaque goBack" onClick={close}>← {door.back}に戻る</button>
    </div>
    <Notice/>
    {panel&&!practice&&<div className="veil">
      <div className="chamber" role="region" aria-label={panel}>
        <div className="panelHead"><h2>✦ {panel}</h2><button className="panelBack" onClick={back}>部屋へ戻る ×</button></div>
        {panel==='メニュー'&&<div className="sashes">{panels.slice(0,-1).map(p=><button key={p} onClick={()=>set(p)}>{p}</button>)}<button onClick={settings}>設定</button></div>}
        {panel==='着せ替え'&&<Wardrobe s={s} close={back}/>}
        {panel==='今日の旅'&&<><Goals s={s}/><p>直近7練習日の文字数を参考に、端末の現地日付で更新。全達成の切符は自動で届きます。休んでも獲得品は残ります。</p><button onClick={()=>set('魔法書')}>成長を見る</button></>}
        {panel==='魔法書'&&<><AcademyLink entry="stats">習熟度</AcademyLink><Progress s={s}/><h3>合計 {s.xp} EXP　／　自力 {s.solo}文字</h3>
          <p>完成した文字ごとに1 EXP。初回にヒントなしで完成した音節には、さらに1 EXP。Lvが上がるたびに切符1枚。</p>
          <p>Lv.2　{lv>=2?'解放済':'あと '+(80-s.xp)+' EXP'}　翡翠の光跡</p>
          <p>Lv.3　{lv>=3?'解放済':'あと '+(180-s.xp)+' EXP'}　虹の流星</p>
          <p>魔法は演出専用。練習の点数やヒントは変わりません。</p>
          <button onClick={()=>set('実績')}>称号を選ぶ</button></>}
        {panel==='実績'&&<Trophies book={book} s={s}/>}
        {panel==='勉強机'&&<><AcademyLink entry="study">もくもく自習室</AcademyLink><AcademyLink entry="weak">弱点克服</AcademyLink><h3>文字を思い出そう</h3><p>解放済みの問題から苦手な字母や練習の少ない文字を選びます。練習後はここに戻れます。</p>
          <button onClick={()=>read(true)}>学習記録</button><button className="jade" onClick={start}>苦手練習　10問 →</button></>}
        {panel==='ガチャ'&&<Lottery s={s} close={back}/>}
        {(wall||panel==='お土産棚')&&<>
          <button onClick={()=>show(city)}>旅のパスポート</button>
          <button onClick={()=>set(wall?'お土産棚':'旅の思い出')}>{wall?'お土産棚':'旅の思い出'}</button>
          <p>{wall?'初撃破で写真をお届け。壁に4枚まで':'訪れた街の印を棚に2個まで'}。満杯なら最も古い飾りと交換します。</p>
          <div className="souvenirList">{itinerary.map(i=>{
            const gift=gifts[i],kind=wall?'pin':'shelf'
            const owned=wall?gift.won:gift.level>0
            return <div key={i}>{!owned?<span>◇ 未入手</span>:<>
              <button onClick={()=>show(i)}>{wall?<img src={postcards[i]} alt=""/>:<Stamp city={i} level={gift.level}/>}{cities[i].name}</button>
              <button aria-pressed={s[kind].includes(i)} onClick={()=>decorate(i,kind)}>{s[kind].includes(i)?'しまう':'飾る'}</button></>}</div>
          })}</div></>}
        <Notice/>
      </div>
    </div>}
    {passport!==undefined&&<Passport book={book} city={passport} close={()=>show(undefined)}/>}
    {journal&&<Journal close={()=>read(false)} practice={start} range="解放済みの旅"/>}
    {practice&&<main className="journey playing deskPractice"><AtDesk.Provider value={true}><Recommended course={practice} home={()=>train(undefined)}/></AtDesk.Provider></main>}
  </dialog>
}
