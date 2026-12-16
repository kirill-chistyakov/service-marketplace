import { expect, type Page, test } from '@playwright/test'

const user = {
  id: '6f1c0a52-3b7e-4c1d-9a35-1f8e2b7c4d10',
  first_name: 'William',
  last_name: 'Brown',
  role: 'user',
  member_since: '2026-12-01T10:00:00Z',
}
const listingId = '0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30'

function answerMe(page: Page, me: object | null) {
  return page.route('**/v1/me', (route) =>
    route.fulfill(me ? { json: me } : { status: 401, contentType: 'application/problem+json', body: '{}' }),
  )
}

// The mock answers the Option example (Plumbing) for cities too.
test.beforeEach(async ({ page }) => {
  await page.route('**/v1/cities', (route) => route.fulfill({ json: [{ slug: 'amsterdam', name: 'Amsterdam' }] }))
})

async function pick(page: Page, list: string, option: string) {
  await page.getByRole('combobox', { name: list }).click()
  await page.getByRole('option', { name: option }).click()
}

function problem(status: number, code: string, detail?: string) {
  return {
    status,
    contentType: 'application/problem+json',
    body: JSON.stringify({ type: 'about:blank', title: code, status, code, detail }),
  }
}

test('a guest is sent to Sign up and comes back here after it', async ({ page }) => {
  await answerMe(page, null)
  await page.goto('/listings/new')

  await expect(page).toHaveURL('/sign-up?next=%2Flistings%2Fnew')
})

test('a user with a listing is sent to it', async ({ page }) => {
  await answerMe(page, { ...user, listing_id: listingId })
  await page.goto('/listings/new')

  await expect(page).toHaveURL(`/listings/${listingId}`)
})

test('Publish sends the prices in cents and opens the new listing', async ({ page }) => {
  await answerMe(page, user)
  let sent: unknown
  await page.route('**/v1/listings', async (route) => {
    sent = route.request().postDataJSON()
    await route.fulfill({ status: 201, json: { id: listingId } })
  })
  await page.goto('/listings/new')

  await pick(page, 'Category', 'Plumbing')
  await pick(page, 'City', 'Amsterdam')
  await page.getByLabel('Service 1', { exact: true }).fill('Drain cleaning')
  await page.getByLabel('Price 1, EUR').fill('110')
  await page.getByRole('button', { name: 'Add a service' }).click()
  await page.getByLabel('Service 2', { exact: true }).fill(' Leak repair ')
  await page.getByLabel('Price 2, EUR').fill('150,50')
  await page.getByRole('button', { name: 'Publish' }).click()

  await expect(page).toHaveURL(`/listings/${listingId}`)
  expect(sent).toEqual({
    category: 'plumbing',
    city: 'amsterdam',
    services: [
      { name: 'Drain cleaning', price_cents: 11000 },
      { name: 'Leak repair', price_cents: 15050 },
    ],
  })
})

test('the first empty field shows its error and nothing is sent', async ({ page }) => {
  await answerMe(page, user)
  let sent = false
  await page.route('**/v1/listings', (route) => {
    sent = true
    return route.continue()
  })
  await page.goto('/listings/new')

  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page.getByRole('combobox', { name: 'Category' })).toHaveAccessibleDescription('Pick a category.')

  await pick(page, 'Category', 'Plumbing')
  await expect(page.getByText('Pick a category.')).toBeHidden()
  await pick(page, 'City', 'Amsterdam')
  await page.getByLabel('Service 1', { exact: true }).fill('Drain cleaning')
  await page.getByLabel('Price 1, EUR').fill('a lot')
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page.getByRole('alert')).toHaveText('Use a price like 110 or 110.50, up to 100 000 EUR.')

  await page.getByRole('button', { name: 'Remove service 1' }).click()
  await page.getByRole('button', { name: 'Publish' }).click()
  await expect(page.getByRole('alert')).toHaveText('Add at least one service.')
  expect(sent).toBe(false)
})

test('a wrong field from the API shows its error under that field', async ({ page }) => {
  await answerMe(page, user)
  await page.route('**/v1/listings', (route) => route.fulfill(problem(422, 'invalid_request', 'city')))
  await page.goto('/listings/new')

  await pick(page, 'Category', 'Plumbing')
  await pick(page, 'City', 'Amsterdam')
  await page.getByLabel('Service 1', { exact: true }).fill('Drain cleaning')
  await page.getByLabel('Price 1, EUR').fill('110')
  await page.getByRole('button', { name: 'Publish' }).click()

  await expect(page.getByRole('combobox', { name: 'City' })).toHaveAccessibleDescription('Pick a city.')
})

test('when the listing exists, Publish opens it', async ({ page }) => {
  let calls = 0
  await page.route('**/v1/me', (route) => route.fulfill({ json: calls++ ? { ...user, listing_id: listingId } : user }))
  await page.route('**/v1/listings', (route) => route.fulfill(problem(409, 'listing_exists')))
  await page.goto('/listings/new')

  await pick(page, 'Category', 'Plumbing')
  await pick(page, 'City', 'Amsterdam')
  await page.getByLabel('Service 1', { exact: true }).fill('Drain cleaning')
  await page.getByLabel('Price 1, EUR').fill('110')
  await page.getByRole('button', { name: 'Publish' }).click()

  await expect(page).toHaveURL(`/listings/${listingId}`)
})

test('after Publish, My listing in the header opens the new listing', async ({ page }) => {
  await answerMe(page, user)
  await page.route('**/v1/listings', (route) => route.fulfill({ status: 201, json: { id: listingId } }))
  await page.goto('/listings/new')
  const myListing = page.getByRole('banner').getByRole('link', { name: 'My listing' })
  await expect(myListing).toHaveAttribute('href', '/listings/new')

  await pick(page, 'Category', 'Plumbing')
  await pick(page, 'City', 'Amsterdam')
  await page.getByLabel('Service 1', { exact: true }).fill('Drain cleaning')
  await page.getByLabel('Price 1, EUR').fill('110')
  await page.getByRole('button', { name: 'Publish' }).click()

  await expect(myListing).toHaveAttribute('href', `/listings/${listingId}`)
})
