import {expect,it} from 'vitest'
import {add,rank,slower,type Stats} from './learning.ts'
import {recommend} from './recommend.ts'
import {vocabulary} from './vocabulary.ts'

const seed=(n=3)=>()=>((n=(n*16807)%2147483647)/2147483647)
function train(stats:Stats,id:string,n:number,ok=n,help=0,ms=100){
  for(let i=0;i<n;i++)add(stats,id,{ok:i<ok,help:i<help,ms})
  return stats[id]
}
const prompts=(text:string)=>[...text].map(ko=>({ko,id:ko,category:'試験',ja:'例'}))

it('separates exposure from mastery and keeps only 20 recent observations',()=>{
  const stats:Stats={}
  const id='中声 ㅘ'
  const stat=train(stats,id,3)
  expect(rank(stat)).toMatchObject({state:'未評価',solo:3,n:3})
  expect(rank(train(stats,id,11))).toMatchObject({state:'不慣れ',n:14})
  expect(rank(train(stats,id,1))).toMatchObject({state:'安定',n:15})
  expect(rank(train(stats,id,5,1))).toMatchObject({state:'練習中',n:20,ok:16})
  expect(rank(train(stats,id,1,0))).toMatchObject({state:'苦手',n:20,ok:15})
  expect(rank(train(stats,id,20,20,6))).toMatchObject({state:'ヒント頼り',help:6})
  expect(rank(train(stats,id,4))).toMatchObject({state:'安定',solo:18})
  expect(stat.n).toBe(45)
})
it('compares reaction times by role and assistance only when sufficiently sampled',()=>{
  const stats:Stats={}
  const id='中声 ㅘ'
  train(stats,id,5,5,0,645)
  train(stats,'初声 ㄷ',20)
  train(stats,'中声 ㅜ',15,15,15,250)
  expect(slower(stats,id)).toBeNull()
  train(stats,'中声 ㅏ',10,10,0,210)
  expect(slower(stats,id)).toBe(435)
  expect(slower(stats,id,true)).toBeNull()
  expect(rank(train(stats,id,10,10,0,645)).state).toBe('安定')
})
it('fills four target, three unfamiliar, two maintenance, one random slot without duplicates',()=>{
  const stats:Stats={}
  train(stats,'初声 ㄱ',20,10)
  train(stats,'初声 ㅁ',20).day='2026-02-14'
  train(stats,'初声 ㄴ',20).day='2026-02-12'
  const items=prompts('가거고구기나너노누니다더도두디마머모무미')
  for(let i=1;i<=25;i++){
    const picks=recommend(items,stats,seed(i))
    expect(picks).toHaveLength(10)
    expect(new Set(picks.map(p=>p.item.ko)).size).toBe(10)
    expect(picks.filter(p=>p.slot==='弱点'&&p.target==='初声 ㄱ')).toHaveLength(4)
    expect(picks.filter(p=>p.slot==='経験不足')).toHaveLength(3)
    expect(picks.filter(p=>p.slot==='定着確認'&&p.target==='初声 ㄴ')).toHaveLength(2)
    expect(picks.filter(p=>p.slot==='自由抽選')).toHaveLength(1)
    picks.forEach((p,i)=>{
      if(p.target)expect(picks.slice(Math.max(0,i-2),i).map(x=>x.target)).not.toContain(p.target)
      expect(p.reason).toContain(p.slot)
    })
  }
})
it('reassigns overlapping words when maintenance needs a specific prompt',()=>{
  const stats:Stats={}
  train(stats,'初声 ㄱ',20,8)
  train(stats,'中声 ㅏ',20)
  const items=prompts('가거고구기나너노누니')
  for(let i=1;i<=15;i++){
    const picks=recommend(items,stats,seed(i))
    expect(picks.filter(p=>p.slot==='定着確認').map(p=>p.item.ko).sort()).toEqual(['가','나'])
    expect(picks.filter(p=>p.slot==='弱点')).toHaveLength(4)
  }
})
it('replaces a weak element as its unaided answers improve, staying in the selected range',()=>{
  const stats:Stats={}
  train(stats,'初声 ㄱ',20,8)
  train(stats,'初声 ㅁ',20,14)
  const items=prompts('가거고구기나너노누니다더도두디마머모무미')
  const targets=()=>recommend(items,stats,seed()).filter(p=>p.slot==='弱点').map(p=>p.target)
  expect(targets()).toEqual(Array(4).fill('初声 ㄱ'))
  train(stats,'初声 ㄱ',20)
  expect(targets()).toEqual(Array(4).fill('初声 ㅁ'))
  expect(recommend(items.slice(0,12),stats,seed()).some(p=>p.target==='初声 ㅁ')).toBe(false)
})
it('uses classification evidence and explores the vocabulary without favouring repeated letters',()=>{
  const fresh=recommend(vocabulary,{},seed())
  expect(new Set(fresh.map(p=>p.target)).size).toBe(10)
  expect(fresh).toEqual(recommend(vocabulary,{},seed()))
  const stats:Stats={}
  train(stats,'複合母音',20,10)
  expect(recommend(vocabulary,stats,seed()).filter(p=>p.target==='複合母音')).toHaveLength(4)
})
it('handles empty, duplicate, one and two choices with a bounded non-alternating draw',()=>{
  const many=prompts('가나가')
  expect(recommend([],{})).toEqual([])
  expect(recommend(prompts('ㄹㄱ'),{})).toEqual([])
  expect(recommend([many[0]],{},seed()).map(p=>p.item.ko)).toEqual(Array(10).fill('가'))
  for(const rng of [()=>0,()=>.999,seed()]){
    const picks=recommend(many,{},rng)
    expect(picks).toHaveLength(10)
    expect(picks.filter(p=>p.item.ko==='나')).toHaveLength(5)
    expect(picks.some((p,i)=>i&&p.item===picks[i-1].item)).toBe(true)
  }
})
it('spaces repeated draws across partial rounds of the built-in greeting list',()=>{
  const trained:Stats={}
  train(trained,'初声 ㄱ',20,8)
  train(trained,'中声 ㅏ',20)
  for(const stats of [{},trained])for(let size=3;size<=9;size++)for(let i=1;i<=12;i++){
    const picks=recommend(vocabulary.slice(0,size),stats,seed(i))
    expect(new Set(picks.slice(0,size).map(p=>p.item)).size).toBe(size)
    const crowded=picks.some(({item,target},index)=>picks.slice(Math.max(0,index-2),index)
      .some(p=>p.item===item||target&&p.target===target))
    expect(crowded).toBe(false)
  }
})
it('shifts real vocabulary from errors to hint reliance to the next weakness, then broadens',()=>{
  const stats:Stats={}
  train(stats,'初声 ㄱ',20,8)
  train(stats,'中声 ㅘ',20,20,7)
  train(stats,'初声 ㅁ',20,14)
  train(stats,'中声 ㅏ',20)
  for(const target of ['初声 ㄱ','中声 ㅘ','初声 ㅁ','']){
    for(let i=1;i<=10;i++){
      const picks=recommend(vocabulary,stats,seed(i))
      expect(picks.filter(p=>p.slot==='弱点').map(p=>p.target)).toEqual(target?Array(4).fill(target):[])
      expect(picks.filter(p=>p.slot==='経験不足')).toHaveLength(target?3:7)
      expect(picks.filter(p=>p.slot==='定着確認')).toHaveLength(2)
      expect(picks.filter(p=>p.slot==='自由抽選')).toHaveLength(1)
    }
    if(target)train(stats,target,20)
  }
})
