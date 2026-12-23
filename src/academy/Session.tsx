import {Pronounce} from '../resonance/Voice.tsx'
import {useLayoutEffect,useReducer,useRef,useState} from 'react'
import {Avatar,useGrowth} from '../Avatar.tsx'
import {receipts,warning} from '../growth.ts'
import {audio} from '../sound.ts'
import {useOptions} from '../Options.tsx'
import {HintBar,hints,Keyboard} from '../Hints.tsx'
import {physical,partial} from '../guided.ts'
import {glyph} from '../questions.ts'
import {StudyBackdrop} from './Weather.tsx'
import {problem} from './mastery.ts'
import {halls,icons,rank,ranks,type Training} from './training.ts'

type Props={g:Training,back:()=>void,retry:()=>void}
function Exam({g}:{g:Training}){
 const a=g.axes,old=g.lastWeek??g.previous.tests[0]
 const dims=[['正打KPM',a.kpm,a.keys,220],['音節/分',a.spm,a.letters,80],['誤打率 %',a.keys?a.error:null,a.keys,100],['自力率 %',a.letters?a.solo:null,a.letters,100],['終声 ms',a.tail,a.tailN,180],['複合母音 ms',a.vowel,a.vowelN,300]] as const
 function dot(i:number,s:number){return (90+Math.sin(i*Math.PI/3)*s*70)+','+(90-Math.cos(i*Math.PI/3)*s*70)}
 const points=dims.map(([,v,,max],i)=>v===null?null:dot(i,Math.min(1,i>=4?max/Math.max(v,1):i===2?1-v/max:v/max)))
 return <><div className="reportGrid">
 <svg viewBox="0 0 180 180" role="img" aria-label="6軸の成績。上から時計回り">
 {[1,.75,.5,.25].map(s=><polygon key={s} points={dims.map((_,i)=>dot(i,s)).join(' ')} stroke="#ffd582" fill="#5772cf29"/>)}
 {points.every(Boolean)&&<polygon points={points.join(' ')} fill="#38ffba89" stroke="#7affcf" strokeWidth="2"/>}
 {points.map((v,i)=><g key={i}><text x={dot(i,1.18).split(',')[0]} y={dot(i,1.18).split(',')[1]} textAnchor="middle" dominantBaseline="central" fill="white" fontSize="11">{i+1}</text>{v&&<circle cx={v.split(',')[0]} cy={v.split(',')[1]} r="4" fill="#a5ffe9"/>}</g>)}</svg>
 <div>{dims.map(([name,v,n],i)=><div key={i}>{i+1}　{name}　{v===null?'—':+v.toFixed(1)}　(n={n})</div>)}</div></div>
 <small>外周　220打・80音節・誤打0%・自力100%・180 / 300ms以下</small>
 {old&&<p>{g.lastWeek?'先週':'前回'} {old.date}　{ranks[rank(old.a)]} ／ {old.a.kpm} KPM</p>}</>
}
const wins=['今日の一歩！','浄化完了','魔力大放出！','連続記録','残像を刻んだ！','星座完成','終楽章','試験終了','清書完成']
function Result({g,retry,back}:Props){
 useGrowth()
 const xp=receipts.get(g),i=g.id
 const prev=g.previous.ghost.at(-1)
 return <div className="schoolPanel diploma"><i className="teacher"/><i className="student"/><div className="sealBurst">{g.official&&i===7?ranks[rank(g.axes)]:icons[i]}</div>
 {g.official&&<div aria-hidden="true" className="medalDust">{Array.from({length:16},(_,n)=><i key={n} style={{transform:'rotate('+n*22.5+'deg)'}}><span>{n%3?'✦':icons[i]}</span></i>)}</div>}
 <h2>{g.official?wins[i]:g.support&&i===5?'ヒント練習':'ここまでの練習'}　{g.official&&i===7&&ranks[rank(g.axes)]}</h2>
 {g.promoted&&<p>✦ 初昇級！　称号「{ranks[rank(g.axes)]}級魔法使い」獲得</p>}
 {i===7&&g.official?<Exam g={g}/>:<>
 <p>{g.completed}文字　{g.ime?'韓国語IME':g.hits+'正打　最高 '+g.run.best+' 連続'}</p>
 {i===1&&g.official&&<p>{glyph(g.key)}　最後の語　{g.run.flawed||g.support?'もう一度練習しよう':'自力で成功！'}</p>}
 {i===4&&g.official&&<p>{(g.elapsed/1000).toFixed(1)}秒　{prev?'前回 '+(prev/1000).toFixed(1)+'秒':'初回走'}</p>}
 {i===6&&<p>拍にぴったり　{g.beatHits} / {g.hits}</p>}
 {!i&&<p>少しずつで大丈夫。おつかれさま！</p>}</>}
 <p>{xp&&'+'+xp.xp+' EXP　'}{g.unsaved?'記録を保存できませんでした':problem||warning()}</p>
 <button className="primary" autoFocus onClick={retry}>もう一度</button> <button onClick={back}>戻る</button></div>
}
function Ink({g,redraw}:{g:Training,redraw:()=>void}){
 const composing=useRef(false),input=useRef<HTMLInputElement>(null)
 function submit(){
   if(composing.current||!input.current)return
   if(g.submit(input.current.value)){audio.school(8);input.current.value=''}
   input.current.focus();redraw()
 }
 return <div className="ink"><input autoFocus ref={input} defaultValue={g.draft} onInput={e=>{g.draft=e.currentTarget.value}} aria-label="韓国語の答え" autoComplete="off" lang="ko" onCompositionStart={()=>{composing.current=true}} onCompositionEnd={()=>{composing.current=false}}
 onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229&&!e.repeat){e.preventDefault();submit()}}}/><button onClick={submit}>提出</button>
 <p>{g.imeWrong?'空白とつづりを見直そう':'変換を確定して提出　·　打鍵の評価なし'}</p></div>
}
export function Session(props:Props){
 const {g,back}=props
 const [,redraw]=useReducer(v=>v+1,0)
 const [miss,mark]=useState(false)
 useLayoutEffect(()=>{mark(false)},[g])
 const {prefs,update}=useOptions()
 const r=g.run,id=g.id
 function pause(){
   g.paused=!g.paused
   g.freeze(g.paused||document.hidden,performance.now());redraw()
 }
 useLayoutEffect(()=>{
   if(id===6)g.beatClock=()=>audio.musicBeat()
   g.last=performance.now()
   function sync(){g.freeze(document.hidden||g.paused,performance.now());redraw()}
   sync()
   const timer=g.timed||id===4||id===6?setInterval(()=>{
     if(!g.done&&!g.stopped){g.tick(performance.now());redraw()}
   },id===6?32:100):undefined
   document.addEventListener('visibilitychange',sync)
   return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',sync)}
 },[g,id])
 useLayoutEffect(()=>{
   audio.change(0)
   if(g.done)audio.school(id,g.official)
   else if(!g.paused)audio.change(7+id)
 },[g,id,g.done,g.paused])
 useLayoutEffect(()=>{
   function key(e:KeyboardEvent){
     if(document.hidden||e.isComposing||e.keyCode===229)return
     if(e.key==='Escape'&&!e.repeat){e.preventDefault();if(g.done)back();else pause();return}
     if(g.done||g.stopped||g.ime||e.target instanceof HTMLSelectElement)return
     if(e.code==='Slash'&&!e.repeat&&g.guide!==1){e.preventDefault();g.help();redraw();return}
     const code=physical(e)
     if(!code||code===' '&&e.target instanceof HTMLButtonElement&&r.expected!==' ')return
     e.preventDefault()
     if(e.target instanceof HTMLButtonElement)e.target.blur()
     const result=g.input(code,performance.now())
     mark(result==='miss')
     if(result==='strike')audio.school(id)
     else if(result)audio.play(result==='miss'?'miss':'spark')
     redraw()
   }
   window.addEventListener('keydown',key)
   return ()=>window.removeEventListener('keydown',key)
 })
 const ghost=g.previous.ghost.filter(t=>t<=g.elapsed).length
 const guide=hints(g.guide,g.peek),part=r.part
 const label=g.continuous?g.count+'文字':g.ime?'韓国語IME':id===8?'組立練習':g.timed?'残り '+g.remaining+' 秒':id===3?'連続 '+r.combo:id===6?'拍 '+g.beatHits:r.completed+' / '+r.course.count+' 問'
 return <div className="training" data-hall={id} data-done={g.done}>
 {!id&&!g.done?<StudyBackdrop n={g.count}/>:<div className="hallPlate"/>}
 {g.done?<Result {...props}/>:<>
 <div className="academyBar"><h2>{icons[id]} {halls[id]}</h2><b>{label}</b>
 {!g.paused&&id===0&&g.guide!==7&&<Pronounce ko={r.current.ko}/>}
 <button onClick={()=>update({muted:!prefs.muted})}>音 {prefs.muted?'なし':'あり'}</button>
 <button onClick={pause}>{g.paused?'再開':'一時停止'}</button>
 <button onClick={()=>{g.finish();redraw()}}>終了</button></div>
 {g.paused?<div className="schoolPanel">ひと休み　<button autoFocus onClick={pause}>続ける</button></div>:part&&<>
 {!!id&&<div className="sceneCast" data-hits={!!r.hits}>
 {id===4&&g.previous.ghost.length>0&&<div className="runner ghostRun" style={{left:5+70*ghost/r.total+'%'}}><Avatar/></div>}
 {id===4&&<div className="raceTrack"><div>自分 <progress value={r.hits} max={r.total}/></div>{!!g.previous.ghost.length&&<div>残像 <progress value={ghost} max={r.total}/></div>}</div>}
 {id===2&&<progress className="firePower" aria-label="炉の熱" value={Math.min(r.combo,30)} max={30}/>}
 <div className="runner" style={{left:id===4?5+70*r.hits/r.total+'%':'10%'}}><div className="castPose" key={id===4?0:r.hits}><Avatar/></div></div>
 {(id===1||id===3)&&<i className="schoolMonster" key={r.hits}/>}
 {id===5&&<svg className="starTower" viewBox="0 0 300 100" aria-label={r.completed+' 星'}>{['28,66','82,28','140,70','207,38','267,57'].map((xy,n,a)=><g key={n}>{n>0&&<polyline points={a[n-1]+' '+xy} stroke={n<r.completed?'#ffdd70':'#d1d2fb'} strokeWidth="2" strokeDasharray={n<r.completed?'0':'4'}/>}<text textAnchor="middle" dominantBaseline="central" x={xy.split(',')[0]} y={xy.split(',')[1]}>{n<r.completed?'★':'☆'}</text></g>)}</svg>}
 {id===6&&<div className="rhythm" data-lit={Math.min(g.phase,1-g.phase)<.2}><i style={{transform:'scale('+(2-g.phase)+')'}}/>♫</div>}
 {id===2&&<div className="sunFire" style={{opacity:Math.min(1,r.combo/14)}}/>}
 {r.hits>0&&[1,2,3,7].includes(id)&&<i className="spellRay" key={r.hits}/>}
 <b>{id===4?(g.previous.ghost.length?'残像 '+ghost:'初回走')+' ／ '+r.hits+' 打':id===6?'100 BPM':id===5?(g.support?'練習':'星を結ぼう'):r.combo+' COMBO'}</b></div>}
 <div className="incantation" data-size={prefs.size} data-long={r.current.ko.length>7} data-xl={r.current.ko.length>13}>
 <div lang="ko">{r.line.words.flat().map(p=><span key={p.start+p.char} data-past={p.end<=r.index&&!g.ime} aria-current={!g.ime&&p===part?'step':undefined}>{p.char}</span>)}</div>
 {prefs.translation&&<p>{r.current.ja}</p>}
 {!g.ime&&<b>{miss?'もう一度　':''}{r.expected===' '?'空白 → Space':(partial(part.char,r.index-part.start)||'＿')+(guide.breakdown?'　→ '+glyph(r.expected)+((guide.letters||g.peek)?'  '+(/[A-Z]/.test(r.expected)?'Shift + ':'')+r.expected.toUpperCase():''):'')}</b>}
 </div>
 {g.ime?<Ink g={g} redraw={redraw}/>:<div className="schoolKeys">
 {guide.keyboard&&<Keyboard target={r.expected.toUpperCase()} shift={/[A-Z]/.test(r.expected)&&guide.highlight} guide={guide}/>}
 {!id?<HintBar level={g.guide} choose={n=>{g.freeGuide=n;g.peek=false;g.tutor.switch(n,g.elapsed);redraw()}} temporary={g.peek} toggle={()=>{g.help();redraw()}}/>:
 ![4,7].includes(id)&&<button onClick={()=>{g.help();redraw()}}>{g.peek?'閉じる':g.id===5?'ヒント /（練習扱い）':'ヒント /'}</button>}
 </div>}</>}
 </>}
 </div>
}
