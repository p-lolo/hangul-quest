import {test,expect,type Page} from '@playwright/test'
import {fresh,growthKey} from '../src/growth'
import {prizes} from '../src/collection'
import {storage} from '../src/progress'

const legacy={...fresh(),tickets:1,xp:79,solo:14,look:1,jewel:1,owned:[0,3],pin:[0],curated:true}
const read=(page:Page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),growthKey)
async function seed(page:Page,owned?:string[],tickets=1){
  await page.goto('./')
  await page.evaluate(({growthKey,storage,s})=>{
    localStorage.setItem(growthKey,JSON.stringify(s))
    localStorage.setItem(storage,JSON.stringify({version:1,best:s.collection?[]:[{right:7,total:7,crown:true}]}))
  },{growthKey,storage,s:{...legacy,tickets,collection:owned?{owned,equipped:{}}:undefined}})
  await page.reload()
  await page.locator('.profile').click()
}
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
test('legacy wallet → star draw → wear → room, battle and restart → classic',async({page})=>{
  test.setTimeout(75000)
  await seed(page)
  const journey=await page.evaluate(k=>localStorage.getItem(k),storage)
  await page.locator('.spot6').click()
  await page.locator('.poolTabs button').last().click()
  await page.evaluate(()=>{Object.defineProperty(crypto,'getRandomValues',{value:(a:Uint32Array)=>a.fill(0)})})
  await page.locator('.spinBar .jade').click()
  await expect(page.locator('.prize')).toHaveAttribute('data-id','csb-wear-01')
  await button(page,'今すぐ装備').click()
  await expect(page.locator('.canvas .roomHero .avatar')).toHaveAttribute('data-wear','csb-wear-01')
  await page.reload()
  await expect(page.locator('.passenger .avatar')).toHaveAttribute('data-wear','csb-wear-01')
  expect(await read(page)).toMatchObject({...legacy,tickets:0,seen:expect.any(String),collection:{owned:['csb-wear-01'],equipped:{wear:'csb-wear-01'}}})
  expect(await page.evaluate(k=>localStorage.getItem(k),storage)).toBe(journey)
  await page.locator('.pass').first().click()
  await page.locator('.boarding button').click()
  await expect(page.locator('.wizard')).toHaveAttribute('data-wear','csb-wear-01')
  await page.reload()
  await page.locator('.profile').click()
  await page.locator('.spot0').click()
  await button(page,'星空の車掌').click()
  await button(page,'この姿に決定').click()
  await expect(page.locator('.panelHead')).toHaveCount(0)
  expect((await read(page)).collection).toEqual({owned:['csb-wear-01'],equipped:{}})
})
test('last missing decoration reveals, can be placed and cannot spend again',async({page})=>{
  await seed(page,prizes.filter(i=>i.id!=='csb-room-14').map(i=>i.id),2)
  await page.locator('.spot6').click()
  await expect(page.locator('.starList>div').first()).toContainText('100.00%')
  await page.locator('.spinBar .jade').click()
  await button(page,'今すぐ飾る').click()
  await expect(page.locator('.canvas .furniture')).toHaveAttribute('data-room','csb-room-14')
  await page.locator('.spot6').click()
  await expect(page.locator('.poolTabs button').first()).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.spinBar .jade')).toBeVisible()
  const stars=page.locator('.poolTabs button').last()
  await expect(stars).toContainText('96/96')
  await stars.click()
  await expect(page.locator('.spinBar')).toContainText('全種類')
  expect((await read(page)).tickets).toBe(1)
  await expect(page.locator('.spinBar .jade')).toHaveCount(0)
  expect((await read(page)).collection.owned).toHaveLength(96)
})
test('preview is isolated, all five slots survive reload, room proportions match',async({page})=>{
  test.setTimeout(60000)
  const slots={wear:'csb-wear-11',head:'csb-head-11',pet:'csb-pet-04',fx:'csb-fx-02',room:'csb-room-01'}
  await seed(page,Object.values(slots))
  await page.locator('.spot0').click()
  for(const [i,id] of Object.values(slots).entries()){
    await page.locator('.category button').nth(i).click()
    await page.locator('button[data-id="'+id+'"]').click()
    if(!i){
      await page.locator('.mirrorPane button').click()
      await expect(page.locator('.signatureSample')).toContainText('天文塔の鍵')
    }
  }
  expect((await read(page)).collection.equipped).toEqual({})
  for(const width of [390,1366]){
    await page.setViewportSize({width,height:768})
    const ratio=await page.locator('.roomSample').evaluate(root=>root.querySelector('.avatar')!.clientHeight/root.clientHeight)
    expect(Math.abs(ratio-.44)).toBeLessThan(.02)
  }
  await button(page,'この姿に決定').click()
  await expect(page.locator('.panelHead')).toHaveCount(0)
  await page.reload()
  expect((await read(page)).collection.equipped).toEqual(slots)
  await expect(page.locator('.waiting .headpiece')).toBeVisible()
  await expect(page.locator('.waiting .mascot')).toHaveAttribute('data-pet',slots.pet)
  await page.locator('.pass').first().click()
  await page.locator('.boarding button').click()
  await expect(page.locator('.wizard .headpiece')).toBeVisible()
  await expect(page.locator('.friend')).toHaveAttribute('data-pet',slots.pet)
  await page.keyboard.press('r')
  await page.keyboard.press('h')
  await page.keyboard.press('d')
  await expect(page.locator('.moonSpell')).toHaveAttribute('data-fx',slots.fx)
  for(const key of 'gkddurn')await page.keyboard.press(key)
  await expect(page.locator('.moonCut')).toHaveAttribute('data-tech','csb-cut-04')
  await expect(page.locator('.sky .passCard')).toBeHidden()
  await expect(page.locator('.sky .passCard')).toBeVisible()
})
test('write failure never reveals a star prize or changes the wallet',async({page})=>{
  await seed(page)
  await page.locator('.spot6').click()
  await page.locator('.poolTabs button').last().click()
  await page.evaluate(k=>{
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,v){
      if(key===k)throw Error('full')
      write.call(this,key,v)
    }
  },growthKey)
  await page.locator('.spinBar .jade').click()
  await expect(page.locator('.chamber .saveWarning')).toBeVisible()
  expect((await read(page)).tickets).toBe(1)
  expect((await read(page)).collection).toBeUndefined()
  await expect(page.locator('.prize')).toHaveCount(0)
})
test('delayed wardrobe save must not dismiss the next room panel',async({page})=>{
  await seed(page,['csb-wear-11'])
  await page.locator('.spot0').click()
  await page.locator('[data-id=csb-wear-11]').click()
  await page.evaluate(k=>new Promise<void>(ready=>{
    void navigator.locks.request(k,()=>new Promise<void>(release=>{
      window.addEventListener('release-test-lock',()=>release(),{once:true})
      ready()
    }))
  }),growthKey)
  await button(page,'この姿に決定').click()
  await page.locator('.panelBack').click()
  await page.locator('.spot4').click()
  await page.evaluate(()=>window.dispatchEvent(new Event('release-test-lock')))
  await expect.poll(async()=>(await read(page)).collection.equipped.wear).toBe('csb-wear-11')
  await expect(page.locator('.panelHead')).toContainText('実績')
})
test('concurrent star draws cannot spend one ticket twice',async({page,context})=>{
  test.setTimeout(60000)
  await seed(page,['csb-wear-11'])
  const other=await context.newPage()
  await other.goto('./')
  await other.locator('.profile').click()
  for(const p of [page,other])await p.locator('.spot6').click()
  await Promise.all([page,other].map(p=>p.locator('.spinBar .jade').evaluate(button=>{
    for(let i=0;i<4;i++)(button as HTMLButtonElement).click()
  })))
  await expect.poll(async()=>(await read(page)).tickets).toBe(0)
  await expect(other.locator('.spinBar .jade')).toHaveCount(0)
  expect((await read(other)).collection.owned).toHaveLength(2)
  await other.close()
})

test('school keeps the equipped star set even with the original base look',async({page})=>{
  const equipped={wear:'csb-wear-01',head:'csb-head-11',pet:'csb-pet-04',room:'csb-room-01'}
  const collection={owned:Object.values(equipped),equipped}
  await page.goto('./')
  await page.evaluate(({growthKey,s})=>localStorage.setItem(growthKey,JSON.stringify(s)),{growthKey,s:{...fresh(),collection}})
  await page.reload()
  await page.locator('.schoolPass').click()
  await page.locator('.campus [aria-pressed=true]').click()
  await page.locator('.hallIntro .primary').click()
  await expect(page.locator('.deskSky .avatar')).toHaveAttribute('data-wear',equipped.wear)
  await expect(page.locator('.deskSky .headpiece')).toBeAttached()
  await expect(page.locator('.deskSky .studyPet')).toHaveAttribute('data-pet',equipped.pet)
  await button(page,'終了').click()
  await expect(page.locator('.diploma .avatar')).toHaveAttribute('data-wear',equipped.wear)
  await page.reload()
  expect((await read(page)).collection).toEqual(collection)
})
