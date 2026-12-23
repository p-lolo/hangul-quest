import {expect,it} from 'vitest'
import type {Note} from './instruments.ts'
import {keyOffset,score,tempo} from './score.ts'
import {signal} from './signals.ts'
import {voyages} from './voyageScore.ts'

function render(song:number,city:number,level:number,bar=0){
  const notes:Parameters<Note>[]=[]
  for(let i=0;i<16;i++)score(song,city,bar*16+i,level,(...args)=>notes.push(args))
  return notes
}

it('plays seventeen distinct district melodies and rhythms with valid notes over the whole loop',()=>{
  expect(voyages).toHaveLength(17)
  expect(new Set(voyages.map(t=>t.melody.join(''))).size).toBe(17)
  expect(new Set(voyages.map(t=>t.bass)).size).toBe(17)
  for(const [index,t] of voyages.entries()){
    const city=index+3
    expect(t.changes).toMatch(/^[1-6]{16}$/)
    expect(t.bass).toMatch(/^[1-8.]{16}$/)
    expect(t.melody).toHaveLength(16)
    for(const bar of t.melody)expect(bar).toMatch(/^[1-9abc.-]{8}$/)
    expect(tempo(3,city)).toBeGreaterThan(tempo(2,city))
    expect(keyOffset(3,city)).toBe(keyOffset(2,city)-2)
    for(const song of [2,3]){
      expect(render(song,city,2,32)).toEqual(render(song,city,2))
      expect(render(song,city,2,16)).not.toEqual(render(song,city,2))
      for(let i=0;i<32;i++){
        const notes=render(song,city,2,i)
        expect(notes.some(n=>n[4]===t.lead)).toBe(true)
        expect(notes.every(([p,time,len,vol])=>
          p>=24&&p<=115&&time>=0&&time<.6&&len>.03&&len<2&&vol>0&&vol<.5)).toBe(true)
      }
    }
  }
})

it('keeps percussion, counterpoint, boss and stamp cues audible without changing practice music',()=>{
  for(let city=3;city<3+voyages.length;city++){
    const a=render(2,city,0),b=render(2,city,1),c=render(2,city,2)
    expect(b.filter(n=>n[4]==='cymbal').length).toBeGreaterThan(a.filter(n=>n[4]==='cymbal').length)
    expect(c.length).toBeGreaterThan(b.length)
    expect(render(3,city,0).length).toBeGreaterThan(a.length)
    for(const song of [1,4])expect(render(song,city,2)).toEqual(render(song,0,0))
  }
  const notes:Parameters<Note>[]=[]
  signal((...args)=>notes.push(args),'stamp')
  expect(notes[0][1]).toBe(0)
  expect(notes.filter(n=>n[4]==='pearl').map(n=>n[0])).toEqual([74,81,86])
})

it('recalls Night Express at both entrances in Jeju, then develops a new answer',()=>{
  function phrase(city:number,bar:number){
    const melody:(number|undefined)[]=[]
    for(let i=0;i<16;i++){
      let onset:number|undefined
      score(2,city,bar*16+i,0,(pitch,delay,_length,_level,color,_end,pan)=>{
        if(!delay && !pan && (color==='lead'||color==='fiddle'))onset=pitch
      })
      melody.push(onset)
    }
    return melody
  }
  for(const entrance of [0,16]){
    const motif=phrase(0,entrance)
    expect(motif.filter(Boolean)).toHaveLength(6)
    expect(phrase(19,entrance)).toEqual(motif)
    expect(phrase(19,entrance+3)).not.toEqual(phrase(0,entrance+3))
  }
})
