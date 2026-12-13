import { expect, test } from '@playwright/test'

test('home page opens', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle('Service Marketplace')
  await expect(page.getByRole('heading', { name: 'Find a specialist' })).toBeVisible()
})

test('a guest sees Create a listing and Sign in in the header', async ({ page }) => {
  await page.goto('/')

  const header = page.getByRole('banner')
  await expect(header.getByRole('link', { name: 'Service Marketplace' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Create a listing' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Sign in' })).toBeVisible()
})

test('an unknown address shows Page not found', async ({ page }) => {
  await page.goto('/no-such-page')

  await expect(page.getByRole('heading', { name: 'Page not found.' })).toBeVisible()
})
