import {expect,test} from '@playwright/test'
import {storage} from '../src/progress.ts'
import {passportPrefix} from '../src/passport.ts'

test('legacy stamps, hidden souvenirs, keyboard zoom and an upgrade from another tab',async({page,context})=>{
  const sibling=await context.newPage()
  await sibling.route('**/sibling',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await sibling.goto('./sibling')
  await sibling.evaluate(key=>{
    const best=Array(15).fill({right:91,total:100,crown:false})
    localStorage.setItem(key,JSON.stringify({version:1,best}))
  },storage)
  await page.goto('./')
  const trigger=page.getByRole('button',{name:/旅のパスポート/}).first()
  await trigger.press('Enter')
  const dialog=page.getByRole('dialog',{name:'旅のパスポート'})
  await expect(dialog).toBeVisible()
  await dialog.locator('.stampGrid button').first().click()
  await expect(dialog.locator('.stampDates')).toContainText('初訪問 記録なし初クリア 記録なし')
  await expect(dialog.locator('.stampStats')).toContainText('クリア')
  await expect(dialog.locator('.diaryPicture img')).toHaveCount(1)
  await dialog.getByText('日本語訳・ことば').click()
  await expect(dialog.getByText('韓国に旅行に来ました。',{exact:false})).toBeVisible()
  await dialog.getByRole('button',{name:/記念絵を拡大/}).click()
  const zoom=page.getByRole('dialog',{name:'記念絵の拡大'})
  await expect(zoom).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(zoom).toBeHidden()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('PageDown')
  await page.keyboard.press('PageDown')
  await expect(dialog.locator('.stampFlip')).toContainText('3 / 4')
  await expect(dialog.locator('.stampGrid [aria-pressed=true]')).toBeFocused()
  await dialog.getByRole('button',{name:/水原/}).click()
  await expect(dialog.locator(".diaryTitle")).toContainText("水原")
  await expect(dialog.locator('.stampStats')).toContainText('未訪問')
  await expect(dialog.locator('.diaryPicture img,.diaryNote')).toHaveCount(0)

  await sibling.evaluate(prefix=>localStorage.setItem(prefix+'10.visit','2026-01-02'),passportPrefix)
  await expect(dialog.locator('.stampDates')).toContainText('初訪問 2026-01-02')
  await sibling.evaluate(key=>{
    const best=Array(55).fill(null)
    best.fill({right:91,total:100,crown:false},0,15)
    best.fill({right:100,total:100,crown:true},50,55)
    localStorage.setItem(key,JSON.stringify({version:1,best}))
  },storage)
  await expect(dialog.locator('.stampStats')).toContainText('ホログラム')
  await expect(dialog.locator('.diaryNote')).toContainText('성벽을 따라 걸었어요.')
  await expect(dialog.locator('.passportRanks').getByText('未挑戦')).toHaveCount(3)
  await sibling.close()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('every page button reads the same city as the stamp, even when route and save order differ',async({page})=>{
  await page.goto('./')
  await page.getByRole('button',{name:'旅のパスポート'}).first().click()
  const stamp=page.locator('.stampGrid button')
  for(let n=0;n<4;n++){
    if(n)await page.getByRole('button',{name:/次のページ/}).click()
    for(const button of await stamp.all()){
      const label=await button.locator('span').innerText()
      await button.click()
      await expect(button).toHaveAttribute('aria-pressed','true')
      await expect(page.locator('.diaryTitle')).toContainText(label)
    }
  }
})
