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
  await expect(page.getByRole('banner').getByRole('link', { name: 'Service Marketplace' })).toBeVisible()
})

test('an unknown address shows Page not found', async ({ page }) => {
  await page.goto('/no-such-page')

  await expect(page.getByRole('heading', { name: 'Page not found.' })).toBeVisible()
})

test('Search works only when both a category and a city are picked', async ({ page }) => {
  await page.route('**/v1/cities', (route) => route.fulfill({ json: [{ slug: 'amsterdam', name: 'Amsterdam' }] }))
  await page.goto('/')
  const search = page.getByRole('button', { name: 'Search' })
  await expect(search).toBeDisabled()

  await page.getByRole('button', { name: 'Plumbing' }).click()
  await expect(page.getByRole('combobox', { name: 'Category' })).toContainText('Plumbing')
  await expect(search).toBeDisabled()

  await page.getByRole('combobox', { name: 'City' }).click()
  await page.getByRole('option', { name: 'Amsterdam' }).click()
  await search.click()
  await expect(page).toHaveURL('/search?category=plumbing&city=amsterdam')
})
