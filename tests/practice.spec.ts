import {test,expect,type Page} from '@playwright/test'
import {toKeys} from '../src/hangul'

test.use({viewport:{width:1280,height:720}})
test.beforeEach(async({page})=>{await page.goto('./');await page.getByRole('button',{name:'練習を選ぶ'}).click()})
const click=(page:Page,name:string)=>page.getByRole('button',{name,exact:true}).click()
test('custom range, no candidates, previous settings, review and retry',async({page})=>{
  await click(page,'フリープレイ')
  await click(page,'カスタム')
  await click(page,'解除')
  await expect(page.getByRole('button',{name:'練習スタート'})).toBeDisabled()
  await click(page,'ㅓ')
  await click(page,'練習スタート →')
  await page.keyboard.type('hjjjjjjjjjj')
  await expect(page.locator('.rate')).toContainText('90.9%')
  await click(page,'間違えた問題だけ復習（1）')
  await page.keyboard.press('j')
  await expect(page.locator('h2')).toHaveText('目標達成！')
  await click(page,'同じ設定でもう一度')
  await expect(page.locator('.score')).toContainText('0 / 1問')
  await page.reload()
  await page.getByRole('button',{name:'練習を選ぶ'}).click()
  await click(page,'フリープレイ')
  await expect(page.locator('.launch')).toBeInViewport({ratio:1})
  await click(page,'↻ 前回と同じ設定')
  await expect(page.locator('.score')).toContainText('0 / 10問')
  await expect(page.locator('h1')).toHaveText('ㅓ')
})
test('both shifts, hints, repeat and composing guards, then next lesson',async({page})=>{
  await click(page,'全キーレッスン')
  await page.locator('.courses>div').nth(5).locator('button').first().click()
  await expect(page.locator('article')).toContainText('右手の小指')
  const key=async()=>toKeys(await page.locator('h1').innerText())
  const first=await key()
  for(const flag of ['repeat','isComposing','ctrlKey'])
    await page.evaluate(({first,flag})=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+first,shiftKey:true,[flag]:true}))
    },{first,flag})
  await expect(page.locator('.score')).toContainText('0 / 5問')
  await page.locator('.levels button').last().click()
  await page.keyboard.press('/')
  await expect(page.locator('article')).not.toContainText(/[A-Za-z]/)
  await expect(page.locator('.on')).toHaveCount(1)
  for(let i=0;i<5;i++){
    const shift=i%2?'ShiftLeft':'ShiftRight'
    await page.keyboard.down(shift)
    await page.keyboard.press('Key'+await key())
    await page.keyboard.up(shift)
    await expect(page.locator('kbd')).toHaveCount(0)
  }
  await click(page,'次へ · シフトと母音 →')
  await page.keyboard.press('/')
  await expect(page.locator('article')).toContainText('左手の小指')
})
test('explicit IME answers, empty next input and missed words only',async({page})=>{
  await click(page,'フリープレイ')
  await click(page,'初級単語10問')
  const input=page.locator('input')
  const first=await page.locator('h1').innerText()
  await input.dispatchEvent('compositionstart')
  await input.fill('오답')
  await expect(page.getByRole('button',{name:'回答する'})).toBeDisabled()
  await input.dispatchEvent('compositionend')
  await input.press('Enter')
  await expect(page.locator('.score')).toContainText('0 / 10問')
  await click(page,'回答する')
  await click(page,'次の単語へ →')
  await expect(input).toHaveValue('')
  await input.fill(await page.locator('h1').innerText())
  await click(page,'回答する')
  await click(page,'終了')
  await expect(page.locator('.rate')).toContainText('50.0%')
  await click(page,'間違えた問題だけ復習（1）')
  await expect(page.locator('h1')).toHaveText(first)
})
test('endless 1000 immediate inputs with stable preview and no duplicate handlers',async({page})=>{
  await click(page,'∞ エンドレス')
  for(let i=0;i<3;i++){
    await click(page,'Ⅱ 一時停止')
    await page.keyboard.press('a')
    await click(page,'▶ 再開')
  }
  const times=await page.evaluate(async()=>{
    const timings=[]
    let start=performance.now()
    for(let i=1;i<=1000;i++){
      const cap=document.querySelector('.on')!.textContent![0]
      const preview=document.querySelector('.target span')!.textContent
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+cap,key:cap}))
      await Promise.resolve()
      if(document.querySelector('h1')!.textContent!==preview ||
        document.querySelector('.score b')!.textContent!==i+'問') throw Error('preview/count mismatch '+i)
      if(i%250===0){timings.push(performance.now()-start);start=performance.now()}
    }
    return timings
  })
  console.log('250問ごとの処理時間 (ms)',times)
  await click(page,'終了')
  await expect(page.locator('.rate')).toContainText('100.0%')
  await expect(page.locator('dd').nth(1)).toHaveText('1000')
})
test('time limit skips paused time and ends only the active run',async({page})=>{
  await page.clock.install()
  await click(page,'フリープレイ')
  await click(page,'1分')
  await click(page,'練習スタート →')
  await page.clock.fastForward(20000)
  await click(page,'Ⅱ 一時停止')
  await page.clock.fastForward(70000)
  await click(page,'▶ 再開')
  await expect(page.locator('.score')).toContainText('01:00')
  await page.clock.fastForward(41000)
  await expect(page.locator('h2')).toHaveText('時間終了')
  await expect(page.locator('dd').nth(3)).toHaveText('01:00')
  await click(page,'同じ設定でもう一度')
  await expect(page.locator('.score')).toContainText('00:00')
})
