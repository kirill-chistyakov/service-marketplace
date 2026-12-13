import { expect, test } from '@playwright/test'

test('home page opens', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle('Service Marketplace')
  await expect(page.getByRole('heading', { name: 'Service Marketplace' })).toBeVisible()
})
