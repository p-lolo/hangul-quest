import {Pack} from './resonance/Voice.tsx'
import {createContext,useContext,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {choices,defaults,loadOptions,optionsKey,volumes,type Options} from './options.ts'
import {audio} from './sound.ts'
import {speech} from './resonance/player.ts'
import license from './fonts/OFL.txt?raw'

const context=createContext({visible:false,blocked:false,prefs:defaults,update:(patch:Partial<Options>):void=>void patch,open:()=>{}})
export const useOptions=()=>useContext(context)
export function Controls(){
  const {open,prefs,update,blocked}=useOptions()
  return <>
    {!prefs.muted && blocked?<button className="resumeAudio" onClick={()=>audio.unlock()}>音を開始</button>:
      <button aria-pressed={!prefs.muted} onClick={()=>update({muted:!prefs.muted})}>音 {prefs.muted?'なし':'あり'}</button>}
    <button onClick={open} aria-haspopup="dialog">⚙ 設定</button>
  </>
}
export function OptionsProvider({children}:{children:ReactNode}){
  const [prefs,set]=useState(loadOptions)
  const [saved,save]=useState(true)
  const [visible,display]=useState(false)
  const [blocked,block]=useState(!prefs.muted)
  useLayoutEffect(()=>{
    audio.onBlocked=block
    audio.apply(prefs)
    speech.apply(prefs)
    function gesture(e:Event){
      if(prefs.muted || (e instanceof KeyboardEvent && (e.repeat||e.key==='Tab')))return
      if(e.target instanceof Element && e.target.closest('.resumeAudio'))return
      audio.unlock()
      if(e.type==='click' && e.target instanceof Element && e.target.closest('button') && !e.target.closest('dialog'))audio.play('menu')
    }
    document.addEventListener('click',gesture,true)
    document.addEventListener('keydown',gesture,true)
    return ()=>{
      document.removeEventListener('click',gesture,true)
      document.removeEventListener('keydown',gesture,true)
    }
  },[prefs])
  useLayoutEffect(()=>{
    function visibility(){
      document.documentElement.toggleAttribute('data-hidden',document.hidden)
      audio.stopPreview()
      if(document.hidden)speech.leave()
    }
    document.addEventListener('visibilitychange',visibility)
    return ()=>document.removeEventListener('visibilitychange',visibility)
  },[])
  const source=useRef<HTMLElement|null>(null)
  function update(patch:Partial<Options>){
    const next={...prefs,...patch}
    if(!next.muted)audio.unlock()
    set(next)
    try{localStorage.setItem(optionsKey,JSON.stringify(next));save(true)}catch{save(false)}
  }
  function open(){
    source.current=document.activeElement as HTMLElement
    speech.stop()
    display(true)
  }
  return <context.Provider value={{visible,prefs,update,open,blocked}}>
    <div className="quest" data-size={prefs.size} data-motion={prefs.motion} data-effects={prefs.effects} data-shake={prefs.shake}>
      {children}
      {visible && <OptionsPanel saved={saved} close={()=>{audio.stopPreview();speech.stop();display(false);source.current?.focus()}}/>}
    </div>
  </context.Provider>
}
function OptionsPanel({saved,close}:{saved:boolean,close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [sound,tab]=useState(true)
  const {prefs,update,blocked}=useOptions()
  const [error,warn]=useState('')
  useLayoutEffect(()=>{dialog.current?.showModal()},[])
  function select(key:keyof typeof choices,label:string){
    return <label>{label}<select value={prefs[key]} onChange={e=>update({[key]:Number(e.target.value)})}>
      {choices[key].map((name,i)=><option key={name} value={i}>{name}</option>)}</select></label>
  }
  function check(key:'muted'|'autoStudy'|'autoBattle'|'onCorrect'|'motion'|'translation'|'shake',label:string){
    return <label>{label}<input type="checkbox" checked={prefs[key]} onChange={e=>update({[key]:e.target.checked})}/></label>
  }
  return <dialog ref={dialog} className="options" aria-label="旅の設定" onClose={close}>
    <header><h2>旅の設定</h2><button onClick={()=>dialog.current?.close()}>閉じる</button></header>
    <div className="tabs">{['サウンド','表示・演出'].map((name,i)=>
      <button key={name} aria-pressed={sound===(i===0)} onClick={()=>tab(i===0)}>{name}</button>)}</div>
    {sound?<>
      {check('muted','全消音')}
      {!prefs.muted && blocked && <button className="resumeAudio" onClick={()=>audio.unlock()}>音を再試行</button>}
      {prefs.muted && <p>全消音を解除すると試聴できます。</p>}
      {(Object.keys(volumes) as (keyof typeof volumes)[]).map(key=><div key={key} className="mix">
        <label>{volumes[key]}<input type="range" min="0" max="100" value={prefs[key]}
          onChange={e=>update({[key]:Number(e.target.value)})}/></label>
        <output>{prefs[key]}%</output>
        <button aria-label={volumes[key]+'を試聴'} disabled={prefs.muted} onClick={()=>audio.preview(key)}>試聴</button>
      </div>)}
      {(['speech','character'] as const).map((key,i)=><div className="mix" key={key}><label>{i?'キャラ音量':'教材音量'}<input type="range" min="0" max="100" value={prefs[key]} onChange={e=>update({[key]:+e.target.value})}/></label><output>{prefs[key]}%</output></div>)}
      {select('speed','教材の再生速度')}
      {check('autoStudy','自習の出題時に聞く')}{check('autoBattle','冒険の出題時に聞く')}
      {check('onCorrect','正解が画面に残るときに聞く')}
      <details><summary>個人試聴用の音声を読み込む</summary><Pack/></details>
      {select('bgm','曲')}{select('key','打鍵音の種類')}
    </>:<>
      {select('size','問題サイズ')}{select('finger','指の説明')}{check('translation','日本語訳')}
      {select('effects','魔法の演出')}{check('motion','キャラの動き')}{check('shake','被弾時の揺れ')}
      {document.fullscreenEnabled && <button onClick={()=>void (document.fullscreenElement?
        document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>warn('全画面を利用できません'))}>全画面を切替</button>}
      {error}
      <details><summary>素材とライセンス</summary><p>音楽と効果音は 한글 Quest オリジナル。Web Audio で演奏しています。</p><pre>{license}</pre></details>
    </>}
    {!saved && <p role="status">設定はこのページでのみ有効です。</p>}
    <button className="restore" onClick={()=>update(defaults)}>設定だけ初期値に戻す</button>
  </dialog>
}
