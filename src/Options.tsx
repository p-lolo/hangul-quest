import {createContext,useContext,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {choices,defaults,loadOptions,optionsKey,volumes,type Options} from './options.ts'
import license from './fonts/OFL.txt?raw'

const context=createContext({prefs:defaults,update:(patch:Partial<Options>):void=>void patch,open:()=>{}})
export const useOptions=()=>useContext(context)
export function Controls(){
  const {open,prefs,update}=useOptions()
  return <>
    <button aria-pressed={!prefs.muted} onClick={()=>update({muted:!prefs.muted})}>音 {prefs.muted?'なし':'あり'}</button>
    <button onClick={open} aria-haspopup="dialog">⚙ 設定</button>
  </>
}
export function OptionsProvider({children}:{children:ReactNode}){
  const [prefs,set]=useState(loadOptions)
  const [saved,save]=useState(true)
  const [visible,display]=useState(false)
  const source=useRef<HTMLElement|null>(null)
  function update(patch:Partial<Options>){
    const next={...prefs,...patch}
    set(next)
    try{localStorage.setItem(optionsKey,JSON.stringify(next));save(true)}catch{save(false)}
  }
  function open(){
    source.current=document.activeElement as HTMLElement
    display(true)
  }
  return <context.Provider value={{prefs,update,open}}>
    <div className="quest" data-size={prefs.size} data-motion={prefs.motion} data-effects={prefs.effects} data-shake={prefs.shake}>
      {children}
      {visible && <OptionsPanel saved={saved} close={()=>{display(false);source.current?.focus()}}/>}
    </div>
  </context.Provider>
}
function OptionsPanel({saved,close}:{saved:boolean,close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [sound,tab]=useState(true)
  const {prefs,update}=useOptions()
  const [error,warn]=useState('')
  useLayoutEffect(()=>{dialog.current?.showModal()},[])
  function select(key:keyof typeof choices,label:string){
    return <label>{label}<select value={prefs[key]} onChange={e=>update({[key]:Number(e.target.value)})}>
      {choices[key].map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
  }
  function check(key:'muted'|'motion'|'translation'|'shake',label:string){
    return <label>{label}<input type="checkbox" checked={prefs[key]} onChange={e=>update({[key]:e.target.checked})}/></label>
  }
  return <dialog ref={dialog} className="options" aria-label="旅の設定" onClose={close}>
    <header><h2>旅の設定</h2><button onClick={()=>dialog.current?.close()}>閉じる</button></header>
    <div className="tabs">{['サウンド','表示・演出'].map((name,i)=>
      <button key={name} aria-pressed={sound===(i===0)} onClick={()=>tab(i===0)}>{name}</button>)}</div>
    {sound?<>
      {check('muted','全消音')}
      {(Object.keys(volumes) as (keyof typeof volumes)[]).map(key=><div key={key} className="mix">
        <label>{volumes[key]}<input type="range" min="0" max="100" value={prefs[key]}
          onChange={e=>update({[key]:Number(e.target.value)})}/></label>
        <output>{prefs[key]}%</output>
      </div>)}
      {select('bgm','曲')}{select('key','打鍵音の種類')}
    </>:<>
      {select('size','問題サイズ')}{select('finger','指の説明')}{check('translation','日本語訳')}
      {select('effects','魔法の演出')}{check('motion','キャラの動き')}{check('shake','被弾時の揺れ')}
      {document.fullscreenEnabled && <button onClick={()=>void (document.fullscreenElement?
        document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>warn('全画面を利用できません'))}>全画面を切替</button>}
      {error}
      <details><summary>素材とライセンス</summary><pre>{license}</pre></details>
    </>}
    {!saved && <p role="status">設定はこのページでのみ有効です。</p>}
    <button className="restore" onClick={()=>update(defaults)}>設定だけ初期値に戻す</button>
  </dialog>
}
