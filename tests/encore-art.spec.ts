import {expect,test,type Page} from '@playwright/test'
import {split} from '../src/guided'
import {airport} from '../src/travel'
import {storage} from '../src/progress'
import {studyKey} from '../src/learning'
import {historyPrefix} from '../src/history'

const keys=airport.items.map(p=>split(p.ko).code).join('')
const send=(page:Page,code:string)=>page.evaluate(async code=>{
  for(const key of code){
    window.dispatchEvent(new KeyboardEvent('keydown',{
      code:key===' '?'Space':'Key'+key.toUpperCase(),shiftKey:/[A-Z]/.test(key)
    }))
    // Let React commit each hit separately even in this maximum speed run.
    await Promise.resolve()
    if(document.querySelectorAll('.cutin').length>1)throw Error('stacked cards')
  }
},code)

async function firstStage(page:Page,roll:number){
  await page.goto('./')
  await page.evaluate(roll=>{
    // Leave completion IDs and the learning RNG untouched.
    const original=crypto.getRandomValues.bind(crypto)
    let draws=0
    crypto.getRandomValues=buffer=>{
      if(buffer instanceof Uint32Array && buffer.length===1){
        buffer[0]=Math.floor(roll*4294967296)
        document.body.dataset.draws=String(++draws)
        return buffer
      }
      return original(buffer)
    }
  },roll)
  // Hold the artwork for assertions without depending on the compositor's clock.
  await page.addStyleTag({content:'.cutin,.cutin *{animation-play-state:paused!important}'})
  await page.getByRole('button',{name:'アドベンチャー'}).click()
  await page.getByRole('button',{name:'冒険を続ける'}).click()
  await expect(page.locator('.flight')).toContainText('1-1')
}

async function card(page:Page,expected:string){
  const active=page.locator('.cutin')
  await expect(active).toHaveAttribute('data-card',expected)
  const image=active.locator('img')
  await image.evaluate(el=>(el as HTMLImageElement).decode())
  await expect(image).toBeVisible()
  await expect(image).toHaveAttribute('src',new RegExp('/'+expected+'(?:-[\\w-]+)?\\.webp'))
}

test('seven cut-ins change neither 1-1 prompts, practice records nor the score',async({page})=>{
  test.setTimeout(90000)
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  const outcomes=[]
  for(const variant of ['A','B','R']){
    await firstStage(page,variant==='A'?.2:variant==='B'?.85:.01)
    const prompts:string[]=[]
    const prefix=variant==='B'?'B':'A'
    let index=0
    for(const item of airport.items){
      prompts.push((await page.locator('.phrase').getAttribute('aria-label'))!)
      const end=index+split(item.ko).code.length
      for(const n of [10,20,30,32,33,63]){
        if(n<=index||n>end)continue
        await send(page,keys.slice(index,n))
        index=n
        if(n===10||n===20)await card(page,n+prefix)
        if(n===30){
          await expect(page.locator('.cutin')).toHaveCount(0)
          await expect(page.locator('.forecast')).toHaveAttribute('data-card','30'+variant)
          const draws=await page.locator('body').getAttribute('data-draws')
          await page.getByRole('button',{name:'一時停止'}).click()
          await expect(page.locator('.forecast')).toHaveCount(0)
          await page.getByRole('button',{name:'再開'}).click()
          await expect(page.locator('.forecast')).toHaveAttribute('data-card','30'+variant)
          await expect(page.locator('body')).toHaveAttribute('data-draws',draws!)
        }
        if(n===32)await card(page,'30'+variant)
        if(n===33){
          await page.keyboard.press('x') // Re-earn exactly 30 on the last hit.
          await expect(page.locator('.cutin')).toHaveCount(0)
        }
      }
      await send(page,keys.slice(index,end))
      index=end
    }
    await card(page,'30'+variant)
    await expect(page.locator('.spell')).toHaveCount(1)
    await expect(page.locator('.medal')).toHaveCount(3)
    await expect(page.locator('.trophy')).toContainText('98.41%')
    await expect(page.locator('body')).toHaveAttribute('data-draws',variant==='R'?'6':'8')
    const result=await page.evaluate(({storage,studyKey,historyPrefix})=>{
      const logs=Object.keys(localStorage).filter(k=>k.startsWith(historyPrefix))
      const history=logs.flatMap(k=>JSON.parse(localStorage.getItem(k)!).entries)
      const result={book:localStorage.getItem(storage),mastery:localStorage.getItem(studyKey),
        history:history.map(entry=>({...entry,id:null}))}
      localStorage.clear()
      return result
    },{storage,studyKey,historyPrefix})
    expect(result.book).toBeTruthy()
    expect(result.mastery).toBeTruthy()
    expect(result.history).toHaveLength(1)
    expect(prompts).toEqual(airport.items.map(p=>p.ko))
    outcomes.push({prompts,...result})
  }
  expect(outcomes[1]).toEqual(outcomes[0])
  expect(outcomes[2]).toEqual(outcomes[0])
})

test('a wrong key during charging cancels the ticket, and reduced motion keeps the combo',async({page})=>{
  await firstStage(page,.01)
  await send(page,keys.slice(0,30))
  await expect(page.locator('.forecast')).toHaveAttribute('data-card','30R')
  await page.keyboard.press('x')
  await expect(page.locator('.forecast')).toHaveCount(0)
  await send(page,keys.slice(30,32))
  await expect(page.locator('.cutin')).toHaveCount(0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await send(page,keys.slice(32,60))
  await expect(page.locator('.combo')).toContainText('30')
  await expect(page.locator('.cutin,.forecast')).toHaveCount(0)
})
