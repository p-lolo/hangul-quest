import {LineMap,arrows,Story} from './RailMap.tsx'
import {bosses} from './scenery.ts'
import {lines,lineOf,advice,earned,open,percent,resume,stars,type RecordBook} from './progress.ts'
import {cities,code,route} from './route.ts'
import {useEffect,useState} from 'react'
import {bestFor,historyPrefix,readHistory} from './history.ts'
import {rate,timing,type Difficulty} from './adventureScore.ts'
import './atlas.css'
import './boarding.css'

// Anchor points on the night illustration, in the railway SVG's coordinate system.
const points=[[167,395],[507,316],[803,515]]
const track='M167 395 C290 395 263 491 362 458 S393 316 507 316 S562 638 803 515'
const enemyArt=['mimic','gate','slime']
type Jump=(i:number)=>void

function LineArt(){
  return <svg className="atlasLine" viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true">
    <path d={track} stroke="#562134" strokeWidth="18"/>
    <path d={track} stroke="#ffad29" strokeWidth="14"/>
    <path d={track} stroke="#a54a20" strokeWidth="9"/>
    <path d={track} stroke="#ffffc0" strokeWidth="9" strokeDasharray="8 3"/>
    <g className="nightTrain" style={{offsetPath:`path("${track}")`}}>
      <g fill="#ffebda" opacity=".95">
        <path d="M10-34h14v-5H10v3h-9v7h9zM-3-42h-15v5h-8v6h18v-5h5zM-30-37h-10v6h-8v5h11v-6h7z"/>
      </g>
      <g strokeWidth="2.5" strokeLinejoin="round" stroke="#381e3e" fill="#ffc75d">
        <path d="M-57-25H5v17h19v-15h-4v-6h17v6h-4v10h6l8 13h-104z"/>
        <path fill="#47416e" d="M-55-22h28v17h-28zM-20-22H1v12h29v6h-50z"/>
        <path fill="#fffadd" d="M-52-19h8v10h-8zM-40-19h8v10h-8zM-16-19h12v10h-12z"/>
        {[-48,-34,-12,8,23].map(x=><circle key={x} cx={x} cy="-2" r={x===-12?9:6}/>)}
        <circle cx="36" cy="-9" r="5" fill="#fffde5"/>
      </g>
    </g>
  </svg>
}

function Scrollwork(){
  return <svg aria-hidden="true" className="atlasTrim" viewBox="0 0 82 82">
    <path fill="none" stroke="currentColor" strokeWidth="2" d="M3 80V29Q25 28 30 3H80M9 46Q55 47 44 16Q38 9 35 16Q33 25 48 26Q55 26 65 9M9 67Q41 32 17 35Q8 37 16 43Q57 56 45 10"/>
    <path fill="currentColor" d="M19 21l-8-2-3-10 11 3zm10 2 4 7-4 8-4-8zm31-8L72 6H60zM15 60 6 72V60zM8 76l4-6 4 6-4 5zM76 8l5 4-5 4-6-4z"/>
  </svg>
}

const guides={
  Easy:'字母・英字と位置を常に表示',
  Normal:'2秒で字母、4秒で位置、6秒で英字',
  Hard:'キーボードもヒントもなし'
}
const modes=['Easy','Normal','Hard'] as const

function scores(){
  try{return readHistory()}catch{return null}
}

export function MapView({book,city,select,jump,airport,difficulty,choose,retry}:{
  airport:()=>void,book:RecordBook,city:number,select:Jump,jump:Jump,
  difficulty:Difficulty,choose:(value:Difficulty)=>void,retry:number|null
}){
  const [history,refresh]=useState(scores)
  useEffect(()=>{
    function sync(e:StorageEvent){
      if(!e.key||e.key.startsWith(historyPrefix))refresh(scores())
    }
    window.addEventListener('storage',sync)
    return ()=>window.removeEventListener('storage',sync)
  },[])
  const [preview,peek]=useState<number|null>(null)
  const line=lineOf(city)
  const current=resume(book,line)
  const total=earned(book,city)
  const first=city*5
  const boss=first+4
  const next=advice(book,city)
  const unlocked=open(book,first)
  const target=retry??(Math.floor(current/5)===city||!unlocked?current:next.index)
  const highlighted=preview??target
  const message=!unlocked?cities[Math.floor(current/5)].name+'から順に進もう。次の街はボス撃破 ＋ ★10':
    !open(book,boss)?'ボス解放　4面クリア ＋ ★8':
    total===15?'全5面で星3つ！':book[boss]&&total>=10?'街をクリア！':
      (city===2?'第1章クリア':lines[line].stops.at(-1)===city?'ルート攻略':'次の街')+'　ボス撃破 ＋ ★10'
  return <div className="atlas">
    <div className="stationMap">
      <div className="mapArt" onKeyDown={e=>arrows(e,'.port')}>
        {line?<><LineMap book={book} line={line} city={city} select={select}/>
          {unlocked&&<div className="story"><Story text={route[highlighted].intro}/></div>}</>:<>
        <LineArt/>
        {cities.slice(0,3).map(({name},i)=>{
          const here=i===Math.floor(current/5)
          const count=earned(book,i)
          const status=!open(book,i*5)?'未解放':count===15?'完全攻略':book[i*5+4]&&count>=10?'クリア':'挑戦中'
          const [x,y]=points[i]
          return <button key={i} className="port" style={{left:x/10+'%',top:y/7.2+'%'}}
            aria-pressed={i===city} onClick={()=>select(i)}>
            {here && <span className="traveler"><span>現在地</span></span>}
            <i aria-hidden="true"/>
            <b>{name}</b>
            <span>{status}　★ {count}/15</span>
          </button>
        })}</>}
        <div className="mapKey">
          <details>
            <summary>星と王冠の条件</summary>
            <div>半角英数で子音→母音の順に入力。<br/>Normal は思い出す時間の後にヒント。<br/>初回打鍵正確率で星を獲得<br/>★ 完走　★★ 90%　★★★ 97%<br/>
            王冠は Hard で全打鍵を一発正解。<br/>速さと正確さでランク D〜SSS。<br/>時間とランクは星・王冠に影響しません。</div>
          </details>
          {city===0 && <button className="classic" onClick={airport}>空港バトル</button>}
        </div>
      </div>
      <div className="tripOptions">
        <div className="ticketModes" role="radiogroup" aria-label="冒険の難易度" aria-describedby="timingNote">
          {modes.map(mode=>{
            const best=history&&bestFor(history,highlighted,mode)
            const {grace}=timing(mode,2)
            return <label key={mode} data-mode={mode}>
              <span>
                <input type="radio" name="difficulty" value={mode} aria-label={mode} aria-describedby={'guide'+mode}
                  checked={difficulty===mode} autoFocus={difficulty===mode} onChange={()=>choose(mode)}/>
                {mode}
              </span>
              <span className="ticketGuide" id={'guide'+mode}>
                <span>{guides[mode]}</span>
                <span>2打は{grace/1000}秒まで満点</span>
                <span className="stageBest">{code(highlighted)} ベスト <b>{best?best.rank+' '+rate(best.points,best.max):history?'未挑戦':'読込不可'}</b></span>
              </span>
            </label>
          })}
        </div>
        <div className="boarding">
          <div id="timingNote">時間でスコアは下がります。0点でも最後まで打てます。<br/>1ミスごとにその文字の時間点から20%引きます。</div>
          <button onClick={()=>jump(target)}>冒険を続ける　{!unlocked&&cities[Math.floor(target/5)].name+' '}{code(target)} →</button>
        </div>
      </div>
    </div>
    <section className="dest" onKeyDown={e=>arrows(e,'.stop:enabled')} data-guardian={enemyArt[city]??'voyage'} aria-label="ステージ選択">
      <Scrollwork/><Scrollwork/><Scrollwork/><Scrollwork/>
      <div className="guardian" key={city}>
        <span>✦　第 {city+1} の街のボス　✦</span>
        <h3>{cities[city].enemy}</h3>
        <div className="emblem" aria-hidden="true">
          <div className="orbit"/><div className="portrait" style={line?{backgroundImage:'url("'+bosses[city]+'")'}:undefined}/>
          {[0,1,2,3,4,5,6,7].map(i=><i key={i} style={{left:(i%2?78:7)+(i*7)%16+'%',top:6+((i*23)%72)+'%',animationDelay:-i*.26+'s'}}>✦</i>)}
        </div>
      </div>
      <h2 aria-live="polite">{cities[city].name} <span lang="ko">{cities[city].ko}</span><b>★ {total}/15</b></h2>
      <progress max={15} value={total} aria-label="街の達成度"/>
      {route.slice(first,first+5).map((stage,j)=>{
        const i=first+j
        const best=book[i]
        const available=open(book,i)
        const score=stars(best)
        const record=history&&bestFor(history,i,difficulty)
        return <button className="stop" key={i} disabled={!available} onClick={()=>jump(i)}
          onMouseEnter={()=>peek(i)} onMouseLeave={()=>peek(null)} onFocus={()=>peek(i)} onBlur={()=>peek(null)}
          aria-current={target===i?'step':undefined}>
          <b>{code(i)}</b>
          <span>{stage.name}{best?.crown?' 👑':''}
            <small>{stage.count}問・教材Lv.{stage.difficulty} <span>{best?'最高正確率 '+percent(best):available?'挑戦する →':'未解放'}</span></small>
          </span>
          <span className="gold"><span aria-label={score+'つ星'}>{'★'.repeat(score)}<i>{'☆'.repeat(3-score)}</i></span>
            {record?<small>{difficulty} {record.rank}</small>:best&&<small>再戦 →</small>}</span>
        </button>
      })}
      <div className="condition">{message}
        {unlocked && total<15 && <div>{next.message}</div>}
      </div>
    </section>
  </div>
}
