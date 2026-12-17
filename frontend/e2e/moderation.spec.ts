import { expect, type Page, test } from '@playwright/test'

const listingId = '0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30'
const moderator = {
  id: '9a4e2c71-5d3b-4f8a-b6e1-2c7d9f0a3b58',
  first_name: 'Mia',
  last_name: 'Smith',
  role: 'moderator',
  member_since: '2026-12-01T10:00:00Z',
}
const listing = {
  id: listingId,
  specialist: {
    id: '6f1c0a52-3b7e-4c1d-9a35-1f8e2b7c4d10',
    first_name: 'Brad',
    last_name: 'Brown',
    member_since: '2026-05-01T10:00:00Z',
    phone: '+31612345678',
  },
  category: { slug: 'plumbing', name: 'Plumber' },
  city: { slug: 'amsterdam', name: 'Amsterdam' },
  services: [{ name: 'Fix a tap', price_cents: 3000 }],
  recommendations: 0,
  reviews: [],
}
const reported = {
  id: listingId,
  specialist_name: 'Brad',
  category: listing.category,
  city: listing.city,
  reports: 2,
  last_report_at: '2026-12-09T10:00:00Z',
}
const reports = [
  {
    id: crypto.randomUUID(),
    author_id: crypto.randomUUID(),
    author_name: 'Nina',
    text: 'Asked to pay first.',
    created_at: '2026-12-08T10:00:00Z',
  },
  {
    id: crypto.randomUUID(),
    author_id: crypto.randomUUID(),
    author_name: 'Eva',
    text: 'Took the money.',
    created_at: '2026-12-09T10:00:00Z',
  },
]

async function signIn(page: Page, me: object = moderator) {
  await page.route('**/v1/me', (route) => route.fulfill({ json: me }))
}

test('the moderator opens a listing from Reports and sees its reports, the oldest first', async ({ page }) => {
  await signIn(page)
  await page.route('**/v1/reports', (route) => route.fulfill({ json: [reported] }))
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.route(`**/v1/listings/${listingId}/reports`, (route) => route.fulfill({ json: reports }))
  await page.goto('/')

  await page.getByRole('link', { name: 'Reports' }).click()
  await expect(page.getByRole('row').nth(1)).toContainText('Brad · Plumber · Amsterdam2Dec 9')
  await page.getByRole('link', { name: 'Open' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Brad')
  await expect(page.getByRole('heading', { name: 'Reports (2)' })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveText([
    'Nina · Dec 8"Asked to pay first."',
    'Eva · Dec 9"Took the money."',
  ])
})

test('Block asks first, then goes back to Reports and says The specialist is blocked', async ({ page }) => {
  let blocked = false
  await signIn(page)
  await page.route('**/v1/reports', (route) => route.fulfill({ json: blocked ? [] : [reported] }))
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.route(`**/v1/listings/${listingId}/reports`, (route) => route.fulfill({ json: reports }))
  await page.route(`**/v1/listings/${listingId}/block`, (route) => {
    blocked = true
    route.fulfill({ status: 204 })
  })
  await page.goto(`/reports/${listingId}`)

  await page.getByRole('button', { name: 'Block Brad' }).click()
  await expect(page.getByRole('dialog')).toContainText(
    'Brad will not be able to sign in, and people will stop seeing the listing.',
  )
  await page.getByRole('button', { name: 'Cancel' }).click()
  expect(blocked).toBe(false)

  await page.getByRole('button', { name: 'Block Brad' }).click()
  await page.getByRole('button', { name: 'Block', exact: true }).click()

  await expect(page).toHaveURL('/reports')
  await expect(page.getByText('The specialist is blocked.')).toBeVisible()
  await expect(page.getByText('No reports.')).toBeVisible()
})

test('others see Only the moderator can see this page', async ({ page }) => {
  await signIn(page, { ...moderator, role: 'user' })

  for (const path of ['/reports', `/reports/${listingId}`]) {
    await page.goto(path)
    await expect(page.getByText('Only the moderator can see this page.')).toBeVisible()
  }
})
