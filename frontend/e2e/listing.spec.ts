import { expect, test } from '@playwright/test'

const listingId = '0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30'
const listing = {
  id: listingId,
  specialist: {
    id: '6f1c0a52-3b7e-4c1d-9a35-1f8e2b7c4d10',
    first_name: 'William',
    last_name: 'Brown',
    member_since: '2023-05-01T10:00:00Z',
    phone: '+31612345678',
  },
  category: { slug: 'plumbing', name: 'Plumbing' },
  city: { slug: 'amsterdam', name: 'Amsterdam' },
  services: [
    { name: 'Drain cleaning', price_cents: 11000 },
    { name: 'Leak repair', price_cents: 15050 },
  ],
  recommendations: 1,
  reviews: [],
}

test('a guest sees the services, prices, city, and contacts', async ({ page }) => {
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.goto(`/listings/${listingId}`)

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('William')
  await expect(page.getByText('Plumbing · Amsterdam')).toBeVisible()
  await expect(page.getByText('1 recommendation · Member since 2023')).toBeVisible()
  const services = page.getByRole('region', { name: 'Services' }).getByRole('listitem')
  await expect(services).toHaveText(['Drain cleaning110 EUR', 'Leak repair150.50 EUR'])
  await expect(page.getByText('No reviews yet.')).toBeVisible()
  await expect(page.getByRole('link', { name: '+31612345678' })).toHaveAttribute('href', 'tel:+31612345678')
})

test('a listing that is not available links to Home', async ({ page }) => {
  await page.route(`**/v1/listings/${listingId}`, (route) =>
    route.fulfill({
      status: 404,
      contentType: 'application/problem+json',
      body: JSON.stringify({ type: 'about:blank', title: 'Not found', status: 404, code: 'not_found' }),
    }),
  )
  await page.goto(`/listings/${listingId}`)

  await expect(page.getByRole('heading', { name: 'This listing is not available.' })).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Home' }).click()
  await expect(page).toHaveURL('/')
})

test('a guest is sent to Sign up by Write a message, and the owner does not see it', async ({ page }) => {
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.route('**/v1/me', (route) =>
    route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{}' }),
  )
  await page.goto(`/listings/${listingId}`)
  await expect(page.getByRole('link', { name: 'Write a message' })).toHaveAttribute(
    'href',
    `/sign-up?next=${encodeURIComponent(`/messages/${listing.specialist.id}`)}`,
  )

  await page.unroute('**/v1/me')
  await page.route('**/v1/me', (route) =>
    route.fulfill({ json: { ...listing.specialist, role: 'user', listing_id: listingId } }),
  )
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('William')
  await expect(page.getByRole('link', { name: 'Write a message' })).toBeHidden()
})
