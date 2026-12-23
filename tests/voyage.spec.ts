import {test,expect,type Page} from '@playwright/test'
import {storage} from '../src/progress'
import {split} from '../src/guided'

const click=(page:Page,name:string)=>page.getByRole('button',{name,exact:true}).click()
async function start(page:Page,market=false){
  await page.goto('./')
  await page.evaluate(({storage,market})=>{
    const best=Array(market?19:15).fill({right:90,total:100,crown:false})
    localStorage.setItem(storage,JSON.stringify({version:1,best}))
  },{storage,market})
  await page.reload()
  await click(page,'旅行マップ')
}
async function finish(page:Page,count:number,miss=false){
  for(let j=0;j<count;j++){
    const ko=await page.locator('.phrase').getAttribute('aria-label')
    await page.evaluate(({keys,miss})=>{
      for(const k of keys){
        if(miss)window.dispatchEvent(new KeyboardEvent('keydown',{code:k===' '?'KeyA':'Space'}))
        window.dispatchEvent(new KeyboardEvent('keydown',{code:k===' '?'Space':'Key'+k.toUpperCase(),shiftKey:/[A-Z]/.test(k)}))
      }
    },{keys:split(ko!).code,miss})
  }
  await expect(page.locator('.trophy')).toBeVisible()
}
test('travel from Suwon to the store to the market and back to Suwon',async({page})=>{
  test.setTimeout(60000)
  await start(page)
  const branches=page.locator('.branch')
  await expect(branches.first()).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(branches.last()).toBeFocused()
  await page.keyboard.press('Enter')
  await page.locator('.stop').first().click()
  await finish(page,5)
  await click(page,'マップへ')
  await page.keyboard.press('Escape')
  await branches.nth(1).click()
  await page.locator('.stop').first().click()
  await click(page,'終了')
  await click(page,'マップへ')
  await click(page,'旅程図')
  await expect(branches.nth(1)).toContainText('訪問済')
  await branches.first().click()
  await expect(page.locator('.stop:enabled')).toHaveCount(1)
  await page.locator('.stop').first().click()
  await finish(page,5)
  await page.reload()
  await click(page,'旅行マップ')
  await expect(branches.first()).toContainText('4-2')
  await expect(branches.last()).toContainText('11-2')
  await branches.last().click()
  await expect(page.locator('.boarding button')).toContainText('11-2')
})
test('a nine-star boss win unlocks a diary immediately but not Seongsu',async({page})=>{
  await start(page,true)
  await page.locator('.branch').first().click()
  await page.locator('.stop').last().click()
  await finish(page,8,true)
  await expect(page.locator('.passport .diaryNote')).toContainText('맵지만')
  await expect(page.locator('.stampStats')).toContainText('★ 9/15')
  await page.keyboard.press('Escape')
  await expect(page.locator('.trophy')).toContainText('あと★1')
  await click(page,'マップへ')
  await expect(page.locator('.railList button').nth(1)).toContainText('未解放')
  await page.reload()
  await click(page,'旅のパスポート')
  await page.locator('.stampGrid button').nth(3).click()
  await expect(page.locator('.diaryPicture img')).toBeVisible()
  await expect(page.locator('.passportTop')).not.toContainText('初クリア記念')
})

test('old completion opens chicken and bakery, preserves progress across reload and follows passport order',async({page})=>{
  test.setTimeout(90000)
  await page.goto('./')
  await page.evaluate(key=>{
    const best=Array(55).fill({right:97,total:100,crown:false})
    localStorage.setItem(key,JSON.stringify({version:1,best}))
    localStorage.setItem('quest.difficulty.v1','Hard')
  },storage)
  for(const [line,first] of [[1,'12-1'],[2,'16-1']] as const){
    await page.reload()
    await click(page,'旅行マップ')
    await page.locator('.branch').nth(line).click()
    await expect(page.getByRole('radio',{name:'Hard'})).toBeChecked()
    await expect(page.locator('.boarding button')).toContainText(first)
    const story=await page.locator('.story').boundingBox()
    const rail=await page.locator('.railList').boundingBox()
    expect(story!.y).toBeGreaterThanOrEqual(rail!.y+rail!.height)
    await page.locator('.boarding button').click()
    await finish(page,5)
  }
  await page.reload()
  await click(page,'旅行マップ')
  await expect(page.locator('.branch').nth(1)).toContainText('12-2')
  await expect(page.locator('.branch').nth(2)).toContainText('16-2')
  await click(page,'旅のパスポート')
  await page.keyboard.press('PageDown')
  await page.getByRole('button',{name:/コンビニ/}).click()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.diaryTitle')).toContainText('チキン屋')
  await page.keyboard.press('PageDown')
  await expect(page.locator('.diaryTitle')).toContainText('全州')
})
