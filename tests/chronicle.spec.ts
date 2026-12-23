import {test,expect,type Page} from '@playwright/test'
import {fresh,growthKey} from '../src/growth'
import {storage} from '../src/progress'
import {split} from '../src/guided'

const state=(page:Page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),growthKey)
async function seed(page:Page,count=90){
  await page.goto('./')
  await page.evaluate(({s,storage,growthKey,count})=>{
    localStorage.setItem(storage,JSON.stringify({version:1,best:Array(count).fill({right:97,total:100,crown:false})}))
    localStorage.setItem(growthKey,JSON.stringify({...s,tickets:1,xp:79,owned:[3]}))
  },{s:fresh(),storage,growthKey,count})
  await page.reload()
}
async function type(page:Page){
  const text=await page.locator('.phrase').getAttribute('aria-label')
  await page.evaluate(keys=>{
    for(const k of keys)window.dispatchEvent(new KeyboardEvent('keydown',{code:k===' '?'Space':'Key'+k.toUpperCase(),shiftKey:/[A-Z]/.test(k)}))
  },split(text!).code)
}
const esc=(p:Page)=>p.keyboard.press('Escape')
test('dress in Busan, preserve map and score, no second payout on return',async({page})=>{
  test.setTimeout(60000)
  await seed(page)
  await page.getByRole('button',{name:'アドベンチャー'}).click()
  await page.locator('.branch').last().click()
  await expect(page.locator('.boarding button')).toContainText('19-1')
  await page.locator('.roomLink').press('Enter')
  await expect(page.locator('.windowName')).toContainText('釜山')
  await page.locator('.spot0').press('Enter')
  await page.getByRole('button',{name:'星空の車掌'}).click()
  await page.getByText('この姿に決定').click()
  await expect(page.locator('.roomHero .avatar')).toHaveAttribute('data-look','1')
  await esc(page)
  await expect(page.locator('.roomLink')).toBeFocused()
  await page.locator('.boarding button').click()
  await expect(page.locator('.wizard')).toHaveClass(/dressed/)
  for(let j=0;j<5;j++)await type(page)
  await expect(page.locator('.trophy')).toBeVisible()
  await expect(page.locator('.earnings')).toContainText('LEVEL UP')
  const earned=await state(page)
  expect(earned.last).toBe(18)
  await page.locator('.roomLink').click()
  await expect(page.locator('.windowName')).toContainText('釜山')
  await esc(page)
  await expect(page.locator('.trophy')).toBeVisible()
  const back=await state(page)
  expect([back.xp,back.tickets]).toEqual([earned.xp,earned.tickets])
  await page.locator('.onward').click()
  await expect(page.locator('.flight')).toContainText('19-2')
})
test('a single ticket is atomic under two tabs and rapid clicks',async({page,context})=>{
  test.setTimeout(60000)
  await seed(page,100)
  const other=await context.newPage()
  await other.goto('./')
  const pages=[page,other]
  for(const tab of pages){
    await tab.locator('.profile').click()
    await tab.locator('.spot6').click()
  }
  await Promise.all(pages.map(tab=>tab.locator('.chamber .jade').evaluate(el=>{
    for(let i=0;i<5;i++)(el as HTMLButtonElement).click()
  })))
  await expect.poll(async()=>(await state(page)).tickets).toBe(0)
  await page.reload()
  await expect(page.locator('.profile')).toContainText('切符 0枚')
  expect((await state(page)).owned).toHaveLength(2)
  await other.close()
})
test('failure to write a prize leaves the ticket intact and no reveal',async({page})=>{
  await seed(page)
  await page.locator('.profile').click()
  await page.locator('.spot6').click()
  await page.evaluate(k=>{
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,v){
      if(key===k)throw Error('full')
      write.call(this,key,v)
    }
  },growthKey)
  await page.locator('.chamber .jade').click()
  await expect(page.locator('.chamber .saveWarning')).toBeVisible()
  await expect(page.locator('.prize')).toHaveCount(0)
  expect((await state(page)).tickets).toBe(1)
  expect((await state(page)).owned).toEqual([3])
})
test('desk records are one layer, a short practice is counted once',async({page})=>{
  await page.goto('./')
  await page.locator('.profile').click()
  await page.locator('.spot2').click()
  await page.locator('.chamber').getByText('学習記録').click()
  await esc(page)
  await expect(page.locator('.journal')).toHaveCount(0)
  await page.locator('.chamber .jade').click()
  await type(page)
  await esc(page)
  await expect(page.locator('.deskPractice .earnings')).toContainText('EXP')
  await expect(page.locator('.deskPractice .roomLink')).toHaveCount(0)
  await expect.poll(async()=>(await state(page)).xp).toBeGreaterThan(0)
  await esc(page)
  await expect(page.locator('.panelHead')).toContainText('勉強机')
  await esc(page)
  await page.getByRole('button',{name:'ホームに戻る'}).click()
  await expect(page.locator('.profile')).toBeFocused()
})
test('legacy stamps are restored without past rewards or fabricated dates',async({page})=>{
  await page.goto('./')
  const original=JSON.stringify({version:1,best:Array(55).fill({right:98,total:100,crown:false})})
  await page.evaluate(({storage,original})=>localStorage.setItem(storage,original),{storage,original})
  await page.reload()
  await page.locator('.profile').click()
  await expect(page.locator('.pins img')).toHaveCount(4)
  await expect(page.locator('.shelf svg')).toHaveCount(2)
  await page.locator('.spot4').click()
  await expect(page.locator('.sashes')).toContainText('獲得日不明')
  const save=await state(page)
  expect([save.xp,save.tickets,save.days]).toEqual([0,0,{}])
  expect(await page.evaluate(k=>localStorage.getItem(k),storage)).toBe(original)
})
