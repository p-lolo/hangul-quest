import {material} from './academy/mastery.ts'
import {useTracker} from './academy/useTracker.ts'
import {Pronounce} from './resonance/Voice.tsx'
import {HistoryRun} from './history.ts'
import {useHistory} from './useHistory.ts'
import {HistoryButton} from './Journal.tsx'
import {useLayoutEffect,useReducer,useState} from 'react'
import {useTutor} from './useTutor.ts'
import {Syllable} from './Book.tsx'
import {Recommended} from './GuideGame.tsx'
import {Reflection} from './Reflection.tsx'
import type {Course} from './guided.ts'
import {HintBar,Keyboard} from './Hints.tsx'
import {accept,fingers} from './lesson.ts'
import {courses,glyph} from './questions.ts'
import {audio} from './sound.ts'
import {Controls,useOptions} from './Options.tsx'
import {clock,Run,type Plan} from './run.ts'
import {dictionary} from './vocabulary.ts'

type Controls={play:(p:Plan)=>void,home:()=>void,setup:()=>void,next:(index:number)=>void}
function Results({run,controls,plan}:{run:Run,controls:Controls,plan:Plan}){
  const {ime,completed,correct,misses,missed}=run
  const {course}=plan
  const stats=[
    ['完了問題',completed+'問'],[ime?'初回正解':'正解打鍵',correct],[ime?'誤答':'誤打鍵',misses],
    ['プレイ時間',clock(run.elapsed)],[ime?'回答 / 分':'打鍵 / 分',run.speed],['最大連続正解',run.best+(ime?'問':'打')]
  ]
  return <section className="results">
    <small>RESULT　/　{plan.name}</small>
    <h2>{run.finish}</h2>
    {ime && run.graded!==null && <p>最後の回答　{run.graded?'✓ 正解':'おしい！'}　{run.current}</p>}
    <div className="rate">{ime?'初回正解率':'正確率'} <strong>{run.accuracy}</strong></div>
    <dl>{stats.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
    <p>{ime?'間違えた単語':'間違えたキー'}　{[...(ime?missed:run.keys)].join(' · ')||'なし'}</p>
    <div className="actions">
      <button onClick={controls.home}>ホームへ戻る</button>
      <button onClick={controls.setup}>設定変更</button>
      <button onClick={()=>controls.play(plan)}>同じ設定でもう一度</button>
      {!!missed.size && <button onClick={()=>controls.play({name:'復習',pool:[...missed],review:true,
        settings:{...plan.settings,count:missed.size,minutes:0}})}>間違えた問題だけ復習（{missed.size}）</button>}
      {course!==undefined && run.lastQuestion && courses[course+1] &&
        <button onClick={()=>controls.next(course+1)}>次へ · {courses[course+1][0]} →</button>}
    </div>
  </section>
}

function Word({run,refresh,record}:{run:Run,refresh:()=>void,record:HistoryRun}){
  const [composing,compose]=useState(false)
  const [value,set]=useState('')
  const word=dictionary.get(run.current)!
  const graded=run.graded!==null
  return <div className="practice">
    <h1 lang="ko">{word.ko}</h1><p>{word.ja}</p>
    <div className="keyline">韓国語（2ボル式）で入力し、変換を確定してから回答しよう。</div>
    <input autoFocus aria-label="韓国語の回答" autoComplete="off" spellCheck={false} lang="ko" readOnly={graded}
      onCompositionStart={()=>compose(true)} onCompositionEnd={e=>{compose(false);set(e.currentTarget.value)}}
      onInput={e=>set(e.currentTarget.value)} />
    <div role="status">{graded?run.graded?'✓ 正解！':'おしい！ 見本と比べよう':
      composing?'変換中です':/[a-z]/i.test(value)?'ハングル入力に切り替えてください':'入力欄の Enter では採点しません'}</div>
    {graded?<button key="next" autoFocus onClick={()=>{run.proceed(performance.now());if(run.finish)record.finish();refresh()}}>次の単語へ →</button>:
      <button key="submit" disabled={composing||!value.trim()} onClick={()=>{
        if(document.hidden||composing||run.graded!==null)return
        const now=performance.now()
        run.answer(value,composing,now)
        if(run.graded!==null)record.answer(run.graded,word.ko)
        if(run.finish)record.finish(undefined,now)
        refresh()
      }}>回答する</button>}
  </div>
}

export function Practice({plan,controls,remember}:{plan:Plan,controls:Controls,remember:(n:number)=>void}){
  const [run]=useState(()=>new Run(plan,performance.now()))
  const [,refresh]=useReducer(n=>n+1,0)
  const syllables=!run.ime && /^[가-힣]$/.test(run.current)
  const [extra,practice]=useState<Course|null>(null)
  const [selected,choose]=useState(plan.settings.hint)
  const level=!syllables&&selected===7?1:selected
  const [temporary,peek]=useState(false)
  const {paused,finish,ime,completed,offset}=run
  const {prefs,visible}=useOptions()
  const tracker=useTracker('自由',paused||visible,!!finish)
  useLayoutEffect(()=>{
    audio.change(paused||finish?0:4)
    return ()=>audio.change(1)
  },[paused,finish])
  const {tutor,stage,recall,help,change,guide}=useTutor(syllables?run.current:'',level,temporary,paused||!!finish,plan.review)
  const hint=ime?6:level
  const [record]=useHistory(()=>new HistoryRun({
    kind:plan.course===undefined?'フリープレイ':'全キーレッスン',stage:plan.course,review:plan.review,
    ime,pool:plan.pool,goal:plan.settings.count,minutes:plan.settings.minutes,guide:hint
  }),hint,paused||!!finish||run.graded!==null)
  function toggle(){
    if(recall)help()
    else{tutor.setManual(!temporary);peek(!temporary)}
  }
  if(prefs.finger===2)guide.fingers=false
  useLayoutEffect(()=>{
    if(paused||finish) return
    const timer=window.setInterval(()=>{
      const second=Math.floor(run.elapsed/1000)
      run.tick(performance.now())
      if(run.finish)record.finish(tutor)
      if(run.finish || second!==Math.floor(run.elapsed/1000)) refresh()
    },200)
    function input(e:KeyboardEvent){
      if(document.hidden || document.querySelector('dialog[open]') || !accept(e,true)) return
      if(e.code==='Slash' && level>1 && !e.shiftKey){
        e.preventDefault()
        toggle()
      }
      if(!/^Key[A-Z]$/.test(e.code)) return
      const key=e.code.slice(3)
      const before=run.completed
      const now=performance.now()
      const expected=run.code[run.offset],char=run.current
      run.press(e.shiftKey?key:key.toLowerCase(),now)
      if(run.finish!=='時間終了'){
        record.key(key,!run.wrong,run.completed!==before)
        if(recall)tutor.tick(now)
        tracker.press(expected,e.shiftKey?key:key.toLowerCase(),char,level,tutor.assistedHere||temporary||level<6,!run.wrong,now,material(char),run.completed!==before)
        tutor.attempt(!run.wrong,now)
        if(run.completed!==before&&!run.finish)tutor.begin(run.current,selected,now)
      }
      if(run.finish)record.finish(tutor,now)
      audio.play(run.wrong?'miss':run.completed!==before?'strike':'spark')
      if(run.completed!==before) peek(false)
      refresh()
    }
    if(!ime) window.addEventListener('keydown',input)
    return ()=>{window.clearInterval(timer);window.removeEventListener('keydown',input)}
  },[run,level,paused,finish,ime,temporary,tutor,selected,record])
  if(extra)return <div className="playing"><Recommended course={extra} home={controls.home}/></div>
  if(finish){
    const pool=!ime?plan.pool.filter(ko=>/^[가-힣]$/.test(ko)).map(ko=>({id:ko,ko,ja:'',category:'音節'})):[]
    return <>
      <Results plan={plan} run={run} controls={controls}/>
      {pool.length?<Reflection record={record} tutor={tutor} pool={pool} start={(items,reasons)=>practice({items,reasons,count:items.length,pool})}/>:<HistoryButton record={record}/>}
    </>
  }
  const key=run.code[offset]
  const cap=key.toUpperCase()
  const shift=key===cap
  const pinky='OP'.includes(cap)?'左':'右'
  const {count}=plan.settings
  return <>
    <section className="round">
      <div className="toolbar">
        <b>{plan.name}</b>{!paused&&level!==7&&dictionary.has(run.current)&&<Pronounce ko={run.current} correct={ime&&run.graded===true}/>}{paused && <Controls/>}
        <button onClick={()=>{run.pause(performance.now());if(run.finish)record.finish(tutor);refresh()}}>{paused?'▶ 再開':'Ⅱ 一時停止'}</button>
        <button onClick={()=>{run.stop(performance.now());record.reward(tutor)
          if(run.finish==='時間終了'||(!run.limit&&!count))record.finish(tutor)
          refresh()}}>終了</button>
      </div>
      <div className="score">
        <span>完了 <b>{completed}{count?' / '+count:''}問</b></span>
        <span>正解 {run.correct}{ime?'問':'打'}</span>
        <span>{ime?'初回正解率':'正確率'} {run.accuracy}</span>
        <span>経過 {clock(run.elapsed)}{run.limit?' / '+clock(run.limit):''}</span>
      </div>
      {paused && <article><h2>ひと休み</h2>再開すると、続きから練習できます。</article>}
      <div hidden={paused}>
        {ime?<Word record={record} key={completed-Number(run.graded!==null)} run={run} refresh={refresh}/>:<>
          <HintBar recall={syllables} level={level} choose={n=>{change(n);choose(n);peek(false);remember(n)}} temporary={recall?tutor.manual:temporary} toggle={toggle}/>
          <article>
            <div className="target">
              <h1 lang="ko" key={completed}>{run.current}</h1>
              {syllables&&<Syllable value={run.current} offset={offset}/>}
              {!recall && (!count || completed+1<count) && <div>次 <span lang="ko">{run.next}</span></div>}
            </div>
            {guide.breakdown && run.code.length>1 && <div className="sequence">
              {[...run.code].map((k,i)=><span key={i} aria-current={i===offset?'step':undefined}>{i<offset?'✓ ':''}{glyph(k)}</span>)}
            </div>}
            <p>{run.wrong?'おしい！ ':''}
              {recall&&stage<2?(stage?'字母を順番に':'自分の力で思い出そう。2秒で字母、4秒で位置、6秒で英字') :guide.breakdown?<>{shift && (guide.fingers?pinky+'手の小指で':'')}{shift && 'シフト ＋ '}
                {guide.fingers && fingers[cap]+'で '}<b>{glyph(key)}{guide.letters?' · '+cap:''}</b> を押そう</>:
                `位置を思い出そう（${offset+1} / ${run.code.length}打）`}</p>
          </article>
          {guide.keyboard && <div data-veiled={recall&&stage<2}><Keyboard target={cap} guide={guide} shift={shift && guide.highlight}/></div>}
        </>}
      </div>
    </section>
    {!ime && <footer>半角英数で入力。人差し指は ㄹ と ㅓ に。シフトは反対の手の小指で押しながら打とう。</footer>}
  </>
}
