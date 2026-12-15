# Stock & Sales

Stock, sales and profit tracking for a reseller who buys in Italy (in euros) and sells in Bangladesh (in taka).

| Path              | What it is                                                                          |
| ----------------- | ----------------------------------------------------------------------------------- |
| `apps/api`        | Express 5 REST API with Prisma 7 on PostgreSQL                                      |
| `packages/shared` | Zod schemas, response types, the costing engine, money and date helpers (API + web) |
| `apps/web`        | Next.js 16 PWA. **Not built yet:** it's the next phase                              |

`PLAN.md` covers the architecture and phases, and `DECISIONS.md` lists the choices the spec left open.

## Requirements

- Node 24 (see `.nvmrc`) and npm 11.
- Nothing else. The local PostgreSQL runs through `prisma dev`.

## First-time setup

```sh
npm install
cp apps/api/.env.example apps/api/.env
openssl rand -base64 48        # paste the output into JWT_SECRET in apps/api/.env
```

Start the local databases. Each runs in the foreground, so give each its own terminal:

```sh
npm run db:local -w apps/api         # dev database, port 51234
npm run db:local:test -w apps/api    # test database, port 51244 (only needed for npm test)
```

Apply the migrations and create your account. There is no sign-up page: accounts come from this script, which asks for the password.

```sh
npm run db:deploy -w apps/api
npm run user:create -w apps/api -- --email you@example.com --name "Your name" --business "My shop"
```

Optional demo data (the spec's Example B, a "Demo shop" with `demo@example.com` / `demo-password`):

```sh
SEED_DEMO=1 npm run db:seed -w apps/api
```

## Running

```sh
npm run dev
```

This builds `packages/shared` and the Prisma client, then serves the API on <http://localhost:4000>. Saving a file in the API or in `packages/shared` rebuilds and restarts it. Check it with `curl http://localhost:4000/api/health`.

To try the API from a terminal, sign in with a cookie jar:

```sh
curl -c jar.txt -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.com","password":"demo-password"}' \
  http://localhost:4000/api/auth/login
curl -b jar.txt 'http://localhost:4000/api/summary?preset=all_time'
```

## Scripts

Run these from the repo root:

| Script                            | What it does                                                   |
| --------------------------------- | -------------------------------------------------------------- |
| `npm run dev`                     | Watches `packages/shared` and runs the API with reload         |
| `npm run build`                   | Builds `packages/shared` and the API into `dist/`              |
| `npm run typecheck`               | Type-checks every workspace                                    |
| `npm run lint`                    | ESLint with type-aware rules                                   |
| `npm test`                        | Engine tests, then API tests (needs the test database running) |
| `npm run format` / `format:check` | Prettier                                                       |

In `apps/api` (run with `-w apps/api`):

| Script                      | What it does                                                                                                     |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `db:local`, `db:local:test` | Starts the dev or test database (`prisma dev`)                                                                   |
| `db:migrate -- --name x`    | After editing `prisma/schema.prisma`: creates and applies a migration                                            |
| `db:deploy`                 | Applies existing migrations (first setup, production)                                                            |
| `db:generate`               | Regenerates the Prisma client                                                                                    |
| `db:seed`                   | Loads demo data, only with `SEED_DEMO=1`                                                                         |
| `db:studio`                 | Opens Prisma Studio                                                                                              |
| `user:create`               | Creates a user: `--email --name` and `--business "Name"` or `--business-id <id>`, optional `--role OWNER\|STAFF` |
| `start`                     | Runs the built API (`node dist/server.js`)                                                                       |

## Environment

`apps/api/.env` is validated at startup, and the API refuses to start if something is wrong.

| Variable              | Required  | Notes                                                                   |
| --------------------- | --------- | ----------------------------------------------------------------------- |
| `DATABASE_URL`        | yes       | `postgres://…` direct connection                                        |
| `JWT_SECRET`          | yes       | At least 32 bytes: `openssl rand -base64 48`                            |
| `NODE_ENV`            | no        | `development` (default), `test` or `production`                         |
| `PORT`                | no        | Default `4000`                                                          |
| `WEB_ORIGIN`          | no        | Dev only: the web app's origin, allowed by CORS. Production has no CORS |
| `LOG_LEVEL`           | no        | Default `info`                                                          |
| `COOKIE_SECURE`       | no        | Defaults to `true` in production and `false` elsewhere                  |
| `SHADOW_DATABASE_URL` | no        | Used by `db:migrate`                                                    |
| `TEST_DATABASE_URL`   | for tests | Wiped by every test run. Never point it at real data                    |

## The API

Everything is under `/api` and speaks JSON. Sign-in sets an `httpOnly` cookie, `ss_session`, which lasts 30 days and is renewed while in use.

```jsonc
// success
{ "success": true, "message": "Sales", "data": [ … ], "meta": { "nextCursor": "…" } }
// error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "fields": { "quantity": "At least 1" } } }
```

- **Money in:** major units with the currency in the name: `{ "unitPriceEur": 6.5 }`, `{ "sellPriceBdt": 1500 }`.
- **Money out:** integer minor units: `unitPriceEurCents: 650`, `revenueBdtPoisha: 600000` (৳1 = 100 poisha). Format them with `formatBdt` and `formatEur` from `@stock-sales/shared`.
- **Dates** are `YYYY-MM-DD` and default to today in Europe/Rome.
- **Lists** take `?q=`, `?from=&to=` and `?limit=&cursor=`, and `meta.nextCursor` gives the next page.
- **Other businesses' records** answer 404, as if they didn't exist.

| Area      | Endpoints                                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Health    | `GET /health`                                                                                                                                  |
| Auth      | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`                                                                                        |
| Settings  | `GET`, `PATCH /settings` (owner)                                                                                                               |
| Users     | `GET`, `POST /users`, `PATCH`, `DELETE /users/:id` (owner)                                                                                     |
| Products  | `GET /products?q=&filter=low\|out\|low_or_out`, `GET /products/:id`, `GET /products/by-barcode/:code`, `POST`, `PATCH`, `DELETE` (owner)       |
| Shipments | `GET /shipments`, `GET /shipments/next-code`, `GET /shipments/:id`, `POST`, `PATCH`, `DELETE` and `POST /:id/restore` (owner)                  |
| Purchases | `GET /purchases`, `GET /purchases/:id`, `POST` (with `productId` or `newProduct`), `PATCH`, `DELETE` and `POST /:id/restore` (owner)           |
| Sales     | `GET /sales?filter=unpaid\|to_deliver`, `GET /sales/:id`, `POST`, `PATCH`, `PATCH /sales/:id/status`, `DELETE` and `POST /:id/restore` (owner) |
| Stock     | `POST /stock/count`, `POST /stock/count/batch`, `GET`, `POST /stock/adjustments`, `DELETE` and `POST /stock/adjustments/:id/restore` (owner)   |
| Expenses  | `GET /expenses`, `GET /expenses/:id`, `POST`, `PATCH`, `DELETE` and `POST /:id/restore` (owner)                                                |
| Dashboard | `GET /summary?from=&to=` or `?preset=this_month\|last_month\|this_year\|all_time`                                                              |
| Export    | `GET /export.xlsx`, same period parameters (owner)                                                                                             |

The request schemas in `packages/shared/src/schemas` are the exact contract for every body and query.

## Code layout

```
apps/api/src/
  app.ts, server.ts       app setup (security, logging, routes, errors) and process lifecycle
  config/env.ts           environment validated with Zod
  lib/                    Prisma client, logger
  middlewares/            requireAuth, requireRole, validateRequest, rate limits, errors
  errors/                 AppError and the mapping of Prisma and parser errors
  utils/                  session cookie, passwords, getAuth, sendResponse, paging, DB value helpers
  services/ledger.service.ts   loads one business's records for the costing engine
  routes/index.ts         mounts every module under /api
  modules/<name>/
    <name>.route.ts       paths, owner-only checks, validateRequest(...)
    <name>.validation.ts  the Zod schemas of each route (params, query, body)
    <name>.controller.ts  reads the validated request, calls the service, sends the response
    <name>.service.ts     business logic and Prisma queries, always scoped by businessId
    <name>.mapper.ts      database row → API view
    <name>.interface.ts   the module's types
```

### Adding an endpoint

1. If the web app will send the input too, add its Zod schema to `packages/shared/src/schemas`, and its response type to `packages/shared/src/types`.
2. Reference the schemas in the module's `x.validation.ts` and add the route with `validateRequest(XValidation.name)`.
3. Type the controller's request as `IValidatedRequest<typeof XValidation.name>`. `req.body`, `req.query` and `req.params` are then the parsed values.
4. In the service, take the `businessId` from `getAuth(req)` in the controller, never from the request, and use it in every query. Throw `AppError.notFound("Thing")` for records that aren't this business's.
5. Return views from the mapper, never raw Prisma rows.
6. Add a test in `apps/api/test`. `signIn()` gives you a signed-in owner of a fresh business.

## Tests

`npm test` runs the costing engine tests (`packages/shared`: the spec's Examples A, B and C) and then the API tests (`apps/api/test`: auth, business isolation, validation, undo and restore, staff permissions, the summary checked against the engine, lists and the Excel export).

The API tests need `npm run db:local:test -w apps/api` running. They migrate and wipe that database before each run, and refuse to start if `TEST_DATABASE_URL` is the same as `DATABASE_URL`.

## Troubleshooting

- **"Could not migrate the test database. Is it running?"** Start `npm run db:local:test -w apps/api`.
- **"Invalid environment variables" at startup.** The message lists each bad variable. Usually `JWT_SECRET` is empty or short.
- **`prisma dev --detach` fails with "Port … is not available".** Run it in the foreground, as the scripts do.
- **npm warns that install scripts for `prisma`, `@prisma/engines` or `esbuild` weren't run.** That's safe to ignore: everything works without them.
