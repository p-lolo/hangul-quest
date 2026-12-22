import {expect,test,type Page} from '@playwright/test'
import {airport} from '../src/travel'
import {split} from '../src/guided'
import {storage} from '../src/progress'
import {optionsKey} from '../src/options'

const keys=airport.items.map(p=>split(p.ko).code).join('')
const send=(p:Page,keys:string)=>p.evaluate(keys=>{
  for(const k of keys)window.dispatchEvent(new KeyboardEvent('keydown',{
    code:k===' '?'Space':'Key'+k.toUpperCase(),shiftKey:/[A-Z]/.test(k)
  }))
},keys)
const click=(page:Page,name:string)=>page.getByRole('button',{name}).first().click()

test('settings preserve pause, position, focus and a corrupt options record cannot reset progress',async({page})=>{
  await page.goto('./')
  const save=JSON.stringify({version:1,best:[{right:100,total:100,crown:true}]})
  await page.evaluate(({storage,optionsKey,save})=>{
    localStorage.setItem(storage,save)
    localStorage.setItem(optionsKey,'{')
  },{storage,optionsKey,save})
  await page.reload()
  await click(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  const hp=await page.locator('meter').getAttribute('value')
  await click(page,'一時停止')
  const button=page.locator('[aria-haspopup]')
  await button.press('Enter')
  await page.keyboard.type('abcdefghijklmnopqrstuvwxyz')
  await click(page,'表示・演出')
  await page.getByLabel('問題サイズ').selectOption('3')
  await page.keyboard.press('Escape')
  await expect(button).toBeFocused()
  await expect(page.locator('article')).toContainText('ひと休み')
  await click(page,'再開')
  await expect(page.locator('meter')).toHaveAttribute('value',hp!)
  await click(page,'設定')
  await send(page,keys)
  await click(page,'設定だけ初期値に戻す')
  await page.keyboard.press('Escape')
  await expect(page.locator('meter')).toHaveAttribute('value',hp!)
  expect(await page.evaluate(k=>localStorage.getItem(k),storage)).toBe(save)
})

test('finish on the 30th hit after a miss, without duplicate effects on resume',async({page})=>{
  await page.setViewportSize({width:1280,height:720})
  await page.goto('./')
  await click(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await page.evaluate(()=>document.fonts.ready)
  const y=(await page.locator('kbd').first().boundingBox())!.y
  await send(page,keys.slice(0,30))
  await expect(page.locator('.sky')).toHaveAttribute('data-charge','3')
  await click(page,'一時停止')
  await click(page,'再開')
  await expect(page.locator('.spell')).toHaveCount(0)
  await send(page,keys.slice(30,33)+'x')
  await expect(page.locator('.sky')).toHaveAttribute('data-charge','0')
  await send(page,keys.slice(33,43))
  await expect(page.locator('.sky')).toHaveAttribute('data-charge','1')
  expect(Math.abs((await page.locator('kbd').first().boundingBox())!.y-y)).toBeLessThanOrEqual(2)
  expect(await page.evaluate(()=>document.body.scrollHeight)).toBeLessThanOrEqual(720)
  await send(page,keys.slice(43))
  await expect(page.locator('.spell[data-power="30"]')).toHaveCount(1)
  await expect(page.locator('.trophy')).toContainText('98.41%')
  await click(page,'もう一度')
  await expect(page.locator('.spell')).toHaveCount(0)
})
test('final boss can be replayed even after the last crown',async({page})=>{
  await page.addInitScript(k=>localStorage.setItem(k,JSON.stringify({version:1,
    best:Array(15).fill({right:100,total:100,crown:true})})),storage)
  await page.goto('./')
  await click(page,'旅行マップ')
  await page.getByRole('button',{name:/第1章へ戻る/}).click()
  await page.locator('.stop').last().click()
  for(let i=0;i<8;i++){
    const text=await page.locator('.phrase').getAttribute('aria-label')
    await send(page,split(text!).code)
  }
  await click(page,'もう一度')
  await expect(page.locator('.flight')).toContainText('3-5')
  await expect(page.locator('.toolbar')).toContainText('0 / 8')
})

test('9 and 10 characters keep the same size and R position at full HD',async({page})=>{
  await page.setViewportSize({width:1920,height:1080})
  await page.addInitScript(()=>{Math.random=()=>.273})
  await page.goto('./')
  await click(page,'練習を選ぶ')
  await click(page,'ガイド練習')
  await click(page,'旅行短文')
  await page.locator('select').selectOption('空港')
  await click(page,'練習開始')
  const positions=[]
  for(const length of [9,10]){
    const phrase=page.locator('.phrase')
    const ko=(await phrase.getAttribute('aria-label'))!
    expect(ko).toHaveLength(length)
    await page.evaluate(()=>document.fonts.ready)
    positions.push({
      size:await phrase.evaluate(el=>getComputedStyle(el).fontSize),
      y:(await page.locator('kbd').nth(3).boundingBox())!.y
    })
    await send(page,split(ko).code)
  }
  expect(positions[0]).toEqual(positions[1])
})

test('rapid input creates one assist per streak, reduced motion keeps the sprite anchored',async({page})=>{
  await page.goto('./')
  await click(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  const actors=await page.evaluate(async keys=>{
    const instances=new Set()
    for(const k of keys){
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+k.toUpperCase()}))
      await Promise.resolve()
      const ally=document.querySelector('.ally')
      if(ally)instances.add(ally)
    }
    return instances.size
  },keys.slice(0,19))
  expect(actors).toBe(1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('.sky')).toHaveAttribute('data-pose','0')
  await send(page,keys.slice(19,30))
  await expect(page.locator('.sky')).toHaveAttribute('data-pose','0')
  await expect(page.locator('.combo')).toContainText('流星')
  await expect(page.locator('.spell')).not.toBeVisible()
})

test('saved sound needs a gesture, playback denial never prevents typing',async({page})=>{
  await page.addInitScript(k=>{
    localStorage.setItem(k,JSON.stringify({muted:false}))
    Object.defineProperty(window,'AudioContext',{value:undefined})
  },optionsKey)
  await page.goto('./')
  await click(page,'音を開始')
  await click(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await expect(page.locator('.resumeAudio')).toBeVisible()
  await send(page,'rhdgkd')
  await expect(page.locator('meter')).toHaveAttribute('value','57')
})

test('one enemy for every frame of a burst, including consecutive syllable hits',async({page})=>{
  await page.goto('./')
  await click(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  const frames=await page.evaluate(async keys=>{
    const seen=[]
    for(const k of keys){
      window.dispatchEvent(new KeyboardEvent('keydown',{
        code:k===' '?'Space':'Key'+k.toUpperCase(),shiftKey:/[A-Z]/.test(k)
      }))
      // Flush each key separately. A single batched render can conceal stale sprites.
      await Promise.resolve()
      seen.push([document.querySelectorAll('.case').length,document.querySelector('meter')!.value])
    }
    return seen
  },keys)
  expect(frames).toEqual(Array.from({length:63},(_,i)=>[1,62-i]))
  await expect(page.locator('.trophy')).toContainText('100.00%')
})

test('clear sequence awards the current two stars and keeps the next stage accessible',async({page})=>{
  await page.setViewportSize({width:2552,height:1313})
  await page.goto('./')
  await click(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  // Three missed positions out of 63 earn two stars.
  await send(page,' r h d'+keys.slice(3))
  await expect(page.locator('.medal')).toHaveCount(2)
  await expect(page.locator('.lastWord')).toHaveCount(0)
  await expect(page.locator('.destination')).toContainText('1-2')
  expect((await page.locator('.trophy').boundingBox())!.y).toBeLessThan(1313*.5)
  const timings=await page.locator('.medal').evaluateAll(nodes=>nodes.map(node=>parseFloat(getComputedStyle(node).animationDelay)))
  expect(timings[1]).toBeGreaterThan(timings[0])
  await click(page,'次へ')
  await expect(page.locator('.victory')).toHaveCount(0)
  await expect(page.locator('.flight')).toContainText('1-2')
})

test('reduced motion gives an immediate still result and quiet study ends without a battle',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:2534,height:1319})
  await page.goto('./')
  await click(page,'アドベンチャー')
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await send(page,keys)
  await expect(page.locator('.medal')).toHaveCount(3)
  await expect(page.locator('.medal').last()).toHaveCSS('animation-name','none')
  await click(page,'マップへ')
  await click(page,'ホームへ戻る')
  await click(page,'もくもく学習')
  for(let n=0;n<10;n++){
    const text=await page.locator('.phrase').getAttribute('aria-label')
    await send(page,split(text!).code)
  }
  await expect(page.locator('.quiet .results')).toContainText('10 / 10問')
  await expect(page.locator('.victory,.lastWord,.destination')).toHaveCount(0)
  expect((await page.locator('.results').boundingBox())!.y).toBeLessThan(1319*.35)
  await click(page,'もう一度')
  await expect(page.locator('.phrase')).toBeVisible()
})
