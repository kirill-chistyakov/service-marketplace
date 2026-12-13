# Wireframes

Low fidelity: what is on each screen and where. Drawn in Excalidraw.

Each screen has the same parts: Access, Rules, Actions, Who sees what, States. A part with nothing in it is left out. States go in this order: Empty, errors by code, Success.

## Header

The same on every screen. What it shows depends on who is looking:

- **A guest:** Create a listing, Sign in (FR-1).
- **A signed-in user:** Messages, My listing, Favorites, Sign out. Without a listing, My listing opens Create a listing.
- **The moderator:** Reports, Sign out.

## States on every screen

- **Loading:** instead of the content, gray blocks.
- **Not signed in (401):** an action that needs an account opens Sign up. After it, the user comes back to where they were.
- **Server error (500):** in the corner, "Something went wrong. Try again."

## 1. Home (FR-1, FR-4, FR-5)

![Home](home.excalidraw.svg)

**Access:** everyone (FR-4).

**Rules:**
- Categories and cities: by name.

**Actions:**
- Category tile: picks the category (FR-5).
- Search: opens Search results. Works only when both category and city are picked.

## 2. Search results (FR-5, FR-6)

![Search results](search-results.excalidraw.svg)

**Access:** everyone.

**Rules:**
- Each card: the name, recommendations, member since and prices (FR-6).
- The most recommended come first.
- 20 results at a time.

**Actions:**
- Card: opens the listing.
- Search: shows the results for the new category and city.
- Show more: at the bottom, loads the next 20.

**States:**
- Empty: instead of the list, "No specialists in this city yet."

## 3. Listing (FR-7 to FR-16)

![Listing](listing.excalidraw.svg)

**Access:** everyone.

**Rules:**
- Shows the services with prices, the city, the reviews, the recommendations, member since and the contacts (FR-7).
- Reviews: the newest first.

**Actions:**
- Write a message: opens the conversation (FR-8).
- Recommend: adds one recommendation, the button changes to "Recommended" (FR-11). A second press does nothing (FR-13).
- Save: adds to favorites, the button changes to "Saved" (FR-14).
- Write a review: opens the review dialog.
- Report this listing: opens the report dialog.

**Who sees what:**
- Guest: all buttons open Sign up.
- Owner: no Write a message, Recommend, Save, Write a review, Report this listing.

**States:**
- Empty: under Reviews, "No reviews yet."
- Forbidden (403): under Write a review or Recommend, "Write to Billy first." (FR-10, FR-12)
- Not found (404): instead of the page, "This listing was removed." and a link to Home (FR-18).

### Write a review and Report this listing

![Write a review](review-form.excalidraw.svg)

![Report this listing](report-form.excalidraw.svg)

**Access:** signed-in users.

**Actions:**
- Send: sends the text.
- Cancel: closes the dialog.

**States:**
- Wrong field (422): under the field, "Write a few words."
- Success: the dialog closes. A review shows on the listing (FR-9). A report: in the corner, "The report is sent." (FR-16)

## 4. Sign up (FR-2)

![Sign up](sign-up.excalidraw.svg)

**Access:** guests.

**Rules:**
- The phone is also the login.
- The messenger username is optional.
- The password has at least 8 characters.

**Actions:**
- Sign up: creates the account.
- Sign in: opens Sign in.

**States:**
- Phone taken (409): under Phone, "An account with this phone already exists." and a link to Sign in.
- Wrong field (422): under that field, for example "Use the format +31 6 1234 5678".
- Success: back to where the user was, for example Create a listing or the conversation.

## 5. Sign in (FR-1)

![Sign in](sign-in.excalidraw.svg)

**Access:** guests.

**Actions:**
- Sign in: signs the user in.
- Sign up: opens Sign up.

**States:**
- Wrong phone or password (401): above the button, "Wrong phone or password."
- Success: back to where the user was.

## 6. Create a listing (FR-3)

![Create a listing](create-listing.excalidraw.svg)

**Access:** signed-in users without a listing.

**Rules:**
- A user has only one listing.
- A listing needs at least one service.

**Actions:**
- Add a service: adds a row.
- ×: removes the row.
- Publish: creates the listing.

**States:**
- Listing exists (409): opens the user's listing.
- Wrong field (422): under that field, for example "Add at least one service."
- Success: opens the new listing.

## 7. Messages (FR-8)

![Messages](messages.excalidraw.svg)

**Access:** signed-in users.

**Rules:**
- Conversations: the newest message first.
- In a conversation: the newest message at the bottom.
- New messages show up without a page reload.

**Actions:**
- Conversation on the left: opens it on the right.
- Open listing: opens the other person's listing, if they have one.
- Send: sends the message (FR-8).

**States:**
- Empty: instead of the lists, "No messages yet." and a link to Home.
- Connection lost: above the message field, "Reconnecting..."

## 8. Favorites (FR-15)

![Favorites](favorites.excalidraw.svg)

**Access:** signed-in users.

**Rules:**
- The last saved come first.

**Actions:**
- Card: opens the listing.
- Write a message: opens the conversation.

**States:**
- Empty: instead of the list, "No saved specialists yet."

## 9. Reports, for the moderator (FR-16)

![Reports](reports.excalidraw.svg)

**Access:** the moderator.

**Rules:**
- The listing with the newest report comes first.
- Removed listings are not shown.

**Actions:**
- Open: opens the listing with its reports.

**States:**
- Empty: instead of the table, "No reports."
- Forbidden (403): instead of the page, "Only the moderator can see this page."

## 10. Listing with reports, for the moderator (FR-17, FR-18)

![Listing with reports](listing-reports.excalidraw.svg)

**Access:** the moderator.

**Rules:**
- Shows all reports on the listing, the oldest first (FR-17).

**Actions:**
- Reports: back to Reports.
- Remove listing: asks "Remove Brad's listing? People will stop seeing it." with Cancel and Remove.

**States:**
- Forbidden (403): instead of the page, "Only the moderator can see this page."
- Success: back to Reports. In the corner, "The listing is removed." (FR-18)
