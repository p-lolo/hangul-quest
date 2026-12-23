import {expect,test,type Page} from '@playwright/test'
import {split} from '../src/guided'
import {airport} from '../src/travel'
import {historyPrefix} from '../src/history'
import {storage} from '../src/progress'
import {growthKey} from '../src/growth'

const click=(p:Page,name:string)=>p.getByRole('button',{name}).first().click()
const entries=(p:Page)=>p.evaluate(prefix=>Object.keys(localStorage).filter(k=>k.startsWith(prefix))
  .flatMap(k=>JSON.parse(localStorage[k]).entries),historyPrefix)
const keys=airport.items.map(p=>split(p.ko).code).join('')
const send=(page:Page,text:string)=>page.evaluate(text=>{
  for(const k of text)window.dispatchEvent(new KeyboardEvent('keydown',{code:k===' '?'Space':'Key'+k.toUpperCase(),shiftKey:/[A-Z]/.test(k)}))
},text)
async function start(p:Page){
  await p.goto('./')
  await click(p,'旅行マップ')
  await p.getByRole('radio',{name:'Normal'}).check()
  await p.locator('.stop').first().click()
}

test('one record per completion, next local day, review and keyboard navigation',async({page})=>{
  await page.clock.setFixedTime(new Date(2026,1,28,23,59))
  await start(page)
  await send(page,'x'+keys)
  await expect(page.locator('.logDiff')).toContainText('初回')
  expect(await entries(page)).toMatchObject([{kind:'冒険',day:'2026-02-28',review:false,recall:{solo:23,n:24}}])
  await click(page,'この1問だけ')
  await send(page,'rhdgkd')
  await expect(page.locator('.trophy')).toBeVisible()
  const rows=await entries(page)
  expect(rows).toHaveLength(2)
  expect(rows.filter(e=>e.review)).toHaveLength(1)
  await page.clock.setFixedTime(new Date(2026,2,1,0,1))
  await click(page,'もう一度')
  for(let i=0;i<5;i++)await send(page,split((await page.locator('.phrase').getAttribute('aria-label'))!).code)
  await expect(page.locator('.logDiff')).toContainText('前回 23/24')
  await page.getByRole('button',{name:'学習記録'}).press('Enter')
  await expect(page.locator('.logSeal')).toContainText('2 日')
  await page.getByRole('button',{name:'前の月'}).press('Enter')
  await page.getByRole('button',{name:/2026-02-28/}).press('Enter')
  await expect(page.locator('.logSessions>details')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.locator('.trophy')).toBeVisible()
  await page.reload()
  expect(await entries(page)).toHaveLength(3)
  await click(page,'学習記録')
  await click(page,'分析')
  await expect(page.locator('.logKeys')).toHaveCount(3)
  await click(page,'おすすめ練習')
  await expect(page.locator('.quiet .toolbar')).toContainText('おすすめ練習')
})

test('backup preview, malformed file, cancel, reset, restore, duplicate, other tab',async({page,context})=>{
  await start(page)
  await send(page,keys)
  await click(page,'学習記録')
  await click(page,'保存と復元')
  const before=await entries(page)
  const save=await page.evaluate(k=>localStorage.getItem(k),storage)
  const growth=await page.evaluate(k=>localStorage.getItem(k),growthKey)
  expect(growth).toBeTruthy()
  const download=page.waitForEvent('download')
  await click(page,'JSONを書き出す')
  const file=await (await download).path()
  const input=page.locator('.journal input')
  await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version":8}')})
  await expect(page.locator('.journal [role=status]')).toContainText('読み込めません')
  await input.setInputFiles(file)
  await expect(page.locator('.journal')).toContainText('重複 1件')
  await click(page,'キャンセル')
  expect(await entries(page)).toEqual(before)
  await click(page,'練習履歴の初期化')
  await click(page,'練習履歴だけ削除')
  expect(await entries(page)).toHaveLength(0)
  expect(await page.evaluate(k=>localStorage.getItem(k),storage)).toBe(save)
  const tab=await context.newPage()
  await tab.goto('./')
  await click(tab,'学習記録')
  await input.setInputFiles(file)
  await expect(page.locator('.journal')).toContainText('新規 1件')
  await click(page,'新規分を追加')
  await expect(tab.locator('.logTools')).toContainText('1回')
  expect(await page.evaluate(k=>localStorage.getItem(k),growthKey)).toBe(growth)
  expect(await entries(page)).toEqual(before)
  await tab.close()
})

for(const [width,height] of [[390,844],[820,720]]){
  test('compact screen keeps the keyboard in view at '+width,async({page})=>{
    await page.setViewportSize({width,height})
    await page.goto('./')
    await click(page,'アドベンチャー')
    await page.getByRole('button',{name:'冒険を続ける'}).click()
    await page.evaluate(()=>document.fonts.ready)
    await expect(page.locator('.hint-bar')).toBeInViewport({ratio:1})
    await expect(page.locator('.board')).toBeInViewport({ratio:1})
    const y=(await page.locator('.reading').boundingBox())!.y
    await click(page,'今すぐヒント')
    expect((await page.locator('.reading').boundingBox())!.y).toBe(y)
    await click(page,'ヒントを戻す')
    await expect(page.locator('.board')).toBeInViewport({ratio:1})
  })
}

test('an interrupted run leaves no entry and a full journal never blocks replay',async({page})=>{
  await page.addInitScript(prefix=>{
    const write=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,value){
      if(key.startsWith(prefix))throw new DOMException('full','QuotaExceededError')
      return write.call(this,key,value)
    }
  },historyPrefix)
  await start(page)
  await send(page,'rhdgkd')
  await start(page)
  expect(await entries(page)).toEqual([])
  await send(page,keys)
  await expect(page.locator('.reflectionBand')).toContainText('未保存')
  expect(await entries(page)).toEqual([])
  await click(page,'もう一度')
  await expect(page.locator('.phrase')).toBeVisible()
})
