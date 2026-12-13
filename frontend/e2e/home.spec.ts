import { expect, test } from '@playwright/test'

test('home page shows the category tiles', async ({ page }) => {
  await page.goto('/')

  await expect(page).toHaveTitle('Service Marketplace')
  await expect(page.getByRole('heading', { name: 'Find a specialist' })).toBeVisible()
  const categories = page.getByRole('region', { name: 'Categories' })
  await expect(categories.getByRole('listitem')).toHaveText(['Plumbing'])
})

test('gray blocks show while the categories load', async ({ page }) => {
  await page.route('**/v1/categories', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await route.continue()
  })
  await page.goto('/')

  await expect(page.getByLabel('Loading')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Categories' })).toBeVisible()
  await expect(page.getByLabel('Loading')).toBeHidden()
})

test('a server error shows Something went wrong', async ({ page }) => {
  await page.route('**/v1/categories', (route) => route.fulfill({ status: 500 }))
  await page.goto('/')

  await expect(page.getByText('Something went wrong. Try again.')).toBeVisible()
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toBeVisible()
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
