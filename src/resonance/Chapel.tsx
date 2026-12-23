import {useEffect,useState,useRef} from 'react'
import {physical,split} from '../guided.ts'
import {rows,shifted,jamo} from '../hangul.ts'
import {accept} from '../lesson.ts'
import {audio} from '../sound.ts'
import {useOptions} from '../Options.tsx'
import {Pack,useClips,Caption} from './Voice.tsx'
import {speech,speeds,type Status} from './player.ts'
import {lead,written,band,history,record,modes,type Attempt} from './listening.ts'
import type {Clip} from './lines.ts'
import './chapel.css'

function Ledger(){
 let log:Attempt[]
 try{log=history()}catch{return <small>聞き取り記録を開けません。上書きしません。</small>}
 return <div className="earStats" aria-label="聞き取り記録">{['初回で完成','再聴で完成','支援あり','答えを見て練習'].map(k=><span key={k}>{k} <b>{log.filter(a=>band(a)===k).length}</b></span>)}
 <span>誤打 <b>{log.reduce((n,a)=>n+a.typos,0)}</b></span></div>
}
function Listen({clip,mode,next,back}:{clip:Clip,mode:number,next:()=>void,back:()=>void}){
 const {prefs,update}=useOptions()
 const [state,set]=useState<Status>('idle')
 const [position,advance]=useState(0),[bad,miss]=useState(false)
 const [rate,speed]=useState(prefs.speed)
 const [help,assist]=useState(0)
 const [shift,toggle]=useState(false)
 const lastRate=useRef(rate)
 const [heard,count]=useState(0)
 const ring=useRef<HTMLButtonElement>(null)
 const [last,key]=useState('')
 const [saved,save]=useState(true)
 const [done,finish]=useState<Attempt>()
 const timing=useRef({last:0,total:0,miss:0})
 const code=split(clip.ko).code
 const playing=state==='playing'||state==='loading'
 function play(index=rate){
   timing.current.last=0
   speech.speak(clip.role??clip.ko,speeds[index],s=>{
     set(s)
     if(!done&&s==='playing')count(v=>v+1)
     if(!done&&s==='complete'){
       lastRate.current=index
       if(index===0)assist(h=>Math.max(h,2))
       else if(heard)assist(h=>Math.max(h,1))
     }
   },false,undefined,true)
 }
 useEffect(()=>{
   if(state!=='playing')return
   let frame=0
   function tick(){
     ring.current?.style.setProperty('--played',speech.fraction+'turn')
     frame=requestAnimationFrame(tick)
   }
   tick()
   return ()=>cancelAnimationFrame(frame)
 },[state])
 useEffect(()=>{
   // Preserve the typed prefix but start a new timing interval after a tab switch.
   const interrupt=()=>{timing.current.last=0}
   document.addEventListener('visibilitychange',interrupt)
   return ()=>{document.removeEventListener('visibilitychange',interrupt);speech.leave()}
 },[])
 function press(input:string){
   if(document.hidden||!input||state!=='complete'||done)return
   const t=timing.current,now=performance.now()
   if(t.last)t.total+=Math.min(now-t.last,10000)
   t.last=now
   key(input)
   if(input!==code[position]){
     t.miss++;miss(true);audio.play('miss');return
   }
   miss(false)
   advance(position+1)
   if(position+1===code.length){
     const a={mode,heard,help,at:Date.now(),speed:speeds[lastRate.current],
       item:clip.role??(clip.file.startsWith('blob:')?'sample':clip.file),typos:t.miss,ms:Math.round(t.total)}
     finish(a)
     try{record(a)}catch{save(false)}
     audio.chime(2)
   }else audio.play('spark')
 }
 useEffect(()=>{
   function handle(e:KeyboardEvent){
     if(document.hidden||!accept(e,true)||e.target instanceof HTMLSelectElement)return
     if(e.code==='F8'&&!done){e.preventDefault();play();return}
     const k=physical(e)
     if(!k||done||state!=='complete')return
     if(e.target instanceof HTMLButtonElement&&k===' '&&code[position]!==' ')return
     e.preventDefault()
     if(e.target instanceof HTMLButtonElement)e.target.blur()
     press(k)
   }
   window.addEventListener('keydown',handle)
   return ()=>window.removeEventListener('keydown',handle)
 })
 function hint(){
   const n=help+1
   if(n===2){speed(0);play(0)}
   if(n===1)play()
   if(n>2)assist(n)
   timing.current.last=0
 }
 const shown=done||!mode||help>=4
 return <div className="echoPlay" data-playing={playing}>
 <div className="echoHint"><strong>{modes[mode]}</strong>　{heard?'聴取 '+heard+'回':'最初の聴き取り'}　·　誤打 {timing.current.miss}</div>
 <button ref={ring} className="orb" aria-label="音声を再生" onClick={()=>play()} disabled={!!done}>{playing?<><i/><span>{state==='loading'?'…':'♫'}</span></>:'▶'}</button>
 <div className="echoDesk">
 {done?<><h2>{band(done)}　✧</h2><p lang="ko">{clip.ko}</p>{clip.ja}
 <p>再聴 {heard-1}回　·　誤打 {done.typos}回　·　打鍵 {(done.ms/1000).toFixed(1)}秒</p>
 {!saved&&<p>記録できませんでした。前の記録は保持されます。</p>}
 {done.typos>0&&<Caption role="encouragement"/>}
 <div className="again"><button onClick={()=>play()} disabled={playing}>{playing?'再生中':'▶ もう一度聴く'}</button></div>
 <Ledger/><button onClick={back}>難易度を選ぶ</button> <button className="primary" onClick={next}>次の音へ →</button></>:
 <>
 <div className="echoActions"><button onClick={()=>play()}>▶ {heard?'もう一度':'聴く'}　F8</button>
 <select aria-label="再生速度" value={rate} onChange={e=>{const n=+e.target.value;speed(n);update({speed:n});e.currentTarget.blur()}}>
 {speeds.map((s,i)=><option key={i} value={i}>{s.toFixed(2).replace(/0$/,'')}倍</option>)}</select>
 <button disabled={state!=='complete'||help>=4} onClick={hint}>{['再聴する','ゆっくり','初声を見る','答えを見る','練習中'][help]}</button></div>
 <div className="earPrompt">{(shown||help===3)&&<b lang="ko">{shown?clip.ko:lead(clip.ko)}</b>}
 {mode<2||shown?<span>{clip.ja}</span>:<span>音だけを頼りに入力</span>}</div>
 <div className="typedEcho" data-miss={bad} lang="ko">{written(clip.ko,position)}<i/></div>
 <div role="status">{state==='error'||state==='missing'?<><span>再生できません。記録はつきません。</span><button onClick={()=>play()}>再試行</button><button onClick={next}>別の問題</button></>:state==='silent'?(prefs.muted||!prefs.master||!prefs.speech?<button onClick={()=>update({muted:false,master:prefs.master||70,speech:prefs.speech||80})}>音量を戻す</button>:'▶ で再生をやり直せます'):playing?'耳をすませて…':state==='complete'?(bad?'大丈夫。同じ位置から打ち直せます。':'半角英数で入力　·　句読点は不要　·　空白は Space'):'▶ を押して、最後まで聴こう'}</div>
 <div className="earKeys">{rows.map(row=><div key={row}>{[...row].map(k=><button key={k} aria-label={k} onClick={()=>{press(shift&&shifted[k]?k:k.toLowerCase());toggle(false)}} data-hit={last.toUpperCase()===k}><small>{k}</small>{shift&&shifted[k]||jamo[k]}{shifted[k]&&<sup>{shift?jamo[k]:shifted[k]}</sup>}</button>)}</div>)}<button aria-pressed={shift} onClick={()=>toggle(!shift)}>⇧ Shift</button> <button onClick={()=>press(' ')}>スペース</button></div>
 </>}
 </div></div>
}

export default function Chapel({exit,study}:{exit:()=>void,study:()=>void}){
 useClips()
 const {prefs,update}=useOptions()
 const [mode,pick]=useState(1),[index,choose]=useState(0)
 const [game,start]=useState(false)
 const pool=speech.lessons
 const entered=useRef(false)
 function begin(){
   speech.stop()
   update({muted:false})
   const retry=entered.current
   if(mode===2&&pool.length>1){
     const offset=retry?1+Math.floor(Math.random()*(pool.length-1)):Math.floor(Math.random()*pool.length)
     choose(retry?index+offset:offset)
   }else choose(0)
   entered.current=true
   start(true)
 }
 useEffect(()=>{audio.change(16);return ()=>speech.leave()},[])
 function leave(){speech.stop();if(game)start(false);else exit()}
 useEffect(()=>{
   function escape(e:KeyboardEvent){
     if(e.key!=='Escape'||e.target instanceof HTMLSelectElement)return
     e.preventDefault()
     if(accept(e))leave()
   }
   window.addEventListener('keydown',escape)
   return ()=>window.removeEventListener('keydown',escape)
 })
 return <div className="chapel">
 <div className="academyBar"><h2>♫　共鳴の聖堂</h2><button onClick={()=>update({muted:!prefs.muted})}>音 {prefs.muted?'なし':'あり'}</button><button onClick={study}>自習室</button><button onClick={leave}>{game?'聖堂へ':'校内へ'}</button></div>
 {game&&pool.length?<Listen key={index} mode={mode} clip={pool[index%pool.length]} next={()=>choose(index+1+(mode===2?Math.floor(Math.random()*Math.max(1,pool.length-1)):0))} back={()=>start(false)}/>:
 <div className="earGate">
 <i className="teacher"/>
 <h2>ことばの響きを、魔法に。</h2><p>韓国語を聴いて、두벌식 で打ってみよう。</p>
 <div className="earModes">{[...modes,'Expert'].map((s,i)=><button key={s} autoFocus={i===mode} disabled={i===3} aria-pressed={i===mode} onClick={()=>pick(i)}>{s}<small>{['韓国語 ＋ 訳','日本語訳','音声のみ','会話・収録待ち'][i]}</small></button>)}</div>
 <Ledger/>
 {!pool.length?<><p>音声を準備しよう</p><Pack/></>:<>
 <p>聞き取り {pool.length}問　·　教材音量で再生</p>
 <button className="primary" onClick={begin}>音を出して始める　→</button>
 {!entered.current&&<Caption role="teacher"/>}</>}
 </div>}
 </div>
}
