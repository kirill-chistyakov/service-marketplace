import { expect, type Page, test, type WebSocketRoute } from '@playwright/test'

const me = {
  id: '6f1c0a52-3b7e-4c1d-9a35-1f8e2b7c4d10',
  first_name: 'Victoria',
  last_name: 'Smith',
  role: 'user',
  member_since: '2026-12-01T10:00:00Z',
}
const billyId = '3cd520e5-9e79-4afa-8fcd-7352321685c9'
const listingId = '0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30'
const history = [
  { id: 2, text: 'Yes, today at 6 PM.', sender_id: billyId, recipient_id: me.id },
  { id: 1, text: 'Can you come today?', sender_id: me.id, recipient_id: billyId },
].map((message) => ({ ...message, client_id: crypto.randomUUID(), sent_at: '2026-12-16T08:14:00Z' }))

type Sent = { event: string; client_id: string; recipient_id: string; text: string }

// A fake /v1/ws. `answer` decides what the API says to each message.send.
async function openSocket(page: Page, answer: (sent: Sent, socket: WebSocketRoute) => void = sent) {
  const sockets: WebSocketRoute[] = []
  const received: Sent[] = []
  await page.routeWebSocket('**/v1/ws', (socket) => {
    sockets.push(socket)
    socket.onMessage((data) => {
      const message = JSON.parse(String(data)) as Sent
      received.push(message)
      answer(message, socket)
    })
  })
  return { sockets, received }
}

function sent(message: Sent, socket: WebSocketRoute) {
  socket.send(
    JSON.stringify({ event: 'message.sent', id: 3, client_id: message.client_id, sent_at: '2026-12-16T09:00:00Z' }),
  )
}

async function openConversation(page: Page) {
  await page.route('**/v1/me', (route) => route.fulfill({ json: me }))
  await page.route('**/v1/conversations', (route) => route.fulfill({ json: [] }))
  await page.route(`**/v1/conversations/${billyId}/messages`, (route) => route.fulfill({ json: history }))
  await page.goto(`/messages/${billyId}`)
}

async function write(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Message' }).fill(text)
  await page.getByRole('button', { name: 'Send' }).click()
}

const messages = (page: Page) => page.getByRole('list', { name: 'Messages' }).getByRole('listitem')

test('Write a message on a listing opens the conversation', async ({ page }) => {
  await openSocket(page)
  await page.route('**/v1/me', (route) => route.fulfill({ json: me }))
  await page.route(`**/v1/listings/${listingId}`, (route) =>
    route.fulfill({
      json: {
        id: listingId,
        specialist: {
          id: billyId,
          first_name: 'Billy',
          last_name: 'Callahan',
          member_since: '2023-05-01T10:00:00Z',
          phone: '+31612345678',
        },
        category: { slug: 'plumbing', name: 'Plumbing' },
        city: { slug: 'amsterdam', name: 'Amsterdam' },
        services: [],
        recommendations: 0,
        reviews: [],
      },
    }),
  )
  await page.route('**/v1/conversations', (route) => route.fulfill({ json: [] }))
  await page.route(`**/v1/conversations/${billyId}/messages`, (route) => route.fulfill({ json: [] }))
  await page.goto(`/listings/${listingId}`)

  await page.getByRole('link', { name: 'Write a message' }).click()

  await expect(page).toHaveURL(`/messages/${billyId}`)
  await expect(page.getByRole('heading', { name: 'Billy Callahan' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Open listing' })).toHaveAttribute('href', `/listings/${listingId}`)
})

test('the history shows the newest at the bottom, and Send sends with a client_id', async ({ page }) => {
  const socket = await openSocket(page)
  await openConversation(page)
  await expect(messages(page)).toHaveText(['Can you come today?', 'Yes, today at 6 PM.'])

  await write(page, 'Deal.')

  await expect(messages(page)).toHaveText(['Can you come today?', 'Yes, today at 6 PM.', 'Deal.'])
  expect(socket.received).toEqual([
    { event: 'message.send', client_id: expect.any(String), recipient_id: billyId, text: 'Deal.' },
  ])
  await expect(page.getByText('Not sent')).toBeHidden()
})

test('a message the API did not save shows Not sent, and Retry sends it again', async ({ page }) => {
  let saves = 0
  const socket = await openSocket(page, (message, route) => {
    if (saves++) return sent(message, route)
    route.send(JSON.stringify({ event: 'error', code: 'not_saved', status: 503, client_id: message.client_id }))
  })
  await openConversation(page)

  await write(page, 'Deal.')
  await expect(page.getByText('Not sent')).toBeVisible()
  await page.getByRole('button', { name: 'Retry' }).click()

  await expect(page.getByText('Not sent')).toBeHidden()
  expect(socket.received[1].client_id).toBe(socket.received[0].client_id)
})

test('a lost connection shows Reconnecting... and a message sent then shows Not sent', async ({ page }) => {
  const socket = await openSocket(page)
  await openConversation(page)
  await expect.poll(() => socket.sockets.length).toBe(1)

  await socket.sockets[0].close()
  await expect(page.getByText('Reconnecting...')).toBeVisible()
  await write(page, 'Deal.')
  await expect(page.getByText('Not sent')).toBeVisible()

  // It connects again by itself.
  await expect(page.getByText('Reconnecting...')).toBeHidden()
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText('Not sent')).toBeHidden()
})

test('an expired session signs the user out', async ({ page }) => {
  const socket = await openSocket(page)
  await openConversation(page)
  await expect.poll(() => socket.sockets.length).toBe(1)

  socket.sockets[0].send(JSON.stringify({ event: 'error', code: 'session_expired', status: 401 }))

  await expect(page.getByRole('banner').getByRole('link', { name: 'Sign in' })).toBeVisible()
})
