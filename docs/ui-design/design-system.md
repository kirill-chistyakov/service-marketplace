# Design system

The web app is built from [shadcn/ui](https://ui.shadcn.com) components, without our own design.

## Theme

- The default shadcn/ui theme with the neutral base color: white and grays.
- No own colors, fonts or logo.
- Icons: lucide, which comes with shadcn/ui. For example, a heart on Save.

## Components

| Element | Component | Screens |
|---|---|---|
| Button | Button | All |
| Category and city list | Select | Home, Search results, Create a listing |
| Text field | Input | Sign up, Sign in, Create a listing |
| Long text | Textarea | Review, report, message |
| Field name and error under it | Form | Sign up, Sign in, Create a listing, review, report |
| Specialist card, category tile | Card | Home, Search results, Favorites |
| Review and report | Dialog | Listing |
| "Remove the listing?" | Alert Dialog | Listing with reports |
| Reports list | Table | Reports |
| Error above a form | Alert | Sign in |
| Short message in the corner | Sonner | All |
| Gray blocks while loading | Skeleton | All |
| Conversation list | Scroll Area | Messages |

## Accessibility

- shadcn/ui components work with a keyboard and show the focus (NFR-13).
- The neutral theme meets the 4.5:1 contrast (NFR-12).
- Every field has a name above it (NFR-14).
- Errors are explained in text, and buttons say what they do (NFR-15, NFR-16).
