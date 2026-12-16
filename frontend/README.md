# Web app

TypeScript, React, Vite, Tailwind, [shadcn/ui](https://ui.shadcn.com), React Router, TanStack Query.

## Run

```bash
npm install
npm run mock   # the API from the API file, on port 4010
npm run dev    # http://localhost:5173, /v1 goes to the mock
```

To use the real API instead of the mock: `API_URL=http://localhost:8000 npm run dev`.

## Change the code

- **Pages.** One file per page in `src/pages/`, its address in `src/router.tsx`.
- **Data.** Load it with `useSuspenseQuery` and `api` from `src/lib/api/client.ts`. The gray blocks while loading and "Something went wrong. Try again." on a server error come by themselves.
- **API types.** `src/lib/api/schema.d.ts` is generated from the [API file](../docs/architecture/openapi.yaml). Do not edit it by hand: change the API file and run `npm run api:types`.
- **Components.** Add shadcn/ui components with `npx shadcn@latest add <name>`. They go to `src/components/ui/`.

## Check

```bash
npm run lint
npm run build      # also checks the types
npx playwright install chromium   # once
npm run test:e2e   # starts the mock and the dev server itself
```

## Docker

```bash
docker build -t marketplace-web .
docker run -p 8080:8080 marketplace-web
```

nginx serves only the static files. `/v1` goes to the API through the ingress.
