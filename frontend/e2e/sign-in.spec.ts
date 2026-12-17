import { expect, type Page, test } from '@playwright/test'

async function signIn(page: Page) {
  await page.getByLabel('Phone').fill('+31 6 1234 5678')
  await page.getByLabel('Password').fill('secret-123')
  await page.getByRole('button', { name: 'Sign in' }).last().click()
}

function problem(status: number, code: string) {
  return {
    status,
    contentType: 'application/problem+json',
    body: JSON.stringify({ type: 'about:blank', title: code, status, code }),
  }
}

test('sign in sends the phone without spaces and goes back to where the user was', async ({ page }) => {
  let sent: unknown
  let user: unknown
  await page.route('**/v1/auth/sign-in', async (route) => {
    sent = route.request().postDataJSON()
    const response = await route.fetch()
    user = await response.json()
    await route.fulfill({ response })
  })
  // The mock has no session: after sign in, /v1/me answers with the signed-in user.
  await page.route('**/v1/me', (route) => route.fulfill(user ? { json: user } : problem(401, 'unauthorized')))
  await page.route('**/v1/conversations', (route) => route.fulfill({ json: [] }))
  await page.goto('/sign-in?next=/messages')

  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await signIn(page)

  await expect(page).toHaveURL('/messages')
  expect(sent).toEqual({ phone: '+31612345678', password: 'secret-123' })
})

test('a wrong phone or password shows the error above the button and stays on the page', async ({ page }) => {
  await page.route('**/v1/auth/sign-in', (route) => route.fulfill(problem(401, 'wrong_credentials')))
  await page.goto('/sign-in')
  await signIn(page)

  await expect(page.getByRole('alert').filter({ hasText: 'Wrong phone or password.' })).toBeVisible()
  await expect(page).toHaveURL('/sign-in')
})

test('a blocked account shows its error', async ({ page }) => {
  await page.route('**/v1/auth/sign-in', (route) => route.fulfill(problem(403, 'blocked')))
  await page.goto('/sign-in')
  await signIn(page)

  await expect(page.getByRole('alert').filter({ hasText: 'This account is blocked.' })).toBeVisible()
})

test('Sign up keeps where the user came from', async ({ page }) => {
  await page.goto('/sign-in?next=/messages')

  await expect(page.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/sign-up?next=%2Fmessages')
})
