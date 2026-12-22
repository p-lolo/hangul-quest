import {expect,it,vi} from 'vitest'
import {Instruments,type Note} from './instruments.ts'
import {score,tempo} from './score.ts'
import {flourish,impactTime,signal,type Card} from './signals.ts'

function bar(song:number,city:number,level:number,index=0){
  const notes:Parameters<Note>[]=[]
  for(let i=0;i<16;i++)score(song,city,index*16+i,level,(...args)=>notes.push(args))
  return notes
}

it('scores all 32 bars in every city with finite notes and a distinct refrain',()=>{
  for(const song of [2,3])for(const city of [0,1,2]){
    expect(tempo(song,city)).toBeGreaterThanOrEqual(145)
    expect(tempo(song,city)).toBeLessThanOrEqual(165)
    expect(bar(song,city,2,16)).not.toEqual(bar(song,city,2))
    for(let index=0;index<32;index++){
      const notes=bar(song,city,2,index)
      expect(notes.length).toBeGreaterThan(0)
      expect(notes.every(([p,t,d,v])=>Number.isFinite(p)&&t>=0&&d>0&&v>0)).toBe(true)
    }
  }
})

it('adds percussion then counterpoint, leaving the café arrangement unchanged',()=>{
  const normal=bar(2,0,0)
  const first=bar(2,0,1)
  const second=bar(2,0,2)
  expect(first.filter(n=>n[4]==='noise').length).toBeGreaterThan(normal.filter(n=>n[4]==='noise').length)
  expect(second.filter(n=>n[4]==='reed').length).toBeGreaterThan(first.filter(n=>n[4]==='reed').length)
  expect(bar(4,0,0)).toEqual(bar(4,0,2))
})

it('uses seven distinct cues with a single impact on a simultaneous victory',()=>{
  const cards:Card[]=['10A','10B','20A','20B','30A','30B','30R']
  const cues=new Set<string>()
  for(const card of cards){
    const notes:Parameters<Note>[]=[]
    flourish((...args)=>notes.push(args),card)
    cues.add(JSON.stringify(notes))
    expect(notes.some(([,after])=>after===impactTime(card))).toBe(true)
    notes.length=0
    flourish((...args)=>notes.push(args),card,'perfect')
    expect(notes.filter(n=>n[5]===29)).toHaveLength(1)
  }
  expect(cues.size).toBe(7)
})

it('stops a queued note before its start instead of fading from default gain',()=>{
  const gain={value:1,setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()}
  const source={frequency:gain,start:vi.fn(),stop:vi.fn(),connect:vi.fn()}
  const context={
    sampleRate:100,currentTime:2,createPeriodicWave:vi.fn(),createBuffer:()=>({getChannelData:()=>new Float32Array(100)}),
    createOscillator:()=>source,createGain:()=>({gain,connect:vi.fn()})
  }
  const synth=new Instruments(context as unknown as AudioContext)
  synth.instrument('music',{} as GainNode,2)(60,.1,.3,.2)
  synth.cut('music')
  expect(gain.value).toBe(0)
  expect(source.start).toHaveBeenCalledWith(2.1)
  expect(source.stop).toHaveBeenLastCalledWith(2)
})

it('softens rapid taps without delaying the key, syllable or word accent',()=>{
  for(const cue of ['spark','star','strike'] as const){
    const normal:Parameters<Note>[]=[],rapid:Parameters<Note>[]=[]
    signal((...n)=>normal.push(n),cue)
    signal((...n)=>rapid.push(n),cue,true)
    expect(rapid.map(n=>n[1])).toEqual(normal.map(n=>n[1]))
    expect(rapid.find(n=>n[4]==='noise')![3]).toBeLessThan(normal.find(n=>n[4]==='noise')![3])
  }
})

it('reserves the two steam whistle blasts for the rare train',()=>{
  for(const card of ['30A','30B','30R'] as const){
    const notes:Parameters<Note>[]=[]
    flourish((...n)=>notes.push(n),card)
    const blasts=new Set(notes.filter(n=>n[4]==='whistle').map(n=>n[1]))
    expect([...blasts]).toEqual(card==='30R'?[.18,.365]:[])
    expect(notes.some(n=>n[4]==='bass'&&n[2]>.35)).toBe(true)
  }
})
