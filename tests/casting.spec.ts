import {expect,test,type Page} from '@playwright/test'
import {split} from '../src/guided'
import {studyKey} from '../src/learning'
import {storage} from '../src/progress'
import {route} from '../src/route'
import {airport} from '../src/travel'

test.use({viewport:{width:1280,height:720}})

const button=(page:Page,name:string)=>page.getByRole('button',{name})
const keys=airport.items.map(p=>split(p.ko).code).join('')
const send=(page:Page,code:string)=>page.evaluate(code=>{
  for(const key of code)window.dispatchEvent(new KeyboardEvent('keydown',{
    code:key===' '?'Space':'Key'+key.toUpperCase(),shiftKey:/[A-Z]/.test(key)
  }))
},code)

test.beforeEach(async({page})=>{
  // Pause before navigating, so loading fonts or CI scheduling cannot advance the tutor.
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  await page.goto('./')
  await button(page,'旅行マップ').click()
  await page.getByRole('radio',{name:'Normal'}).check()
  await page.locator('.stop').first().click()
  await expect(page.locator('.phrase')).toHaveAttribute('aria-label','공항')
})

test('recall waits 2/4/6 seconds, then resets on each correct key and syllable',async({page})=>{
  const breakdown=page.locator('.phrase b:visible')
  const target=page.locator('.board kbd.on')
  const board=page.locator('.board')
  await page.evaluate(()=>document.fonts.ready)
  const focus=page.locator('.phrase [aria-current=step] > span')
  const initial=await focus.boundingBox()
  const key=await board.locator('kbd').first().boundingBox()
  await page.clock.runFor(1999)
  await expect(breakdown).toHaveCount(0)
  await expect(target).toHaveCount(0)
  await expect(board.locator('kbd em:visible')).toHaveCount(0)
  await page.clock.runFor(1)
  await expect(breakdown).toHaveText(['ㄱ','ㅗ','ㅇ'])
  await page.clock.runFor(1999)
  await expect(target).toHaveCount(0)
  await page.clock.runFor(1)
  await expect(target).toHaveText('ㄱ')
  await page.clock.runFor(1999)
  await expect(board).not.toContainText(/[A-Z]/)
  await page.clock.runFor(1)
  await expect(target).toHaveText(/R\s*ㄱ/)
  expect(await focus.boundingBox()).toEqual(initial)
  expect(await board.locator('kbd').first().boundingBox()).toEqual(key)
  await page.keyboard.press('r')
  await expect(page.locator('.building')).toHaveText('ㄱ')
  await expect(target).toHaveCount(0)
  await page.clock.runFor(1999)
  await expect(breakdown).toHaveCount(0)
  await page.keyboard.press('h')
  await expect(page.locator('.building')).toHaveText('고')
  await page.keyboard.press('/')
  await expect(target).toHaveText(/D\s*ㅇ/)
  await page.keyboard.press('d')
  await expect(page.locator('.building')).toHaveText('공')
  await expect(target).toHaveCount(0)
  await expect(breakdown).toHaveCount(0)
  await page.clock.runFor(2000)
  await expect(breakdown).toHaveText(['ㅎ','ㅏ','ㅇ'])
})

test('errors do not reveal keys, and pause, settings and hidden time do not count',async({page})=>{
  const breakdown=page.locator('.phrase b:visible')
  await page.clock.runFor(1200)
  await page.keyboard.press('a')
  await expect(page.locator('.keyNote')).toHaveAttribute('data-error','true')
  await expect(breakdown).toHaveCount(0)
  await expect(page.locator('.board kbd.on')).toHaveCount(0)
  await button(page,'一時停止').click()
  await page.clock.runFor(7000)
  await button(page,'再開').click()
  await button(page,'設定').click()
  await page.clock.runFor(7000)
  await button(page,'閉じる').click()
  // Wait until React handles the native close event and resumes the timer.
  await expect(page.locator('dialog')).toHaveCount(0)
  const hide=(hidden:boolean)=>page.evaluate(hidden=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
    document.dispatchEvent(new Event('visibilitychange'))
  },hidden)
  await hide(true)
  await page.clock.runFor(7000)
  await page.keyboard.press('r')
  await hide(false)
  await page.clock.runFor(799)
  await expect(page.locator('.building')).toHaveText('')
  await expect(breakdown).toHaveCount(0)
  await page.clock.runFor(1)
  await expect(breakdown).toHaveText(['ㄱ','ㅗ','ㅇ'])
})

test('requesting help on 왔 explains Shift, and T alone cannot complete the syllable',async({page})=>{
  const shift=keys.lastIndexOf('T')
  expect(shift).toBeGreaterThan(0)
  await send(page,keys.slice(0,shift))
  await expect(page.locator('.building')).toContainText('와')
  await page.keyboard.press('/')
  await expect(page.locator('kbd.on')).toHaveText(/T\s*ㅆ/)
  await expect(page.locator('.keyNote')).toContainText(/シフト|Shift/i)
  await page.keyboard.press('t')
  await expect(page.locator('.keyNote')).toContainText(/シフト|Shift/i)
  await expect(page.locator('.building')).toContainText('와')
  await page.keyboard.press('Shift+KeyT')
  await expect(page.locator('.building')).toContainText('왔')
})

test('ten recommendations stay in the stage pool, with a reason for every completed prompt',async({page})=>{
  await send(page,keys)
  await expect(page.locator('.reflectionBand')).toContainText(/自力で完成\s*24\/24/)
  await button(page,'おすすめ練習').click()
  const pool=[...route[0].words,...route[0].lines].map(p=>p.ko)
  const played:string[]=[]
  for(let i=0;i<10;i++){
    await expect(page.locator('.toolbar')).toContainText('おすすめ練習　'+i+' / 10')
    await expect(page.locator('.reasons')).toHaveCount(0)
    const ko=(await page.locator('.phrase').getAttribute('aria-label'))!
    expect(pool).toContain(ko)
    played.push(ko)
    await send(page,split(ko).code)
  }
  expect(new Set(played).size).toBe(10)
  await page.getByText('この10問を選んだ理由').click()
  const reasons=page.locator('.reasons p')
  await expect(reasons).toHaveCount(10)
  const rows=await reasons.allInnerTexts()
  rows.forEach((text,i)=>{
    expect(text.startsWith(played[i])).toBe(true)
    expect(text).toMatch(/(弱点|経験不足|定着確認|自由抽選)\s+\S/)
  })
})

test('mastery survives reload, and confirmed reset clears only learning history',async({page})=>{
  await send(page,keys)
  await expect(page.locator('.trophy')).toBeVisible()
  const journey=await page.evaluate(k=>localStorage.getItem(k),storage)
  expect(journey).toBeTruthy()
  await page.reload()
  await button(page,'アドベンチャー').click()
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await button(page,'終了').click()
  await button(page,'詳しく').click()
  const dialog=page.getByRole('dialog')
  await dialog.getByRole('button',{name:'思い出す'}).click()
  const row=dialog.getByRole('row').filter({has:page.getByRole('rowheader',{name:'基本子音'})})
  await expect(row.getByRole('cell').first()).toHaveText(/^[1-9]\d*$/)
  await button(page,'記録を初期化').click()
  await button(page,'やめる').click()
  await expect(row).not.toContainText('未計測')
  await button(page,'記録を初期化').click()
  await button(page,'文字の記録だけ消す').click()
  await expect(row).toContainText('未計測')
  expect(await page.evaluate(k=>localStorage.getItem(k),studyKey)).toBeNull()
  expect(await page.evaluate(k=>localStorage.getItem(k),storage)).toBe(journey)
  await page.reload()
  await button(page,'アドベンチャー').click()
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await expect(page.locator('.flight')).toContainText('1-2')
})

test('showing the full word first never awards unaided recall for its second syllable',async({page})=>{
  // Adventure difficulty is locked. Exercise the original mixed guide flow in quiet practice.
  await page.reload()
  await button(page,'もくもく学習').click()
  await page.locator('.levels button').first().click()
  await page.locator('.recall').click()
  const lengths=[]
  for(let i=0;i<2;i++){
    const ko=(await page.locator('.phrase').getAttribute('aria-label'))!
    lengths.push([...ko].filter(c=>/[가-힣]/.test(c)).length)
    await send(page,split(ko).code)
  }
  await button(page,'終了').click()
  await button(page,'詳しく').click()
  const sessions=page.locator('.reflectionSession')
  await expect(sessions.first()).toContainText('思い出す　'+lengths[1]+'文字')
  await expect(sessions.last()).toContainText('固定ヒント　'+lengths[0]+'文字')
})

test('storage refusal preserves prior records and lets the player continue on this page',async({page})=>{
  await send(page,keys)
  const snapshot=()=>page.evaluate(([key,journey])=>[localStorage.getItem(key),localStorage.getItem(journey)],[studyKey,storage])
  const previous=await snapshot()
  expect(previous.every(Boolean)).toBe(true)
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}})
  await button(page,'次へ').click()
  while(await page.locator('.phrase').count()){
    const ko=(await page.locator('.phrase').getAttribute('aria-label'))!
    await send(page,split(ko).code)
  }
  await expect(page.locator('.reflection')).toContainText('保存できません')
  await expect(page.locator('footer')).toContainText('保存できません')
  await button(page,'次へ').click()
  await expect(page.locator('.flight')).toContainText('1-3')
  await page.reload()
  expect(await snapshot()).toEqual(previous)
  await button(page,'アドベンチャー').click()
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await expect(page.locator('.flight')).toContainText('1-2')
})
