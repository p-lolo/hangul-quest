import {test,expect,type Page} from '@playwright/test'
import {split} from '../src/guided'
import {storage} from '../src/progress'
import {presets} from '../src/questions'

const press=(page:Page,name:string)=>page.getByRole('button',{name}).click()
async function legacy(page:Page,values:number[]){
  await page.addInitScript(({storage,values})=>{
    const best=Array.from({length:15},(_,i)=>values[i]===undefined?null:
      {total:100,right:values[i],crown:values[i]===100})
    localStorage.setItem(storage,JSON.stringify({version:1,best,resume:0}))
  },{storage,values})
  await page.goto('./')
}

test('idle menus have no active exercise, guided ten by default and category on return',async({page})=>{
  await page.goto('./')
  await expect(page.locator('.pass').first()).toContainText('仁川空港から出発')
  await page.keyboard.type('rhdgkd')
  await expect(page.locator('kbd,.phrase,article')).toHaveCount(0)
  await press(page,'もくもく学習')
  await expect(page.locator('.toolbar')).toContainText('0 / 10')
  await expect(page.locator('meter')).toHaveCount(0)
  await press(page,'終了')
  await press(page,'ホームへ戻る')
  await press(page,'練習を選ぶ')
  await page.keyboard.type('kjhn')
  await expect(page.locator('kbd,.phrase,article')).toHaveCount(0)
  await press(page,'ガイド練習')
  await press(page,'旅行短文')
  await page.locator('select').selectOption('交通')
  await press(page,'連続')
  await press(page,'練習開始')
  await page.locator('.levels button').last().click()
  await page.reload()
  await expect(page.locator('.mint')).toContainText('交通の短文 · 連続')
  await press(page,'もくもく学習')
  await expect(page.locator('kbd,.phrase b')).toHaveCount(0)
  await expect(page.locator('.quiet .cue')).not.toContainText(/[A-Za-z]/)
})

test('3-D saves supply the current city, stamps, next train and previous settings',async({page})=>{
  await page.addInitScript(s=>localStorage.setItem('quest.practice.v1',JSON.stringify(s)),presets['基本子音10問'])
  await legacy(page,[100,95,100,98,90,91])
  await expect(page.locator('.terminal')).toHaveAttribute('data-city','1')
  await expect(page.locator('.sealMark')).toHaveText('✓ 仁川空港')
  await expect(page.locator('.pass').first()).toContainText('ソウル駅 2-2 駅の設備から再開')
  await press(page,'もくもく学習')
  await expect(page.locator('.round')).toContainText('子音')
})
test('shortage links directly to the suggested stage',async({page})=>{
  await legacy(page,[100,90,70,70])
  await expect(page.locator('.pass').first()).toContainText('あと★1。1-3で90%')
  await press(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await expect(page.locator('.flight')).toContainText('1-3')
})
test('completed itinerary keeps last city and lets you revisit any city',async({page})=>{
  await legacy(page,Array(15).fill(95))
  await expect(page.locator('.terminal')).toHaveAttribute('data-city','2')
  await expect(page.locator('.sealMark')).toHaveCount(3)
  await press(page,'アドベンチャー')
  await press(page,'第1章へ戻る')
  await expect(page.locator('.mapArt')).toBeVisible()
  await expect(page.locator('.stop:enabled')).toHaveCount(5)
})
test('one review per missed question, exact return, no second award or forced review',async({page})=>{
  await page.goto('./')
  await press(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  const first=await page.locator('.phrase').getAttribute('aria-label')
  for(let n=0;n<5;n++){
    const ko=await page.locator('.phrase').getAttribute('aria-label')
    if(!n) await page.keyboard.type('xxx')
    for(const k of split(ko!).code) await page.keyboard.press(k===' '?'Space':/[A-Z]/.test(k)?'Shift+Key'+k:k)
  }
  const before=await page.locator('.trophy').innerText()
  const saved=await page.evaluate(k=>localStorage.getItem(k),storage)
  await press(page,'この1問だけもくもく練習')
  await expect(page.locator('.phrase')).toHaveAttribute('aria-label',first!)
  await expect(page.locator('meter')).not.toBeVisible()
  await page.keyboard.type('xrhdgkd')
  await expect(page.locator('.trophy')).toBeVisible()
  expect(await page.locator('.trophy').innerText()).toEqual(before)
  await expect(page.locator('.medal').first()).toHaveCSS('animation-name','none')
  await expect(page.locator('.spell')).toBeHidden()
  expect(await page.evaluate(k=>localStorage.getItem(k),storage)).toEqual(saved)
  await press(page,'次へ')
  await expect(page.locator('.flight')).toContainText('1-2')
})

for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[2560,1080]]){
  test('play area stays fixed at '+width,async({page})=>{
    await page.setViewportSize({width,height})
    await page.goto('./')
    await expect(page.locator('.more').last()).toBeInViewport({ratio:1})
    await press(page,'アドベンチャー')
    await page.getByRole('button',{name:'冒険を続ける'}).click()
    await expect(page.locator('.battle .cue')).toHaveCount(0)
    for(const ko of ['공항','여권','안녕하세요','감사합니다','한국에 여행하러 왔어요.']){
      await expect(page.locator('.phrase')).toHaveAttribute('aria-label',ko)
      await expect(page.locator('.hint-bar')).toBeInViewport({ratio:1})
      const y=(await page.locator('.board').boundingBox())!.y
      await page.evaluate(keys=>{
        for(const k of keys)window.dispatchEvent(new KeyboardEvent('keydown',{
          code:k===' '?'Space':'Key'+k.toUpperCase(),shiftKey:/[A-Z]/.test(k)
        }))
      },split(ko).code.slice(0,-1))
      expect((await page.locator('.board').boundingBox())!.y).toBe(y)
      await page.keyboard.press(split(ko).code.slice(-1))
    }
    await expect(page.locator('.trophy .mint')).toHaveCount(0)
    await expect(page.locator('.onward')).toBeInViewport({ratio:1})
  })
}
