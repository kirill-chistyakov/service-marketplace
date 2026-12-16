# User flows

How people move between screens to reach a goal. One flow for each group of [scenarios](../product/scenarios.md).

Rectangle: a screen. Diamond: a choice. Oval: start or end. Arrow: what they do. Dotted arrow: a step back.

## 1. Billy creates a listing (FR-1 to FR-3)

```mermaid
flowchart LR
    start([Billy wants more clients]) --> home[Home]
    home -->|presses Create a listing| signed{Signed in?}
    signed -->|no| signup[Sign up]
    signup -->|enters name and phone| form[Create a listing]
    signed -->|yes| form
    form -->|picks category and city, adds services with prices| listing[His listing]
    listing --> done([Clients find him])
```

## 2. Victoria finds a specialist and writes (FR-4 to FR-8)

```mermaid
flowchart LR
    start([Victoria's tap is broken]) --> home[Home]
    home -->|picks Plumbing and Amsterdam| results[Search results]
    results -->|opens Billy's listing| listing[Listing]
    listing -.->|goes back to compare| results
    listing -->|presses Write| signed{Signed in?}
    signed -->|no| signup[Sign up]
    signup --> chat
    signed -->|yes| chat[Conversation with Billy]
    billy([Billy gets a new message]) --> inbox[Messages]
    inbox -->|opens the conversation| chat
    chat -->|agree on the time and the price| done([Deal])
```

## 3. After the work (FR-9 to FR-13)

```mermaid
flowchart LR
    start([Billy fixed the tap]) --> listing[Billy's listing]
    listing -->|presses Write a review| wrote{Wrote to Billy before?}
    wrote -->|no| error(["Shows: write to Billy first"])
    wrote -->|yes| review[Review form]
    review -->|sends the review| listing
    listing -->|presses Recommend| done([Billy has one more recommendation])
    next([Next time]) --> inbox[Messages]
    inbox -->|opens the conversation with Billy| chat[Conversation with Billy]
```

## 4. Report (FR-14 to FR-16)

```mermaid
flowchart LR
    start([Ben paid, the specialist never came]) --> listing[Listing]
    listing -->|presses Report| form[Report form]
    form -->|writes what happened| sent([The moderator gets the report])
    mod([The moderator starts work]) --> signin[Sign in]
    signin --> reports[Reports]
    reports -->|opens the listing| check[Listing with its reports]
    check --> fraud{Is it fraud?}
    fraud -->|yes, presses Block| blocked([The specialist cannot sign in, people stop seeing the listing])
    fraud -.->|no| reports
```
