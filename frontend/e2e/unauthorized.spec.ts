import { expect, test } from '@playwright/test'

test('an action that needs an account opens Sign up, and after it the user comes back', async ({ page }) => {
  // No screen needs an account yet, so a 401 on the categories stands in for one.
  let first = true
  await page.route('**/v1/categories', async (route) => {
    if (!first) return route.continue()
    first = false
    await route.fulfill({
      status: 401,
      contentType: 'application/problem+json',
      body: JSON.stringify({ type: 'about:blank', title: 'Not signed in', status: 401, code: 'unauthorized' }),
    })
  })
  await page.goto('/?from=test')

  await expect(page).toHaveURL('/sign-up?next=%2F%3Ffrom%3Dtest')
  await page.getByLabel('First name').fill('Victoria')
  await page.getByLabel('Last name').fill('Smith')
  await page.getByLabel('Phone').fill('+31612345678')
  await page.getByLabel('Password').fill('secret-123')
  await page.getByRole('button', { name: 'Sign up' }).click()

  await expect(page).toHaveURL('/?from=test')
})
