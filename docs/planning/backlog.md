# Backlog

E-1 is the walking skeleton: the thinnest path from a page to the database. Each next epic is one module of the [API](../architecture/c4/3-component.md).

Each user story is a vertical slice: table, API, and page. After it, a person can do something new. Its acceptance criteria are the requirements in brackets.

Inside a story, the frontend starts on a mock server made from the API file, and the backend builds the same endpoints at the same time.

Tasks are numbered T-1, T-2, and so on, across the whole backlog. Each task is one pull request with its own tests. Its label is the part of the code: `backend`, `frontend`, or `infra`.

## Milestones

- **M1. Main path (Must):** E-1 to E-5. Billy creates a listing, Victoria finds him and writes to him.
- **M2. All features (Should):** E-6 and E-7.
- **M3. Deployed:** the site works on the server in k3s. Its tasks come at the DevOps stage.

Critical path, the longest chain where each epic needs the one before: E-1 -> E-2 -> E-3 -> E-5 -> E-6. E-4 goes at the same time as E-5, and E-7 at the same time as E-6.

## Definition of Ready

A story can start when:

- Its requirements are written.
- Its screens are in the wireframes.
- Its endpoints are in the API.

## Definition of Done

A story is done when:

- Its acceptance criteria work in the web app.
- Its pages meet NFR-12 to NFR-17: accessibility and browsers.
- The linters, the type checks, and the tests pass in CI.
- The pull request is reviewed.
- The code is in main.

## E-1. Walking skeleton

- **US-1.** As a person, I want to open the site and see the categories, so that I know what work I can find here.
  - **T-1.** `backend` FastAPI project with ruff, mypy, pytest, `GET /livez`, and `GET /readyz`.
  - **T-2.** `backend` Alembic, the `categories` table with seed data, and `GET /v1/categories`. The models are generated from the API file.
  - **T-3.** `frontend` Vite project with React, TypeScript, Tailwind, shadcn/ui, ESLint, and Playwright. The API types are generated from the API file, the Prism mock runs from it.
  - **T-4.** `frontend` Page layout with the header, gray blocks while loading, and "Something went wrong. Try again." on a server error.
  - **T-5.** `frontend` Home page with the category tiles from `GET /v1/categories`.
  - **T-6.** `infra` Dockerfiles for the API and for the web app on nginx.
  - **T-7.** `infra` Helm chart with the web app, the API, and PostgreSQL; Traefik sends `/` to the web app and `/v1` to the API. One command starts it in k3d.
  - **T-8.** `infra` GitHub Actions on every pull request: the linters, the type checks, the tests, and Schemathesis.

## E-2. Accounts

- **US-2.** As a client or a specialist, I want to sign up with my name and phone, so that I can write messages and create a listing (FR-1, FR-2, NFR-1).
  - **T-9.** `backend` `users` table and `POST /v1/auth/sign-up`: Argon2id password hash, 409 phone taken, 422 wrong field.
  - **T-10.** `backend` `sessions` table and the `session` cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, ends after 30 days; `GET /v1/me` (NFR-10).
  - **T-11.** `frontend` Sign up page with the 409 and 422 texts. After it, back to where the user was.
  - **T-12.** `frontend` On 401, an action that needs an account opens Sign up.
- **US-3.** As a user, I want to sign in and sign out, so that only I use my account (FR-1, NFR-10).
  - **T-13.** `backend` `POST /v1/auth/sign-in` with 401 wrong phone or password, and `POST /v1/auth/sign-out` that ends the session.
  - **T-14.** `frontend` Sign in page with the 401 text. After it, back to where the user was.
  - **T-15.** `frontend` The header for a guest, a signed-in user, and the moderator, from `GET /v1/me`; Sign out.

## E-3. Listings

- **US-4.** As a specialist, I want to create a listing with my category, city, and services with prices, so that clients find me and see my prices before they write (FR-3).
  - **T-16.** `backend` `cities` table with seed data and `GET /v1/cities`.
  - **T-17.** `backend` `listings` and `services` tables and `POST /v1/listings`: 409 listing exists, 422 wrong field.
  - **T-18.** `frontend` Create a listing page: category, city, service rows with Add a service and ×, Publish; the 409 and 422 states.
  - **T-19.** `frontend` My listing in the header opens the user's listing, or Create a listing if there is none.
- **US-5.** As a client, I want to open a listing and see the services, prices, city, and contacts, so that I can decide to write (FR-7: reviews and recommendations come in E-6).
  - **T-20.** `backend` `GET /v1/listings/{listingId}` with the services, the city, the specialist's contacts, and member since; 404 for a removed listing.
  - **T-21.** `frontend` Listing page; the owner sees no buttons; 404 "This listing was removed." with a link to Home.

## E-4. Search

- **US-6.** As a client, I want to pick a category and a city and see the listings without signing in, so that I find a specialist in minutes (FR-4 to FR-6).
  - **T-22.** `backend` `GET /v1/listings` by category and city: the most recommended first, 20 at a time, without removed listings.
  - **T-23.** `frontend` Home: city picker and Search, which works only when both category and city are picked.
  - **T-24.** `frontend` Search results page: cards, a new search, Show more, and "No specialists in this city yet."

## E-5. Messages

- **US-7.** As a client, I want to write to a specialist from their listing, so that we agree on the job and the price (FR-8).
  - **T-25.** `backend` `messages` table and the WebSocket `/v1/ws`: save, then `message.sent`, then `message.new` to the recipient if online; errors `session_expired`, `invalid_message`, `not_saved`.
  - **T-26.** `backend` `GET /v1/conversations/{userId}/messages`: the newest first, by `before` and `limit`.
  - **T-27.** `frontend` WebSocket client: connects after sign in, reconnects in a loop with "Reconnecting...", sends each message with a `client_id`, and shows "Not sent" with Retry.
  - **T-28.** `frontend` Write a message on the listing opens the conversation: history with the newest at the bottom, message field, Send.
- **US-8.** As a specialist, I want to see my conversations and new messages, so that I answer clients even if I was offline when they wrote (FR-8).
  - **T-29.** `backend` `GET /v1/conversations`: each with its last message, the newest first.
  - **T-30.** `frontend` Messages page: conversations on the left, the open one on the right, Open listing, and "No messages yet."
  - **T-31.** `frontend` New messages from `message.new` show up in the list and in the open conversation without a page reload.

## E-6. Reviews

- **US-9.** As a client, I want to write a review after I wrote to the specialist, so that other clients know how the work went (FR-9, FR-10).
  - **T-32.** `backend` `reviews` table and `POST /v1/listings/{listingId}/reviews`: 403 `no_messages`, 422 wrong field; reviews in the listing, the newest first.
  - **T-33.** `frontend` Write a review dialog with the 403 and 422 texts; reviews on the listing and "No reviews yet."
- **US-10.** As a client, I want to recommend a specialist once, so that good specialists get more clients (FR-11 to FR-13).
  - **T-34.** `backend` `recommendations` table and `PUT /v1/listings/{listingId}/recommendation`: adds one to `recommendation_count` in the same transaction, 403 `no_messages`, a second time does not count; `recommended_by_me` in the listing.
  - **T-35.** `frontend` Recommend button: changes to "Recommended", the 403 text.
- **US-11.** As a client, I want to save a specialist to my favorites, so that next time I write to them without a search (FR-14, FR-15).
  - **T-36.** `backend` `favorites` table, `PUT /v1/me/favorites/{listingId}`, and `GET /v1/me/favorites`: the last saved first; `saved` in the listing.
  - **T-37.** `frontend` Save button: changes to "Saved".
  - **T-38.** `frontend` Favorites page: cards, Write a message, and "No saved specialists yet."

## E-7. Reports

- **US-12.** As a user, I want to report fraud on a listing, so that the moderator checks it (FR-16).
  - **T-39.** `backend` `reports` table and `POST /v1/listings/{listingId}/reports`: 422 wrong field.
  - **T-40.** `frontend` Report this listing dialog with the 422 text and "The report is sent."
- **US-13.** As the moderator, I want to see the reports on a listing and remove it, so that people stop seeing fraud (FR-17, FR-18).
  - **T-41.** `backend` A command that makes a user the moderator.
  - **T-42.** `backend` `GET /v1/reports`, the newest report first, and `GET /v1/listings/{listingId}/reports`, the oldest first; 403 for others.
  - **T-43.** `backend` `POST /v1/listings/{listingId}/remove`: the listing leaves search and opens as 404.
  - **T-44.** `frontend` Reports page: the table, Open, "No reports.", and the 403 text.
  - **T-45.** `frontend` Listing with reports page: the reports, Remove listing with the confirm dialog, then back to Reports with "The listing is removed."
