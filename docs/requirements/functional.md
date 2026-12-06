# Functional requirements

Grouped by [scenarios](../product/scenarios.md).

## Scenario 1. Mike creates a listing

- **FR-1.** While a person is not signed in, the system shall offer them to sign in and sign up.
- **FR-2.** When a user signs up, the system shall ask for their first name, last name, phone and optionally a messenger username.
- **FR-3.** The system shall let a specialist create a listing with category, city, and services with prices.
- **FR-4.** When a specialist uploads an ID document, the system shall send it to the moderator for the verification.
- **FR-5.** When a specialist passes the verification, the system shall mark them as verified.
- **FR-6.** If the moderator finds that the name of the account does not match the ID's one, the system shall reject the verification and tell the specialist why.

## Scenario 2. Anna searches

- **FR-7.** The system shall let a person search the listings without signing in.
- **FR-8.** When a person picks a category and a city, the system shall show the listings of that category in that city.
- **FR-9.** For each listing in the search results, the system shall show the specialist's name, recommendations, member since, and prices.

## Scenario 3. Anna chooses

- **FR-10.** When a person opens a listing, the system shall show the services with prices, the area, the reviews, the recommendations, member since, and the contacts.

## Scenario 4. Message and deal

- **FR-11.** When a user sends a message to another user, the system shall deliver it.

## Scenario 5. After the work

- **FR-12.** When a user writes a review on a listing, the system shall show it on the listing.
- **FR-13.** If a user has never sent a message to the specialist, the system shall not let them write a review.
- **FR-14.** When a user recommends a specialist, the system shall add one to the specialist's recommendations.
- **FR-15.** If a user has never sent a message to the specialist, the system shall not let them recommend the specialist.
- **FR-16.** If a user has already recommended the specialist, the system shall not count the recommendation again.
- **FR-17.** When a user saves a specialist, the system shall add them to the user's favorites.
- **FR-18.** When a user opens the favorites, the system shall show the saved specialists.

## Scenario 6. Report

- **FR-19.** When a user sends a report on a listing, the system shall send it to the moderator.
- **FR-20.** When the moderator opens a listing, the system shall show all reports on it.
- **FR-21.** When the moderator removes a listing, the system shall stop showing it to people.
