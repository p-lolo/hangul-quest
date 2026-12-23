import {expect,it} from 'vitest'
import {credit,decode,draw,fresh,odds,type Growth} from './growth.ts'
import {drawStar,equip,item,prizes,starOdds} from './collection.ts'
import {art,hair,sceneFor} from './collectionArt.ts'
import {catalog} from './catalog.ts'

const old=():Growth=>({...fresh(),tickets:100,xp:83,solo:39,title:1,look:1,jewel:2,owned:[1,3],last:18,
  dates:{1:'2026-12-17'},days:{'2026-12-17':{n:44,solo:39,wins:1,goal:12}},pin:[1,4],shelf:[5],curated:true})
it('preserves every legacy field, including the old outfit, and spends just one ticket',()=>{
  const s=decode(JSON.stringify(old()))
  expect(s).toEqual(old())
  const p=drawStar(s,0)!
  expect(equip(s,p.id)).toBe(true)
  expect(decode(JSON.stringify(s))).toEqual({...old(),tickets:99,collection:{owned:[p.id],equipped:{wear:p.id}}})
  expect(odds(s)).toEqual(odds(old()))
  const before=structuredClone(s.collection)
  draw(s,0)
  credit(s,'2026-12-18',10,5,true)
  expect(decode(JSON.stringify(s)).collection).toEqual(before)
})
it('rejects invalid or future IDs and unowned or misplaced outfits without granting them',()=>{
  const s=old()
  expect(equip(s,'csb-wear-11')).toBe(false)
  for(const [owned,equipped] of [[['future'],{}],[['csb-cut-01'],{}],[['csb-wear-01','csb-wear-01'],{}],
    [[],{wear:'csb-wear-01'}],[['csb-pet-01'],{fx:'csb-pet-01'}],[['csb-pet-01'],{extra:'csb-pet-01'}]]){
    expect(()=>decode(JSON.stringify({...s,collection:{owned,equipped}}))).toThrow()
  }
})
it('keeps the published tier weights and can draw every item, including the final one',()=>{
  const s=old()
  const chance=starOdds(s)
  for(const [rank,rate] of Object.entries({R:.55,SR:.27,SSR:.13,UR:.05}))
    expect(chance.reduce((sum,p,n)=>prizes[n].rarity===rank?sum+p:sum,0)).toBeCloseTo(rate)
  let base=0
  chance.forEach((p,n)=>{
    expect(drawStar(old(),base+p/2)).toBe(prizes[n])
    base+=p
  })
  for(let i=0;i<96;i++){
    expect(starOdds(s).reduce((a,b)=>a+b,0)).toBeCloseTo(1)
    expect(drawStar(s,i%2?1-Number.EPSILON:0)).toBeDefined()
  }
  expect(starOdds(s).every(p=>p===0)).toBe(true)
  expect(drawStar(s,0)).toBeUndefined()
  expect(s.tickets).toBe(4)
  expect(new Set(decode(JSON.stringify(s)).collection!.owned).size).toBe(96)
  expect(drawStar(fresh(),0)).toBeUndefined()
})
it('resolves every runtime image and the six costume-linked techniques',()=>{
  expect(catalog).toHaveLength(102)
  expect(prizes).toHaveLength(96)
  const parts={head:['part'],pet:['friend'],wear:['stand','idle','attack','jump'],fx:['motion','still'],room:['item'],cut:['portrait','trail']}
  for(const i of catalog){
    expect(item(i.id)).toBe(i)
    for(const part of parts[i.group])expect(art(i.id,part)).toBeTruthy()
    if(i.group!=='cut')expect(art(i.id,'icon')).toBeTruthy()
  }
  const cuts=prizes.map(i=>sceneFor(i.id)).filter(i=>i?.group==='cut')
  expect(new Set(cuts).size).toBe(6)
  expect(art('csb-wear-09','portrait')).toBeTruthy()
})
it('contains accessories on all poses and styles',()=>{
  for(const wear of [undefined,...prizes.filter(i=>i.group==='wear')]){
    for(const head of prizes.filter(i=>i.group==='head')){
      for(const pose of ['stand','idle','jump','attack'] as const){
        const style=hair({wear:wear?.id,head:head.id},pose,0)!
        const x=parseFloat(String(style.left)),y=parseFloat(String(style.top)),w=parseFloat(String(style.width))
        expect(Math.min(x,y,w,100-x-w)).toBeGreaterThanOrEqual(0)
      }
    }
  }
})
