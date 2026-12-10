# Functional requirements

Grouped by [scenarios](../product/scenarios.md).

## Scenario 1. Billy creates a listing

- **FR-1.** While a person is not signed in, the system shall offer them to sign in and sign up.
- **FR-2.** When a user signs up, the system shall ask for their first name, last name, phone and optionally a messenger username.
- **FR-3.** The system shall let a specialist create a listing with category, city, and services with prices.

## Scenario 2. Victoria searches

- **FR-4.** The system shall let a person search the listings without signing in.
- **FR-5.** When a person picks a category and a city, the system shall show the listings of that category in that city.
- **FR-6.** For each listing in the search results, the system shall show the specialist's name, recommendations, member since, and prices.

## Scenario 3. Victoria chooses

- **FR-7.** When a person opens a listing, the system shall show the services with prices, the area, the reviews, the recommendations, member since, and the contacts.

## Scenario 4. Message and deal

- **FR-8.** When a user sends a message to another user, the system shall deliver it.

## Scenario 5. After the work

- **FR-9.** When a user writes a review on a listing, the system shall show it on the listing.
- **FR-10.** If a user has never sent a message to the specialist, the system shall not let them write a review.
- **FR-11.** When a user recommends a specialist, the system shall add one to the specialist's recommendations.
- **FR-12.** If a user has never sent a message to the specialist, the system shall not let them recommend the specialist.
- **FR-13.** If a user has already recommended the specialist, the system shall not count the recommendation again.
- **FR-14.** When a user saves a specialist, the system shall add them to the user's favorites.
- **FR-15.** When a user opens the favorites, the system shall show the saved specialists.

## Scenario 6. Report

- **FR-16.** When a user sends a report on a listing, the system shall send it to the moderator.
- **FR-17.** When the moderator opens a listing, the system shall show all reports on it.
- **FR-18.** When the moderator removes a listing, the system shall stop showing it to people.
