# Non-functional requirements

## Usability

- **NFR-1.** The system shall not have more than 3 steps of sign up.

## Performance

- **NFR-2.** Pages shall pass Core Web Vitals for 75% of visits: LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1.
- **NFR-3.** 95% of API requests shall respond within 300 ms.

## Availability

- **NFR-4.** The system shall be available 99.9% of the time each month.

## Scalability

Expected users:

- 10 million clients
- 200,000 specialists
- 1 million people use the site each day

1 million people × 20 actions a day / 86,400 seconds ≈ 230 requests per second. At the busiest hour, about 5 times more: about 1,200.

- **NFR-5.** The system shall handle 1,200 requests per second.

Expected data:

- Users and listings: 10 million × 1 KB ≈ 10 GB
- Messages: 1 million people × 5 messages a day × 1 KB ≈ 5 GB a day, about 2 TB a year

In total, about 2 TB in the first year. Almost all of it is messages.

- **NFR-6.** The system shall store 2 TB of data in the first year and 2 TB more each year after.

## Backups

Messages hold deals. One hour of lost data is about 200,000 messages.

- **NFR-7.** If the system fails, it shall lose no more than the last 5 minutes of data.

99.9% availability allows 43 minutes of downtime a month. One failure should not use all of it.

- **NFR-8.** If the system fails, it shall work again within 30 minutes.

## Security

- **NFR-9.** The system shall use HTTPS for all traffic.
- **NFR-10.** Personal data shall be encrypted at rest.
- **NFR-11.** Sessions shall expire and end on sign out.
- **NFR-12.** The system shall block SQL injection and XSS.
- **NFR-13.** After repeated failed sign in attempts, the system shall slow down new attempts instead of locking the account.

## Accessibility

- **NFR-14.** Text shall have a contrast of at least 4.5:1.
- **NFR-15.** Everything shall work with a keyboard, and the focus shall be visible.
- **NFR-16.** Images shall have alt text, and form fields shall have labels.
- **NFR-17.** Form errors shall be explained in text.
- **NFR-18.** Links and buttons shall have text that says what they do.

## Compatibility

- **NFR-19.** The site shall work in the last 2 versions of Chrome, Safari, Firefox, and Edge, on desktop and mobile.
- **NFR-20.** Pages shall work on screens from 320 px wide.
