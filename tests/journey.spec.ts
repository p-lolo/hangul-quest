import {expect,test,type Page} from '@playwright/test'
import {split} from '../src/guided'
import {code,route} from '../src/route'

async function complete(page:Page,i:number,miss=false){
  for(let n=0;n<route[i].count;n++){
    const ko=await page.locator('.phrase').getAttribute('aria-label')
    const keys=split(ko!).code
    await page.evaluate(({keys,miss})=>{
      for(const k of keys){
        const send=(code:string,shiftKey=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{code,shiftKey}))
        if(miss) send(k===' '?'KeyA':'Space')
        send(k===' '?'Space':'Key'+k.toUpperCase(),/[A-Z]/.test(k))
      }
    },{keys,miss})
  }
  await expect(page.locator('.trophy')).toBeVisible()
}
const click=(p:Page,name:string)=>p.getByRole('button',{name,exact:true}).click()
test('travel all 15 stages from a fresh save, earn crowns and replay without losing them',async({page})=>{
  test.setTimeout(90000)
  await page.goto('./')
  await click(page,'旅行マップ')
  await expect(page.locator('.stop:enabled')).toHaveCount(1)
  await page.getByRole('radio',{name:'Hard'}).check()
  await page.locator('.stop').first().click()
  for(let i=0;i<15;i++){
    await expect(page.locator('.flight')).toContainText(code(i))
    await complete(page,i)
    await expect(page.locator('.victory .medal')).toHaveCount(3)
    await expect(page.locator('.destination')).toHaveCount(i===14?0:1)
    await expect(page.locator('.trophy .gold')).toContainText('👑')
    if(i%5===4) await expect(page.locator('.trophy')).toContainText('コンプリート')
    if(i===14) break
    await click(page,'次へ　'+code(i+1)+' '+route[i+1].name+' →')
  }
  await expect(page.locator('.trophy')).toContainText('第1章クリア')
  await page.reload()
  await expect(page.locator('.sign')).toContainText('45 / 45')
  await click(page,'旅行マップ')
  await page.getByRole('button',{name:/第1章へ戻る/}).click()
  await page.locator('.mapArt button').first().press('Enter')
  await page.locator('.stop').first().click()
  await complete(page,0,true)
  await expect(page.locator('.victory .medal')).toHaveCount(1)
  await expect(page.locator('.destination,.gold b')).toHaveCount(0)
  await expect(page.locator('.trophy')).toContainText('自己ベスト 100.00% ★★★ 👑')
  await click(page,'マップへ')
  await expect(page.locator('.dest')).toContainText('★ 15/15')
})
test('Normal with manual help grants no crown, quitting changes nothing, home resumes next stage',async({page})=>{
  await page.goto('./')
  await page.getByRole('button',{name:/アドベンチャー/}).click()
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await page.keyboard.press('r')
  await click(page,'終了')
  await expect(page.locator('.victory')).toHaveCount(0)
  await click(page,'マップへ')
  await expect(page.locator('.stop:enabled')).toHaveCount(1)
  await page.getByRole('radio',{name:'Normal'}).check()
  await page.locator('.stop').first().click()
  await page.keyboard.press('/')
  await page.keyboard.press('/')
  await complete(page,0)
  await expect(page.locator('.trophy .gold')).not.toContainText('👑')
  await page.reload()
  await page.getByRole('button',{name:/アドベンチャー/}).click()
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await expect(page.locator('.flight')).toContainText('1-2')
})
