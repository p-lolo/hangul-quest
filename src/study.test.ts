import {afterEach,expect,it,vi} from 'vitest'
import {readStudy,storeStudy,type Study} from './study.ts'
import {defaults} from './questions.ts'

afterEach(()=>vi.unstubAllGlobals())
it('keeps valid study choices separately from the previous free play and journey',()=>{
  const values=new Map<string,string>()
  vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)})
  const choices:Study[]=[
    {kind:'guide',category:'空港',sentences:true,hint:6,count:10},
    {kind:'academy',hint:3,index:1},{kind:'ime',index:0},
    {kind:'course',index:6,review:true,hint:4},{kind:'free'}
  ]
  for(const choice of choices){
    storeStudy(choice)
    expect(readStudy(defaults)).toEqual(choice)
  }
  expect([...values.keys()]).toEqual(['quest.study.v1'])
})
it('invalid, missing and unavailable choices recover to an existing valid configuration',()=>{
  for(const raw of ['{','null','{"kind":"ime","index":2}',
    '{"kind":"guide","category":"unknown","sentences":true,"count":5,"hint":2}']){
    vi.stubGlobal('localStorage',{getItem:()=>raw})
    expect(readStudy(defaults)).toEqual({kind:'free'})
    expect(readStudy({...defaults,range:'カスタム',selected:''})).toMatchObject({kind:'guide',count:10})
  }
  vi.stubGlobal('localStorage',undefined)
  storeStudy({kind:'free'})
  expect(readStudy(null)).toMatchObject({kind:'guide',sentences:false,count:10})
})
