import { expect, type Page, test } from '@playwright/test'

async function fillForm(page: Page, phone = '+31 6 1234 5678') {
  await page.getByLabel('First name').fill('Victoria')
  await page.getByLabel('Last name').fill('Smith')
  await page.getByLabel('Phone').fill(phone)
  await page.getByLabel('Password').fill('secret-123')
}

function problem(status: number, code: string, detail?: string) {
  return {
    status,
    contentType: 'application/problem+json',
    body: JSON.stringify({ type: 'about:blank', title: code, status, code, detail }),
  }
}

test('sign up sends the phone without spaces and goes back to where the user was', async ({ page }) => {
  let sent: unknown
  let user: unknown
  await page.route('**/v1/auth/sign-up', async (route) => {
    sent = route.request().postDataJSON()
    const response = await route.fetch()
    user = await response.json()
    await route.fulfill({ response })
  })
  // The mock has no session: after sign up, /v1/me answers with the new user.
  await page.route('**/v1/me', (route) => route.fulfill(user ? { json: user } : problem(401, 'unauthorized')))
  await page.route('**/v1/conversations', (route) => route.fulfill({ json: [] }))
  await page.goto('/sign-up?next=/messages')

  await expect(page.getByRole('heading', { name: 'Sign up' })).toBeVisible()
  await fillForm(page)
  await page.getByRole('button', { name: 'Sign up' }).click()

  await expect(page).toHaveURL('/messages')
  expect(sent).toEqual({ first_name: 'Victoria', last_name: 'Smith', phone: '+31612345678', password: 'secret-123' })
})

test('without next, sign up goes to Home', async ({ page }) => {
  await page.goto('/sign-up?next=//evil.example')
  await fillForm(page)
  await page.getByRole('button', { name: 'Sign up' }).click()

  await expect(page).toHaveURL('/')
})

test('a taken phone shows the error under Phone with a link to Sign in', async ({ page }) => {
  await page.route('**/v1/auth/sign-up', (route) => route.fulfill(problem(409, 'phone_taken')))
  await page.goto('/sign-up?next=/messages')
  await fillForm(page)
  await page.getByRole('button', { name: 'Sign up' }).click()

  const phone = page.getByLabel('Phone')
  await expect(phone).toHaveAttribute('aria-invalid', 'true')
  await expect(phone).toHaveAccessibleDescription('An account with this phone already exists. Sign in')
  await expect(
    page.getByText('An account with this phone already exists.').getByRole('link', { name: 'Sign in' }),
  ).toHaveAttribute('href', '/sign-in?next=%2Fmessages')
})

test('a wrong field shows its error under that field', async ({ page }) => {
  await page.route('**/v1/auth/sign-up', (route) => route.fulfill(problem(422, 'invalid_request', 'phone')))
  await page.goto('/sign-up')
  await fillForm(page, '12345')
  await page.getByRole('button', { name: 'Sign up' }).click()

  await expect(page.getByLabel('Phone')).toHaveAccessibleDescription('Use the format +31 6 1234 5678')
  await expect(page.getByLabel('First name')).toHaveAttribute('aria-invalid', 'false')
})

test('a short password shows its error under Password', async ({ page }) => {
  await page.route('**/v1/auth/sign-up', (route) => route.fulfill(problem(422, 'invalid_request', 'password')))
  await page.goto('/sign-up')
  await fillForm(page)
  await page.getByRole('button', { name: 'Sign up' }).click()

  await expect(page.getByLabel('Password')).toHaveAccessibleDescription('Use at least 8 characters.')
})
