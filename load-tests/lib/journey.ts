import { check, sleep } from 'k6'
import http from 'k6/http'

const BASE = __ENV.BASE_URL || 'http://localhost:8080'
// Signed-in clients for the journey. Each sign-in costs about 50 ms of Argon2 on the API.
const CLIENTS = 100
// About 3 in 10 visitors are signed in and read their messages.
const SIGNED_IN = 0.3

type Option = { slug: string; name: string }
export type Data = { categories: string[]; cities: string[]; tokens: string[] }

// p95 within 300 ms is NFR-3. Fewer than 1% errors.
// A line for each request shows which one is slow.
const ENDPOINTS = ['listCategories', 'listCities', 'searchListings', 'getListing', 'listConversations', 'listMessages']

export const thresholds = {
  http_req_duration: ['p(95)<300'],
  http_req_failed: ['rate<0.01'],
  checks: ['rate>0.99'],
  ...Object.fromEntries(ENDPOINTS.map((name) => [`http_req_duration{name:${name}}`, ['p(95)<300']])),
}

const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)]
const ok = (res: http.Response, name: string) => check(res, { [`${name} 200`]: (r) => r.status === 200 })
// A failed request has no body to read.
const items = <T>(res: http.Response, path?: string): T[] => (res.status === 200 ? (res.json(path) as T[]) : [])

export function setup(): Data {
  const slugs = (path: string) => (http.get(`${BASE}${path}`).json() as Option[]).map((o) => o.slug)
  const tokens: string[] = []
  for (let i = 1; i <= CLIENTS; i++) {
    const phone = `+317${String(i).padStart(8, '0')}`
    const res = http.post(`${BASE}/v1/auth/sign-in`, JSON.stringify({ phone, password: 'secret-123' }), {
      headers: { 'Content-Type': 'application/json' },
    })
    const token = res.cookies.session?.[0]?.value
    if (!token) throw new Error(`Sign in failed for ${phone}: ${res.status}. Run seed.sql first.`)
    tokens.push(token)
  }
  return { categories: slugs('/v1/categories'), cities: slugs('/v1/cities'), tokens }
}

// One visitor: the home page, a search, one listing. A signed-in client also reads a conversation.
export function journey(data: Data) {
  // The session cookie is Secure, and k6 does not send it over http, so it goes as a header.
  const member = Math.random() < SIGNED_IN
  const params = (name: string) => ({
    tags: { name },
    headers: member ? { Cookie: `session=${pick(data.tokens)}` } : {},
  })

  ok(http.get(`${BASE}/v1/categories`, params('listCategories')), 'categories')
  ok(http.get(`${BASE}/v1/cities`, params('listCities')), 'cities')
  sleep(0.5 + Math.random())

  const search = http.get(
    `${BASE}/v1/listings?category=${pick(data.categories)}&city=${pick(data.cities)}`,
    params('searchListings'),
  )
  ok(search, 'search')
  const cards = items<{ id: string }>(search, 'items')
  sleep(0.5 + Math.random())

  if (cards.length) ok(http.get(`${BASE}/v1/listings/${pick(cards).id}`, params('getListing')), 'listing')
  if (!member) return
  sleep(0.5 + Math.random())

  const conversations = http.get(`${BASE}/v1/conversations`, params('listConversations'))
  ok(conversations, 'conversations')
  const people = items<{ user_id: string }>(conversations)
  if (people.length) {
    ok(http.get(`${BASE}/v1/conversations/${pick(people).user_id}/messages`, params('listMessages')), 'messages')
  }
}
