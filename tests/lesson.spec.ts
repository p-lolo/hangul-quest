import {test,expect} from '@playwright/test'
test('subpath, hints, replay and reset',async({page})=>{
  await page.goto('./')
  await expect(page.locator('h1')).toHaveText('ㅏ')
  await page.keyboard.press('a')
  await expect(page.locator('p')).toContainText('おしい')
  for(const k of 'kjhnlm') await page.keyboard.press(k)
  await expect(page.locator('.on')).toContainText('K')
  await page.keyboard.press('k')
  await page.getByRole('button',{name:'もう一度遊ぶ'}).click()
  await expect(page.locator('progress')).toHaveAttribute('value','0')
})
