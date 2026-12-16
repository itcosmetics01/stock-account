# Stock & Sales: build plan

A stock, sales and profit app for a reseller who buys in Italy (EUR) and sells in Bangladesh (BDT).
The full spec is in `BUILD_PROMPT.md`. This file covers the architecture, folder layout, data model
and phases. Choices the spec leaves open are in `DECISIONS.md`.

## Architecture

```
Browser (phone PWA)
   │  https://<web-domain>/api/...  (same origin, so the session cookie is first-party)
   ▼
apps/web  Next.js 16: UI only, and rewrites /api/:path* to API_URL
   │
   ▼
apps/api  Express 5 REST API: auth, validation, business scoping, Prisma 7
   │  @prisma/adapter-pg over a direct postgres:// connection
   ▼
Prisma Postgres
```

- **packages/shared** holds what both apps use: the Zod schemas (the request contract), the response
  types, enums, money and date helpers, and the **costing engine** (pure functions).
- **Computed, not stored:** stock, landed cost and profit are derived on every request. The API
  loads one business's rows and runs the engine (`apps/api/src/services/ledger.service.ts`).
- **Scoping:** every row belongs to a `Business`. The business id always comes from the verified
  session (`getAuth(req)`), never from the request. A record from another business is a 404.

## Folder layout

```
.
├─ apps/
│  ├─ api/                       Express 5 + Prisma 7
│  │  ├─ prisma/                 schema.prisma, migrations/, seed.ts
│  │  ├─ prisma.config.ts        datasource URL, migrations path, seed command
│  │  ├─ src/
│  │  │  ├─ app.ts               createApp(): security, logging, parsers, routes, errors
│  │  │  ├─ server.ts            starts HTTP, graceful shutdown
│  │  │  ├─ config/env.ts        Zod-validated environment
│  │  │  ├─ lib/                 prisma client, pino logger
│  │  │  ├─ errors/              AppError, Prisma error mapping
│  │  │  ├─ middlewares/         requireAuth, requireRole, validateRequest, rate limits, logging, errors
│  │  │  ├─ utils/               sendResponse, getAuth, session cookie/JWT, passwords, pagination
│  │  │  ├─ services/            cross-module services (ledger: load data + run the engine)
│  │  │  ├─ modules/<name>/      one folder per feature, see below
│  │  │  ├─ routes/index.ts      mounts every module router under /api
│  │  │  ├─ scripts/createUser.ts
│  │  │  └─ generated/prisma/    Prisma client output (git-ignored)
│  │  └─ test/                   Vitest + Supertest against a test database
│  └─ web/                       Next.js 16 (App Router), shadcn/ui on Base UI, TanStack Query
│     ├─ proxy.ts                signed-out page requests → /login
│     ├─ next.config.ts          /api/* rewrite to API_URL, build id, security headers, standalone
│     ├─ app/                    one route group per module, see below
│     ├─ components/ui/          shadcn/ui primitives
│     ├─ components/shared/      app-wide components: shell, tab bar, sheets, forms, inputs, scanner
│     ├─ service/<area>/         requests + hooks used by several modules
│     ├─ hooks/  lib/  utils/    shared hooks; env, query client and keys, types; plain helpers
│     ├─ public/                 sw.js, offline.html, icons/ (and zxing/, copied at dev and build)
│     └─ scripts/                copyScannerWasm.ts, generateIcons.ts
├─ packages/
│  └─ shared/src/
│     ├─ enums.ts  money.ts  dates.ts  costing.ts
│     ├─ schemas/                Zod request schemas, one file per domain
│     └─ types/                  API response types, one file per domain
└─ PLAN.md  DECISIONS.md  README.md  (DEPLOY.md in phase 8)
```

### API module shape

Every feature is a folder in `apps/api/src/modules/` with the same files:

| File              | Responsibility                                                                       |
| ----------------- | ------------------------------------------------------------------------------------ |
| `x.route.ts`      | Express `Router`: path → middlewares (`requireRole`, `validateRequest`) → controller |
| `x.validation.ts` | The Zod schemas for each route's `params`, `query` and `body`                        |
| `x.controller.ts` | HTTP only: read the validated request, call the service, `sendResponse`              |
| `x.service.ts`    | Business logic and Prisma queries, always scoped by `businessId`                     |
| `x.mapper.ts`     | Prisma row + computed figures → response view (rounding, ISO dates)                  |
| `x.interface.ts`  | The module's TypeScript types                                                        |

Modules: `health`, `auth`, `settings`, `user`, `product`, `shipment`, `purchase`, `sale`, `stock`,
`expense`, `summary`, `export`.

### Web module shape

Every area of the web app is a Next.js route group in `apps/web/app/` that owns its routes and
private folders (the `_` prefix keeps them out of routing):

| Folder         | Responsibility                                                                   |
| -------------- | -------------------------------------------------------------------------------- |
| `layout.tsx`   | The group's layout: `<AppShell>` (tab bar) for app screens, centred for sign-in  |
| `<route>/`     | `page.tsx` files, thin: they render the module's screen component                |
| `_actions/`    | The module's own requests and TanStack Query hooks (`getSales()` + `useSales()`) |
| `_components/` | The module's own components, nested by sub-feature where it helps (`product/`)   |
| `_config/`     | The module's constants: filters, links, quick actions                            |

Modules: `(auth)`, `(home)`, `(stock)`, `(sales)`, `(purchases)`, `(shipments)`, `(expenses)`,
`(more)`, `(settings)`. Anything a second module needs moves to the shared layer: `components/shared`,
`service/`, `hooks/`, `lib/` or `utils/`. ESLint forbids importing another module's private folders.

Data flow: a component calls a hook. The hook calls a request function, the request function calls
`apiClient`, and `apiClient` calls `fetch("/api/...")`. Writes declare the query keys they change
in `meta.invalidates`, and one `MutationCache` handler shows the toast and refreshes them. Forms open
in sheets (drawer on phones, dialog on desktop) through `useSheet().openSheet({ kind, ... })`.

## Data model

All money is stored as integers in minor units (`…EurCents`, `…BdtPoisha`). Exchange rates are
`Decimal(10,4)` (taka per €1), and each purchase, shipment and EUR expense stores its own rate.
Business dates use `@db.Date`. Purchases, sales, shipments, stock adjustments and expenses are
soft-deleted (`deletedAt`) so deletes can be undone.

```
Business 1─* User
Business 1─* Product 1─* Purchase *─0..1 Shipment
                     1─* Sale
                     1─* StockAdjustment
Business 1─* Expense
```

See `apps/api/prisma/schema.prisma` for fields and indexes.

## Costing engine (packages/shared/src/costing.ts)

1. Shipment allocation by value: `shippingShare = shippingEur / goodsEur`,
   `customsPerEurBdt = customsBdt / goodsEur` (both 0 when there are no priced goods).
2. Landed unit cost = goods at the purchase rate + shipping share at the shipment rate + customs share.
3. Product: purchased, sold (not returned), adjusted, in stock, weighted average cost, stock value,
   margin, low/out status.
4. Sale: revenue, COGS and profit (null when the cost is unknown; returned sales count as 0).
5. Period summary: revenue, COGS, gross and net profit, expenses, unpaid, to deliver, stock, cash spent.

Amounts are computed as unrounded floats in poisha. They are rounded only at the API boundary
(whole poisha) and for display (whole taka, euro cents).

## Phases

1. **Scaffold:** npm workspaces, TS configs, ESLint + Prettier, root scripts, `.env.example`, this plan.
2. **Database:** Prisma 7 config, schema, first migration, `user:create` script, demo seed (`SEED_DEMO=1`).
3. **Shared package:** Zod schemas, types, money/date helpers, costing engine and its acceptance tests.
4. **API:** auth, all routes, scoping, soft delete/restore, summary, Excel export, security, API tests.
5. **Web app:** layout, tab bar, screens, forms (bottom sheets), toasts with Undo, light/dark.
6. **Scanner:** live camera, self-hosted zxing wasm, photo/typed fallbacks, torch, stocktake mode.
7. **PWA:** manifest, icons, iOS metadata, service worker, offline page, install prompts.
8. **Hardening and docs:** accessibility, Lighthouse, README, DEPLOY.md.

Each phase ends with `npm run typecheck && npm run lint && npm test` passing, then a commit.
