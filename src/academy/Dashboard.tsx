import {useState} from 'react'
import {rows,shifted} from '../hangul.ts'
import {glyph} from '../questions.ts'
import {localDay,shiftDay} from '../trends.ts'
import {levels} from '../Hints.tsx'
import {codes,empty,load,median,merge,names,problem,weak} from './mastery.ts'
import {records,ranks} from './training.ts'

const signs=['·','!','△','○','◎','★']
const percent=(n:number,d:number)=>d?Math.round(100*n/d)+'%':'—'
const speed=(a:number[])=>a.length?median(a)+'ms ×'+a.length:'—'
export function Dashboard({train}:{train:(k:string)=>void}){
 const [s]=useState(load)
 const [k,choose]=useState(weak(s)??'j')
 const [show,set]=useState(!!shifted[k])
 const [period,span]=useState(0)
 const [pair,filter]=useState('')
 const dates=s.days.filter(d=>d.keys[k]&&(!period||d.date>=shiftDay(localDay(),1-period)))
 const condition=(d:typeof dates[number])=>d.mode+' ／ '+[...levels,'思い出す'][d.guide-1]+(d.help?'・支援あり':'・支援なし')
 const pairs=Array.from(new Set(dates.map(condition)))
 const a=dates.filter(d=>condition(d)===(pairs.includes(pair)?pair:pairs[0])).sort((a,b)=>a.date.localeCompare(b.date))
 const p=a.reduce((r,d)=>merge(r,d.keys[k]),empty())
 const q=s.keys[k],mastered=codes.filter(c=>s.keys[c]?.grade===5).length
 const mixes=Object.entries(p.mix).sort((a,b)=>b[1]-a[1]).slice(0,3)
 const best=records().best
 return <div className="dashboard">
 <div className="bookTabs"><button onClick={()=>set(!show)} aria-pressed={show}>⇧ Shift</button>　習得図鑑　{mastered} / 33　{mastered===33?'★ 全鍵の魔法使い':''}　{best>0?'称号　'+ranks[best]+'級魔法使い':''}</div>
 <div className="heat">{rows.map(r=><div key={r}>{[...r].map(c=>{
   const t=show&&shifted[c]?c:c.toLowerCase(),g=s.keys[t]?.grade??0
   return <button key={t} data-grade={g} aria-pressed={t===k} onClick={()=>choose(t)}>
   <small>{t===c?'⇧':''}{c} {signs[g]}</small>{glyph(t)}</button>
 })}</div>)}</div>
 <div className="legend">{names.map((name,i)=><span key={name} data-grade={i}>{signs[i]} {name}</span>)}</div>
 <div className="statsRow"><div>
 <h2>{glyph(k)} ／ {shifted[k]?'Shift + ':''}{k.toUpperCase()}　{names[q?.grade??0]}　<small>全条件 {q?.n??0}試行 · 自力成功 {q?.dates.length??0}日{q?.dates.length===32?'以上':''}</small></h2>
 <div>{[1,7,30,0].map((n,i)=><button key={n} aria-pressed={period===n} onClick={()=>span(n)}>{['今日','7日','30日','累計'][i]}</button>)}
 <select aria-label="モード・ガイド" value={pairs.includes(pair)?pair:pairs[0]??''} onChange={e=>filter(e.target.value)}>{pairs.length?pairs.map(v=><option key={v}>{v}</option>):<option value="">記録なし</option>}</select></div>
 <p>初打成功 {p.ok} / {p.n}（{percent(p.ok,p.n)}）　自力 {p.solo} / {p.n}（{percent(p.solo,p.n)}）</p>
 <p>中央値　初打 {speed(p.start)}　途中 {speed(p.next)}</p>
 <p>復習予定 {q?.due??'—'}　打ち直し {p.retries}</p>
 <p>混同 {mixes.map(([c,n])=>glyph(c)+' ×'+n).join('、')||'—'}　支援 {p.hints}　未完 {p.unfinished}</p></div>
 <div><small>初打成功率の推移　0〜100%</small>
 <div>{a.slice(-2).map(d=><small key={d.date}>{d.date.slice(5)}　{d.keys[k].ok}/{d.keys[k].n}　</small>)}</div>
 <div className="bars">{a.slice(-30).map(d=><i key={d.date} title={d.date+'　'+d.keys[k].ok+'/'+d.keys[k].n} style={{height:percent(d.keys[k].ok,d.keys[k].n)}}/>)}</div>
 <small>{a.length?a.slice(-30)[0].date+' 〜 '+a.at(-1)!.date:'まずは一文字から'}</small>
 <button className="primary" onClick={()=>train(k)}>このキーを特訓</button></div></div>
 <small>{problem||'条件別は直近300記録枠、推移は直近30練習日。未観測は「—」。'}</small>
 </div>
}
