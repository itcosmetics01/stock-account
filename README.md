# Stock & Sales

Stock, sales and profit tracking for a reseller who buys in Italy (in euros) and sells in Bangladesh (in taka).

| Path              | What it is                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------- |
| `apps/web`        | Next.js 16 web app for phones and desktop: shadcn/ui on Base UI, Tailwind 4, TanStack Query |
| `apps/api`        | Express 5 REST API with Prisma 7 on PostgreSQL                                              |
| `packages/shared` | Zod schemas, response types, the costing engine, money and date helpers (API + web)         |

`PLAN.md` covers the architecture and phases, and `DECISIONS.md` lists the choices the spec left open. `DEPLOY.md` explains how to put the app on Vercel.

## Requirements

- Node 24 (see `.nvmrc`) and npm 11.
- Nothing else. The local PostgreSQL runs through `prisma dev`.

## First-time setup

```sh
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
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

This builds `packages/shared` and the Prisma client, then runs three processes together:

- `shared`: rebuilds `packages/shared` when you save a file in it.
- `api`: the API on <http://localhost:4000>, restarted when you save. Check it with `curl http://localhost:4000/api/health`.
- `web`: the web app on <http://localhost:3000>. Open it and sign in.

The browser only ever talks to the web app. Next.js forwards `/api/*` to the API, so the session cookie stays on one origin.

**On a phone:** join the same Wi-Fi and open the Network address that `npm run dev` prints, like `http://192.168.1.62:3000`. Everything works there except the camera and installing, which need HTTPS (see [Scanning](#scanning)). The dev server trusts this computer's own network addresses as they were when it started, so restart `npm run dev` after joining another network.

To try the API from a terminal, sign in with a cookie jar:

```sh
curl -c jar.txt -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.com","password":"demo-password"}' \
  http://localhost:4000/api/auth/login
curl -b jar.txt 'http://localhost:4000/api/summary?preset=all_time'
```

## Scripts

Run these from the repo root:

| Script                            | What it does                                                              |
| --------------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                     | Watches `packages/shared`, and runs the API and the web app with reload   |
| `npm run build`                   | Builds `packages/shared`, the API and the web app                         |
| `npm run typecheck`               | Type-checks every workspace                                               |
| `npm run lint`                    | ESLint (type-aware rules, React hooks, Next.js and TanStack Query rules)  |
| `npm test`                        | Engine tests, API tests (needs the test database running), web unit tests |
| `npm run format` / `format:check` | Prettier                                                                  |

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

In `apps/web` (run with `-w apps/web`):

| Script                 | What it does                                                                   |
| ---------------------- | ------------------------------------------------------------------------------ |
| `dev`                  | The web app alone on port 3000 (`npm run dev:web` from the root does the same) |
| `build`                | Production build (`output: "standalone"`). Needs `API_URL`                     |
| (`predev`, `prebuild`) | Run on their own: copy the scanner's `.wasm` into `public/zxing/`              |
| `start`                | Serves the build. Only a production build has the service worker               |
| `typecheck`            | Generates Next's route types (`next typegen`), then runs `tsc`                 |
| `test` / `test:watch`  | Vitest unit tests                                                              |
| `icons`                | Redraws the app icons (`scripts/generateIcons.ts`). Commit what it writes      |

## Environment

Both apps validate their environment with Zod at startup and refuse to start if something is wrong.

`apps/api/.env`:

| Variable              | Required  | Notes                                                                                  |
| --------------------- | --------- | -------------------------------------------------------------------------------------- |
| `DATABASE_URL`        | yes       | `postgres://…` direct connection                                                       |
| `JWT_SECRET`          | yes       | At least 32 bytes: `openssl rand -base64 48`                                           |
| `NODE_ENV`            | no        | `development` (as in `.env.example`), `test` or `production`. Unset means `production` |
| `PORT`                | no        | Default `4000`                                                                         |
| `WEB_ORIGIN`          | no        | Dev only: the web app's origin, allowed by CORS. Production has no CORS                |
| `LOG_LEVEL`           | no        | Default `info`                                                                         |
| `COOKIE_SECURE`       | no        | Defaults to `true` in production and `false` elsewhere                                 |
| `SHADOW_DATABASE_URL` | no        | Used by `db:migrate`                                                                   |
| `TEST_DATABASE_URL`   | for tests | Wiped by every test run. Never point it at real data                                   |

`apps/web/.env`:

| Variable                     | Required      | Notes                                                                                                              |
| ---------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------ |
| `API_URL`                    | in production | The API's base URL, without `/api`. Default `http://localhost:4000`. Read at build time, so rebuild after a change |
| `NEXT_PUBLIC_QUERY_DEVTOOLS` | no            | `true` shows TanStack Query Devtools in development (a button in the bottom-right corner)                          |
| `BUILD_ID`                   | no            | Names a build, like a commit SHA. Set it on the build command, never in `.env`. Default: a new id for every build  |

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

### API code layout

```
apps/api/src/
  app.ts, server.ts       app setup (security, logging, routes, errors), exported for Vercel; listening and shutdown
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

## The web app

A mobile-first Next.js app (App Router). It renders the UI and nothing else: all data comes from the API through `/api`.

- **Signed-out visitors** are sent to `/login` by `proxy.ts`, which only checks that the session cookie exists. The API checks the session itself on every request, and a 401 sends the app back to `/login`.
- **Data:** TanStack Query. Reads are `useX()` hooks, and writes are `useMutation` hooks whose `meta.invalidates` lists the query keys they change. The query client then shows the API's message as a toast, shows errors, and refreshes those queries. No form repeats that code.
- **Forms:** react-hook-form with the shared Zod schemas, so a form accepts exactly what the API does. API field errors come back onto the same fields.
- **Sheets:** every form is a sheet that any screen can open with `useSheet().openSheet({ kind: "sell", productId })`. It's a bottom drawer on phones and a dialog from 768 px up.
- **Look:** design tokens are in `app/globals.css`. The yellow `bg-scan` colour is for the Scan button only.
- **More → Display**, saved on each device:
  - **Theme:** Auto (follows the device), Light or Dark. Dark is the `dark` class on `<html>`, so `dark:` utilities follow it. A script in `<head>` sets it before the first paint, so a dark page doesn't flash white (`utils/theme.ts`).
  - **Currency:** every amount shows in taka and euros, and the choice is which comes first (taka by default). Amounts kept in euros (purchase prices, shipping, euro expenses) always show euros first. Purchases, shipments and euro expenses convert at their own rate; sales, products and Home at the rate in Settings. Forms still take taka.
  - **In code:** `fromTaka(poisha)` and `fromEuros(cents, { rate })` from `useMoneyFormat()` return `{ main, other }`. Show `other` beside `main`: the `Money` component in a line of text, or a line of its own on a card. For amounts on screen, use these, not `formatBdt` or `formatEur`.
- **App:** it installs to a phone's home screen, shows an offline page without a connection, and offers a reload after a deploy. See [Install, offline and updates](#install-offline-and-updates).

### Scanning

`<BarcodeScanner onResult onClose />` (`components/shared/scanner/`) opens the back camera full screen. It decodes the middle of the frame about 8 times a second and accepts a code once it has been read twice in a row. If the camera can't be used, it falls back to a photo or a typed number. `<StocktakeScanner>` (Count → Scan to count) keeps the camera on and tallies each scan.

- **Decoder:** the browser's `BarcodeDetector` when it reads every format we need (Chrome on Android), otherwise the `barcode-detector` polyfill. Its `.wasm` is served from `public/zxing/`, which `predev` and `prebuild` copy from `node_modules`, so no CDN is involved.
- **Code:** the camera, the scan loop and the torch live in `utils/scanner/CameraScanner.ts`, a plain class with no React. `hooks/useCameraScanner.ts` connects it to components. The rules (seen twice, the stocktake cooldown, photo crops) are small functions in `utils/scanner/`, each with tests.
- **HTTPS:** browsers only give the camera to `https://` pages and to `localhost`. On your computer, <http://localhost:3000> works. To scan with a phone, open the app over HTTPS: a deployed copy, or an HTTPS tunnel to your dev server (for example `cloudflared tunnel --url http://localhost:3000`; Next.js may ask you to add the tunnel's host to `allowedDevOrigins`). Over plain `http://`, the scanner still offers "Take a photo" and "Type the number".

### Install, offline and updates

- **Manifest and icons:** `app/manifest.ts` (served at `/manifest.webmanifest`), `public/icons/` (192, 512 and a 512 maskable icon), `app/apple-icon.png` (180 px, iPhone home screen) and `app/icon.svg` (the tab's icon). They're all drawn by `scripts/generateIcons.ts`: change the design there, run `npm run icons -w apps/web` and commit the files.
- **Service worker:** `public/sw.js`, hand-written, registered in production builds only as `/sw.js?v=<build id>`. Static files (`/_next/static`, fonts, icons, the scanner's `.wasm`) come from its cache first. Pages come from the network, and without one, `public/offline.html` says "You're offline: your data will load when you reconnect" and reloads by itself when the connection is back. `/api/*` is never cached. Each build has its own cache, and the old one is deleted when the new worker takes over.
- **Updates:** after a deploy, the next page load is already the new version and quietly switches to the new worker. A screen left open (an app in the background, a tab) checks `/version.json` when it comes back to the foreground and shows "New version available" with a Reload button.
- **Installing:** Chrome, Edge and Samsung Internet show "Install the app" on Home (with "Not now") and Install app on More. Safari on iPhone and iPad has no install button, so the Add to Home Screen steps open once by themselves and stay under More → Install app.
- **Code:** `components/shared/pwa/` (registration and update toast, the iPhone steps), `utils/pwa/` (starting the worker, the install prompt, iPhone detection), `hooks/useInstallApp.ts` (one `install()` for both ways).
- **Trying it on your computer:** `npm run dev` has no service worker (it even removes one left behind by a production build). Build and serve instead, with the dev API running: `API_URL=http://localhost:4000 npm run build -w apps/web`, then `npm run start -w apps/web -- -p 3100`. Open <http://localhost:3100>. (Next.js warns that `next start` doesn't go with `output: "standalone"`. That's fine for trying a build: a deployment runs the standalone server instead.) Chrome's DevTools → Application shows the manifest, the worker and its cache, and Network → Offline shows the offline page. Installing on a phone needs HTTPS, as the camera does (see Scanning).

### Web code layout

The app is split into modules, one per area, using Next.js route groups. A module owns its routes and its private `_actions`, `_components` and `_config`. Code moves to the shared folders only once a second module needs it, and ESLint stops modules from importing each other's private folders.

```
apps/web/
  proxy.ts                    signed-out page requests → /login (route protection only)
  next.config.ts              /api/* rewrite to API_URL, build id, security headers, standalone output
  vercel.json                 Vercel's build: packages/shared, then the web app
  app/
    layout.tsx, globals.css   font, metadata, providers; design tokens
    manifest.ts               the web app manifest; icon.svg and apple-icon.png sit beside it
    version.json/route.ts     the build this server runs (screens left open check it)
    (auth)/login/             sign-in (no tab bar)
    (home)/                   Home: Scan, quick actions, summary cards
    (stock)/stock/[id]/       Stock list and product detail
    (sales)/sales/            sales with filters and one-tap Paid
    (purchases)/  (shipments)/  (expenses)/  (more)/  (settings)/
      _actions/               the module's own requests and hooks: getSales.ts → getSales(), useSales()
      _components/            the module's own components
      _config/                the module's constants (filters, links)
  components/
    ui/                       shadcn/ui primitives (Base UI), no app logic
    shared/                   used by several modules: AppShell, TabBar, Money, sheets/, forms/, inputs/, scanner/, pwa/
  service/<area>/             requests and hooks used by several modules: createSale.ts → useCreateSale()
  hooks/                      useSheet, useIsOwner, useMediaQuery, useDebouncedValue, useCameraScanner, useInstallApp,
                              useTheme, useDisplayCurrency, useMoneyFormat
  lib/                        env, queryClient, queryKeys, shared types (ISheet…), app name and colours, small helpers
  utils/                      apiClient, amount parsing, form errors, product search, file download, Undo toast,
                              theme, devicePreference (choices kept on the device), moneyText (amounts in
                              both currencies), scanner/, pwa/
  public/                     sw.js, offline.html, icons/ (zxing/ is copied in by predev and prebuild)
  scripts/                    copyScannerWasm.ts, generateIcons.ts
```

### Adding a screen

1. Create the module: `app/(reports)/layout.tsx` wrapping its pages in `<AppShell>`, and `app/(reports)/reports/page.tsx`.
2. Put the page's content in `app/(reports)/_components/ReportsScreen.tsx`.
3. Add its data hooks to `app/(reports)/_actions/`, and their keys to `lib/queryKeys.ts`. Here is a read, from `app/(expenses)/_actions/getExpenses.ts`:

   ```ts
   export const getExpenses = (cursor: string | undefined, signal?: AbortSignal) =>
     apiClient.get<IExpenseView[], ICursorMeta>("/expenses", {
       query: { cursor, limit: 30 },
       signal,
     });

   export const useExpenses = () =>
     useInfiniteQuery({
       queryKey: QUERY_KEYS.expenses.list({}),
       queryFn: ({ pageParam, signal }) => getExpenses(pageParam, signal),
       initialPageParam: undefined as string | undefined,
       getNextPageParam: (lastPage) => lastPage.meta?.nextCursor ?? undefined,
     });
   ```

4. Link it from the tab bar (`components/shared/TabBar.tsx`) or from More (`app/(more)/_config/moreLinks.ts`).
5. If the new path is under More, add it to the More tab's `matches` so the tab stays highlighted.

### Adding a write or a form

- **A write** gets a file in `service/<area>/` when several modules use it, or in the module's `_actions/` otherwise. List every query it changes, and the toast and refresh happen on their own:

  ```ts
  export const createSale = (input: ICreateSaleFormValues) =>
    apiClient.post<ISaleView>("/sales", input);

  export const useCreateSale = () =>
    useMutation({
      mutationFn: createSale,
      meta: {
        invalidates: [QUERY_KEYS.sales.all, QUERY_KEYS.products.all, QUERY_KEYS.summary.all],
      },
    });
  ```

- **A delete** shows an Undo toast that calls the restore endpoint: `showUndoToast(message, () => restore.mutate(id))`. Give the delete mutation `meta: { successToast: false }`, and use `<DeleteButton>`, which needs a second tap.
- **A form in a sheet:** add the sheet's kind to `ISheet` in `lib/types.ts`, the form to `components/shared/forms/`, and a case to `describeSheet` in `components/shared/sheets/SheetHost.tsx`. Build the form from `FormField` and the inputs in `components/shared/inputs/`: `AmountInput` for money, `QuantityStepper`, `ChoiceChips`.
- **Formatting:** use `formatBdt`, `formatEur` and `formatShortDate` from `@stock-sales/shared` (৳1,20,000 · €6.50 · 14 Dec).

## Tests

`npm test` runs three suites:

- **Costing engine** (`packages/shared`): the spec's Examples A, B and C.
- **API** (`apps/api/test`): auth, business isolation, validation, undo and restore, staff permissions, the summary checked against the engine, lists and the Excel export.
- **Web unit tests** (`apps/web`, next to the code): amount parsing, product search and duplicate checks, the API client, the sign-in redirect guard, the scanner's rules (seen twice, cooldown, crops, camera errors), the install prompt and iPhone detection, the theme script, choices kept on the device, and amounts in both currencies.

The API tests need `npm run db:local:test -w apps/api` running. They migrate and wipe that database before each run, and refuse to start if `TEST_DATABASE_URL` is the same as `DATABASE_URL`.

### Manual checklist

Before a release, on a real iPhone and a real Android phone, with the app served over HTTPS:

- [ ] Install the app to the home screen: Install app on Android, Share → Add to Home Screen on iPhone. It opens full screen with the yellow icon.
- [ ] Turn on airplane mode and open the app: the offline page shows. Turn it off: the app loads by itself.
- [ ] Deploy a new version while the app is open in the background, then switch back to it: "New version available" shows, and Reload loads it.
- [ ] Scan a real product's barcode.
- [ ] Add stock.
- [ ] Sell.
- [ ] Mark the sale paid.
- [ ] Count stock.
- [ ] Download the Excel file.
- [ ] More → Display: Dark, then Light, then Auto while switching the phone's own dark mode. Close and reopen the app in Dark: no white flash.
- [ ] Every amount shows taka and euros. More → Display → Euro first puts euros first on Home, Stock, Sales and a product page. Purchases show euros first either way.

## Deploying

[DEPLOY.md](DEPLOY.md) has the steps for Vercel: two projects (the API and the web app) from this repository, each set up by its own `vercel.json`.

## Troubleshooting

- **"Could not migrate the test database. Is it running?"** Start `npm run db:local:test -w apps/api`.
- **"Invalid environment variables" at startup.** The message lists each bad variable. Usually `JWT_SECRET` is empty or short.
- **`prisma dev --detach` fails with "Port … is not available".** Run it in the foreground, as the scripts do.
- **npm warns that install scripts for `prisma`, `@prisma/engines` or `esbuild` weren't run.** That's safe to ignore: everything works without them.
- **The web app says "Can't reach the server".** The API isn't running, or `API_URL` in `apps/web/.env` points somewhere else. Restart `npm run dev` after changing it.
- **A production build on your computer shows old files.** Each build has its own service worker and cache, so build again rather than restarting. To start clean: DevTools → Application → Service workers → Unregister, and Storage → Clear site data. `npm run dev` removes the worker by itself.
- **No "Install app" anywhere.** Browsers offer installing only over HTTPS (or on `localhost`), and not once the app is installed. On an iPhone, use Safari: the steps are under More → Install app.
- **On a phone, the page shows but nothing works, and Sign in just shows the form again.** The page's JavaScript isn't running: the dev server only trusts `localhost` and this computer's own network addresses, as they were when it started. Restart `npm run dev` after joining another Wi-Fi. For an HTTPS tunnel, add the tunnel's host to `allowedDevOrigins` in `apps/web/next.config.ts`.
- **Signing in works but every page sends you back to `/login`.** The browser didn't keep the session cookie. With `NODE_ENV=production`, or unset, the cookie is `Secure`, so the site must be served over HTTPS (or set `COOKIE_SECURE=false` to try a production build on plain `http://`).

## Ideas for later

Out of scope for v1:

- FIFO costing.
- An offline queue for writes. v1 needs a connection to save.
- Reading shop receipts with OCR.
- Facebook and Messenger integration.
- Customer invoices.
- Multiple warehouses.
- More currencies than EUR and BDT.
- A Bangla translation of the UI.
