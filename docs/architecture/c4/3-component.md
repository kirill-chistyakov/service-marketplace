# C4 level 3. Component diagram

Components inside the API. Each component writes only to its own tables and reads any table.

![Component diagram](3-component.excalidraw.svg)

| Component | Requirements |
| --- | --- |
| Accounts | FR-1, FR-2 |
| Listings | FR-3, FR-7 |
| Search | FR-4 to FR-6 |
| Messages | FR-8 |
| Reviews: reviews and recommendations | FR-9 to FR-13 |
| Reports | FR-14 to FR-16 |

Level 4, the Code diagram, is not drawn: the IDE builds it.
