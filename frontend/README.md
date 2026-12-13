# Web app

Vite, React, TypeScript, Tailwind, [shadcn/ui](https://ui.shadcn.com).

## Run

```bash
npm install
npm run mock   # the API from the API file, on port 4010
npm run dev    # http://localhost:5173, /v1 goes to the mock
```

To use the real API instead of the mock: `API_URL=http://localhost:8000 npm run dev`.

## Change the code

- **API types.** `src/lib/api/schema.d.ts` is generated from the [API file](../docs/architecture/openapi.yaml). Do not edit it by hand: change the API file and run `npm run api:types`.
- **Components.** Add shadcn/ui components with `npx shadcn@latest add <name>`. They go to `src/components/ui/`.

## Check

```bash
npm run lint
npm run build      # also checks the types
npx playwright install chromium   # once
npm run test:e2e   # starts the mock and the dev server itself
```
