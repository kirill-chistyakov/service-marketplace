import { expect, type Page, test } from '@playwright/test'

const card = (n: number) => ({
  id: `0b6a7d3e-8c2f-4e9a-b1d4-${String(n).padStart(12, '0')}`,
  specialist_name: `William ${n}`,
  recommendations: 47,
  member_since: '2023-05-01T10:00:00Z',
  services: [
    { name: 'Fix a tap', price_cents: 5000 },
    { name: 'Unblock a drain', price_cents: 7050 },
  ],
})

// The mock answers the Option example (Plumbing) for cities too.
test.beforeEach(async ({ page }) => {
  await page.route('**/v1/cities', (route) =>
    route.fulfill({
      json: [
        { slug: 'amsterdam', name: 'Amsterdam' },
        { slug: 'utrecht', name: 'Utrecht' },
      ],
    }),
  )
})

async function pick(page: Page, list: string, option: string) {
  await page.getByRole('combobox', { name: list }).click()
  await page.getByRole('option', { name: option }).click()
}

test('results show 20 cards, then Show more loads the rest', async ({ page }) => {
  await page.route('**/v1/listings?*', (route) => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset'))
    const items = Array.from({ length: offset ? 2 : 20 }, (_, i) => card(offset + i))
    return route.fulfill({ json: { items, total: 22 } })
  })
  await page.goto('/search?category=plumbing&city=amsterdam')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plumbing · Amsterdam · 22 specialists')
  const cards = page.getByRole('main').getByRole('listitem')
  await expect(cards).toHaveCount(20)
  await expect(cards.first()).toContainText('47 recommendations · Member since 2023')
  await expect(cards.first()).toContainText('Fix a tap: 50 EUR · Unblock a drain: 70.50 EUR')

  await page.getByRole('button', { name: 'Show more' }).click()
  await expect(cards).toHaveCount(22)
  await expect(page.getByRole('button', { name: 'Show more' })).toBeHidden()

  await cards.first().getByRole('link').click()
  await expect(page).toHaveURL(`/listings/${card(0).id}`)
})

test('a new search shows the new city, and an empty one says so', async ({ page }) => {
  await page.route('**/v1/listings?*', (route) => route.fulfill({ json: { items: [], total: 0 } }))
  await page.goto('/search?category=plumbing&city=amsterdam')

  await pick(page, 'City', 'Utrecht')
  await page.getByRole('button', { name: 'Search' }).click()

  await expect(page).toHaveURL('/search?category=plumbing&city=utrecht')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Plumbing · Utrecht · 0 specialists')
  await expect(page.getByText('No specialists in this city yet.')).toBeVisible()
})
