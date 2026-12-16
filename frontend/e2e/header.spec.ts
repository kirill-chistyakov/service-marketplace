import { expect, type Page, test } from '@playwright/test'

function answerMe(page: Page, me: object | null) {
  return page.route('**/v1/me', (route) =>
    route.fulfill(
      me
        ? { json: me }
        : {
            status: 401,
            contentType: 'application/problem+json',
            body: JSON.stringify({ type: 'about:blank', title: 'Not signed in', status: 401, code: 'unauthorized' }),
          },
    ),
  )
}

const user = {
  id: '6f1c0a52-3b7e-4c1d-9a35-1f8e2b7c4d10',
  first_name: 'Victoria',
  last_name: 'Smith',
  role: 'user',
  member_since: '2026-12-01T10:00:00Z',
}

test('a guest sees Create a listing and Sign in, and stays a guest', async ({ page }) => {
  await answerMe(page, null)
  await page.goto('/')

  const header = page.getByRole('banner')
  await expect(header.getByRole('link', { name: 'Create a listing' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Sign in' })).toBeVisible()
  await expect(page).toHaveURL('/')
})

test('a signed-in user without a listing sees Messages, My listing, and Sign out', async ({ page }) => {
  await answerMe(page, user)
  await page.goto('/')

  const header = page.getByRole('banner')
  await expect(header.getByRole('link', { name: 'Messages' })).toHaveAttribute('href', '/messages')
  await expect(header.getByRole('link', { name: 'My listing' })).toHaveAttribute('href', '/listings/new')
  await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Sign in' })).toBeHidden()
})

test('My listing opens the listing when there is one', async ({ page }) => {
  await answerMe(page, { ...user, listing_id: '0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30' })
  await page.goto('/')

  await expect(page.getByRole('banner').getByRole('link', { name: 'My listing' })).toHaveAttribute(
    'href',
    '/listings/0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30',
  )
})

test('the moderator sees Reports and Sign out', async ({ page }) => {
  await answerMe(page, { ...user, role: 'moderator' })
  await page.goto('/')

  const header = page.getByRole('banner')
  await expect(header.getByRole('link', { name: 'Reports' })).toHaveAttribute('href', '/reports')
  await expect(header.getByRole('button', { name: 'Sign out' })).toBeVisible()
  await expect(header.getByRole('link', { name: 'Messages' })).toBeHidden()
})

test('Sign out ends the session and shows the guest header on Home', async ({ page }) => {
  await answerMe(page, user)
  let signedOut = false
  await page.route('**/v1/auth/sign-out', async (route) => {
    signedOut = true
    await route.fulfill({ status: 204 })
  })
  await page.goto('/sign-up')

  await page.getByRole('banner').getByRole('button', { name: 'Sign out' }).click()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toBeVisible()
  expect(signedOut).toBe(true)
})
