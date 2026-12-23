import {useLayoutEffect,useRef,useState,type MouseEvent} from 'react'
import {Avatar,Furniture} from './Avatar.tsx'
import {draw,edit,jewels,looks,odds,prizes,tiers,type Growth} from './growth.ts'
import {drawStar,equip,groups,item,prizes as stars,starOdds,type Gear,type Item,type Slot} from './collection.ts'
import {art,colorFor,sceneFor} from './collectionArt.ts'
import {useOptions} from './Options.tsx'
import {audio} from './sound.ts'

type Props={s:Growth,close:()=>void}
const sections={...groups,jewel:'お守り'}
type Section=keyof typeof sections
const slots=Object.keys(groups) as Slot[]
const rarity=['R','SR','SSR','UR']
function previewName(i:Item){
  const tech=sceneFor(i.id)
  return tech?i.design+'　✦ '+(tech===i?'専用イラスト':tech.name):i.design
}
function Mirror({gear,look,jewel,section,special=false}:{gear:Gear,look:number,jewel:number,section:Section,special?:boolean}){
  const cut=special&&sceneFor(gear.wear)
  const actor=<Avatar look={look} jewel={jewel} gear={gear}/>
  return <div className="fitting" data-section={section}>
    {section==='room'?<div className="roomSample"><div className="roomHero">{actor}</div><Furniture id={gear.room}/></div>:
    cut?<div className="signatureSample" style={{color:colorFor(cut.id)}}>
      {cut.group==='cut'&&<img src={art(cut.id,'trail')} alt=""/>}
      <img src={art(cut.id,'portrait')} alt=""/><b>{cut.name}</b></div>:
    <>
      {gear.fx&&<img className="fitMagic" key={gear.fx} src={art(gear.fx,'still')} alt=""/>}
      {actor}
      {gear.pet&&<img className="fitPet" src={art(gear.pet,'friend')} alt=""/>}
    </>}
  </div>
}
export function Wardrobe({s,close}:Props){
  const [initial]=useState(s)
  const [look,dress]=useState(s.look)
  const [jewel,wear]=useState(s.jewel)
  const [gear,change]=useState<Gear>(s.collection?.equipped??{})
  const [section,select]=useState<Section>('wear')
  const [special,show]=useState(false)
  const [conflict,warn]=useState(false)
  const owned=s.collection?.owned??[]
  const selected=section==='jewel'?undefined:item(gear[section])
  const label=selected?.name??(section==='wear'?looks[look]:section==='jewel'?jewels[jewel]:section==='pet'?'いつもの相棒':'なし')
  const choices=stars.filter(i=>i.group===section&&owned.includes(i.id))
  const cut=sceneFor(gear.wear)
  const list=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const pane=list.current
    const active=pane?.querySelector<HTMLElement>('[aria-pressed=true]')
    if(pane&&active)pane.scrollTop=active.offsetTop-(pane.clientHeight-active.offsetHeight)/2
  },[section])
  function tryOn(slot:Section,id?:string,n=0){
    show(false)
    if(slot==='jewel')wear(n)
    else{
      if(slot==='wear'&&!id)dress(n)
      change({...gear,[slot]:id})
    }
    audio.chime(0)
  }
  async function save({currentTarget}:MouseEvent<HTMLButtonElement>){
    const result=await edit(g=>{
      // A different tab can spend a ticket while the mirror is open.
      // Commit the outfit only, never a cached ledger or an out-of-date outfit.
      if(g.look!==initial.look||g.jewel!==initial.jewel||
        slots.some(k=>g.collection?.equipped[k]!==initial.collection?.equipped[k]))return false
      g.look=look
      g.jewel=jewel
      if(g.collection)g.collection.equipped=gear
      return true
    })
    if(!currentTarget.isConnected)return
    if(result){audio.chime(0);close()}
    else if(result===false)warn(true)
  }
  return <div className="dressing">
    <div className="mirrorPane">
      <Mirror {...{look,jewel,gear,section,special}}/>
      <h3 aria-live="polite">{selected?.rarity}　{label}</h3>
      {section==='wear'&&cut&&<button onClick={()=>show(!special)}>{special?'全身に戻る':cut.group==='cut'?'✦ '+cut.name:'✦ 専用イラスト'}</button>}
    </div>
    <div className="fittingMenu">
      <div className="category">{(Object.keys(sections) as Section[]).map(k=>
        <button key={k} aria-pressed={section===k} onClick={()=>{select(k);show(false)}}>{sections[k]}</button>)}</div>
      <div className="pieceList" ref={list} key={section}>
        {section==='wear'?looks.map((v,i)=><button key={v} disabled={i>0&&!s.owned.includes(i+2)} aria-pressed={look===i&&!gear.wear}
          onClick={()=>tryOn(section,undefined,i)}><Avatar look={i} jewel={0}/>{v}</button>):
        section==='jewel'?jewels.map((v,i)=><button key={v} disabled={i>0&&!s.owned.includes(i-1)} aria-pressed={jewel===i}
          onClick={()=>tryOn(section,undefined,i)}><Avatar look={look} jewel={i} gear={gear}/>{v}</button>):
          <button onClick={()=>tryOn(section)} aria-pressed={!selected}>{section==='pet'?'いつもの相棒':'外す'}</button>}
        {choices.map(i=><button key={i.id} data-id={i.id} aria-pressed={i===selected} onClick={()=>tryOn(section,i.id)}>
          <img src={art(i.id,'icon')} alt=""/><span>{i.name}</span><small>{i.rarity}</small></button>)}
      </div>
      <p>{selected?selected.design+(section==='wear'&&cut?'　·　10コンボで発動':''):section==='jewel'?'お守りは「旅の定番」で入手できます。':'星月の品はガチャで入手できます。装備で点数は変わりません。'}</p>
    </div>
    <div className="tryControls">
      {conflict&&<span role="alert">別の画面で装備が変わりました。着せ替えを開き直してください。</span>}
      <button onClick={()=>{dress(0);wear(0);change({});show(false)}}>すべて解除</button>
      <button className="jade" onClick={save}>この姿に決定</button>
    </div>
  </div>
}

type Win={type:'classic',n:number}|{type:'star',prize:Item}
function Reveal({s,win,close,again}:{win:Win,again:()=>void}&Props){
  const {prefs}=useOptions()
  const [skip,stop]=useState(false)
  const i=win.type==='star'?win.prize:undefined
  const n=win.type==='classic'?win.n:0
  const tier=i?.rarity??tiers[n]
  const gear={...s.collection?.equipped}
  if(i&&i.group!=='cut')gear[i.group]=i.id
  else if(n>=3)delete gear.wear
  async function apply({currentTarget}:MouseEvent<HTMLButtonElement>){
    if(await edit(g=>{
      if(i)return equip(g,i.id)
      if(!g.owned.includes(n))return false
      if(n<3)g.jewel=n+1
      else{
        g.look=n-2
        if(g.collection)delete g.collection.equipped.wear
      }
      return true
    })&&currentTarget.isConnected)close()
  }
  return <div className="prize" data-tier={tier} data-skip={skip} data-id={i?.id}>
    <div className="nova"/><div className="orbitRing" aria-hidden="true">
      {Array.from({length:18},(_,j)=><i key={j} style={{rotate:(j*20)+'deg'}}>{j%3?'✦':'◇'}</i>)}
    </div>
    <div className="rewardArt">{i&&i.group!=='wear'?
      <img className="prizeObject" src={art(i.id,({pet:'friend',room:'item',head:'part',fx:'still',cut:'portrait'})[i.group])} alt=""/>:
      <Avatar gear={gear} look={i||n<3?s.look:n-2} jewel={!i&&n<3?n+1:s.jewel}/>}</div>
    <h3 role="status">{tier}　{i?.name??prizes[n]}</h3>
    {i&&i.group!=='cut'&&<p>{groups[i.group]}　·　{previewName(i)}</p>}
    <button className="jade" onClick={apply}>{i?.group==='room'?'今すぐ飾る':'今すぐ装備'}</button>
    <button onClick={()=>{audio.stopPreview();again()}}>あとで</button>
    {!skip&&prefs.motion&&!prefs.effects&&<button onClick={()=>{stop(true);audio.stopPreview()}}>演出スキップ</button>}
  </div>
}
export function Lottery({s,close}:Props){
  const busy=useRef(false)
  const [win,set]=useState<Win>()
  const [star,switchPool]=useState(s.owned.length===prizes.length||Boolean(s.collection?.owned.length&&s.collection.owned.length<stars.length))
  const [section,select]=useState<Slot>(()=>{
    const first=stars.find(i=>!s.collection?.owned.includes(i.id))
    return first&&first.group!=='cut'?first.group:'wear'
  })
  const chance=star?starOdds(s):odds(s)
  const count=star?s.collection?.owned.length??0:s.owned.length
  const full=count===chance.length
  async function spin({currentTarget}:MouseEvent<HTMLButtonElement>){
    if(busy.current)return
    const panel=currentTarget.closest('.lottery')
    busy.current=true
    const result=await edit<Win|undefined>(g=>{
      const roll=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296
      if(star){
        const prize=drawStar(g,roll)
        return prize?{type:'star',prize}:undefined
      }
      const n=draw(g,roll)
      return n<0?undefined:{type:'classic',n}
    })
    busy.current=false
    if(result&&panel?.isConnected){
      set(result)
      audio.chime(rarity.indexOf(result.type==='star'?result.prize.rarity:tiers[result.n]))
    }
  }
  if(win)return <Reveal {...{s,win,close}} again={()=>set(undefined)}/>
  const displayed=stars.map((i,n)=>({i,n})).filter(({i})=>i.group===section)
    .sort((a,b)=>Number(!chance[a.n])-Number(!chance[b.n]))
  const probability=(i:number)=>chance[i]?(chance[i]*100).toFixed(2)+'%':'所持済み'
  return <div className="lottery">
    <div className="poolTabs">
      <button aria-pressed={!star} onClick={()=>switchPool(false)}>旅の定番　{s.owned.length}/6</button>
      <button aria-pressed={star} onClick={()=>switchPool(true)}>✦ 星月のコレクション　{s.collection?.owned.length??0}/96</button>
    </div>
    <div className="spinBar">
      <b>切符 {s.tickets}枚</b>
      {full?<span>全種類そろいました！</span>:s.tickets?<button className="jade" onClick={spin}>切符1枚で引く</button>:<span>レベルアップか「今日の旅」全達成で切符が届きます。</span>}
    </div>
    <div className="rarityBar">{rarity.map(rank=>{
      const rate=chance.reduce((sum,p,n)=>sum+((star?stars[n].rarity:tiers[n])===rank?p:0),0)
      return <b key={rank} data-rank={rank}>{rank} {(rate*100).toFixed(1)}%</b>
    })}</div>
    <p>選んだガチャの未所持品から1点。品切れの等級は残りの比率で再配分します。</p>
    {star?<><div className="category">{slots.map(k=><button key={k} aria-pressed={section===k} onClick={()=>select(k)}>{groups[k]}</button>)}</div>
      <small>どの一覧を見ていても全5分類が抽選対象です。✦ は専用演出付きの衣装です。</small>
      <div className="starList" key={section}>{displayed.map(({i,n})=><div key={i.id} data-owned={!chance[n]} data-rank={i.rarity} title={previewName(i)}>
        <img src={art(i.id,'icon')} alt=""/><strong>{i.illustration&&'✦ '}{i.name}</strong><span>{i.rarity}　{probability(n)}</span>
      </div>)}</div></>:
      <div className="pool">{prizes.map((p,i)=><div key={p}><Avatar look={i<3?0:i-2} jewel={i<3?i+1:0}/>{tiers[i]}　{p}<br/>{probability(i)}</div>)}</div>}
  </div>
}
