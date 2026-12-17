import { expect, type Page, test, type WebSocketRoute } from '@playwright/test'

const me = {
  id: '6f1c0a52-3b7e-4c1d-9a35-1f8e2b7c4d10',
  first_name: 'Victoria',
  last_name: 'Smith',
  role: 'user',
  member_since: '2026-12-01T10:00:00Z',
}
const billyId = '3cd520e5-9e79-4afa-8fcd-7352321685c9'
const tomId = '9a4e2c71-5d3b-4f8a-b6e1-2c7d9f0a3b58'
const billyListing = '0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30'

const message = (id: number, text: string, sender_id: string, recipient_id: string, sent_at: string) => ({
  id,
  client_id: crypto.randomUUID(),
  sender_id,
  recipient_id,
  text,
  sent_at,
})
const conversations = [
  {
    user_id: billyId,
    user_name: 'Billy Callahan',
    listing_id: billyListing,
    last_message: message(2, 'Yes, today at 6 PM.', billyId, me.id, '2026-12-02T08:14:00Z'),
  },
  {
    user_id: tomId,
    user_name: 'Tom Baker',
    last_message: message(1, 'I can come on Friday.', tomId, me.id, '2026-11-20T08:14:00Z'),
  },
]

async function openMessages(page: Page, list: unknown[] | (() => unknown[]), path = '/messages') {
  const sockets: WebSocketRoute[] = []
  await page.routeWebSocket('**/v1/ws', (socket) => void sockets.push(socket))
  await page.route('**/v1/me', (route) => route.fulfill({ json: me }))
  await page.route('**/v1/conversations', (route) =>
    route.fulfill({ json: typeof list === 'function' ? list() : list }),
  )
  await page.route('**/v1/conversations/*/messages', (route) => {
    const other = new URL(route.request().url()).pathname.split('/')[3]
    route.fulfill({ json: conversations.filter((c) => c.user_id === other).map((c) => c.last_message) })
  })
  await page.goto(path)
  await expect.poll(() => sockets.length).toBe(1)
  return (event: object) => sockets[0].send(JSON.stringify(event))
}

const list = (page: Page) => page.getByRole('list', { name: 'Conversations' }).getByRole('link')

test('Messages lists conversations with the newest first, and a click opens one', async ({ page }) => {
  await openMessages(page, conversations)

  await expect(list(page)).toHaveCount(2)
  await expect(list(page).nth(0)).toContainText('Billy Callahan')
  await expect(list(page).nth(0)).toContainText('Dec 2')
  await expect(list(page).nth(0)).toContainText('Yes, today at 6 PM.')
  await expect(list(page).nth(1)).toContainText('Tom Baker')

  await list(page).nth(0).click()

  await expect(page).toHaveURL(`/messages/${billyId}`)
  await expect(page.getByRole('heading', { name: 'Billy Callahan' })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Messages' })).toHaveText('Yes, today at 6 PM.')
  await expect(page.getByRole('link', { name: 'Open listing' })).toHaveAttribute('href', `/listings/${billyListing}`)
})

test('a user without a listing has no Open listing', async ({ page }) => {
  await openMessages(page, conversations, `/messages/${tomId}`)

  await expect(page.getByRole('heading', { name: 'Tom Baker' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open listing' })).toBeHidden()
})

test('without conversations, Messages says No messages yet', async ({ page }) => {
  await openMessages(page, [])

  await expect(page.getByText('No messages yet.')).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Home' }).click()
  await expect(page).toHaveURL('/')
})

test('a guest is sent to Sign up', async ({ page }) => {
  await page.route('**/v1/me', (route) =>
    route.fulfill({ status: 401, contentType: 'application/problem+json', body: '{}' }),
  )
  await page.goto('/messages')

  await expect(page).toHaveURL(`/sign-up?next=${encodeURIComponent('/messages')}`)
})

test('a new message moves its conversation to the top and shows up in it without a reload', async ({ page }) => {
  const receive = await openMessages(page, conversations, `/messages/${tomId}`)
  await expect(page.getByRole('list', { name: 'Messages' })).toHaveText('I can come on Friday.')

  receive({ event: 'message.new', ...message(3, 'Or Thursday.', tomId, me.id, new Date().toISOString()) })

  await expect(list(page).nth(0)).toContainText('Tom Baker')
  await expect(list(page).nth(0)).toContainText('Or Thursday.')
  await expect(page.getByRole('list', { name: 'Messages' }).getByRole('listitem')).toHaveText([
    'I can come on Friday.',
    'Or Thursday.',
  ])
})

test('a message from a new user adds the conversation to the list', async ({ page }) => {
  const kateId = '5e8b1f2a-7c4d-4a9e-8b3f-6d1c0e9a2b47'
  const kate = message(3, 'The price is 80 EUR.', kateId, me.id, new Date().toISOString())
  let current = conversations
  const receive = await openMessages(page, () => current)
  await expect(list(page)).toHaveCount(2)

  current = [{ user_id: kateId, user_name: 'Kate Moss', last_message: kate }, ...conversations]
  receive({ event: 'message.new', ...kate })

  await expect(list(page)).toHaveCount(3)
  await expect(list(page).nth(0)).toContainText('Kate Moss')
})
