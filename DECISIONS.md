# Decisions

Choices that `BUILD_PROMPT.md` leaves open, each with one line on why.

## Repository and tooling

- **The repo root is the monorepo root** (no nested `stock-sales/` folder): the git repository already lives here, and an extra level adds nothing.
- **TypeScript 6.0.3, ESM everywhere, `NodeNext` resolution:** the newest TypeScript that typescript-eslint 8 supports; Node 24 runs ESM natively.
- **`packages/shared` is used from its built `dist/`,** built by a `codegen` step that runs before `dev`, `typecheck`, `lint` and `test`: the compiled API then runs on plain Node with no TypeScript loader.
- **The Prisma client is generated into `apps/api/src/generated/prisma` and git-ignored:** Prisma 7's `prisma-client` generator wants an explicit output, and `codegen`/`build` regenerate it.
- **ESLint uses typescript-eslint's `recommendedTypeChecked`:** type-aware rules catch floating promises and `any` leaking out of Express handlers.
- **npm's prompts to approve install scripts for `prisma`, `@prisma/engines` and `esbuild` are left unapproved:** Prisma 7's query compiler, tsx and Vitest all work without them.

## Local databases and tests

- **Two `prisma dev` instances on fixed ports:** dev on 51233–51235 and tests on 51243–51245, so `.env` never changes and other projects' `prisma dev` instances don't clash.
- **`prisma dev` runs in the foreground, without `--detach`:** on this machine the detached daemon failed every time with "Port … is not available".
- **API tests use their own database and refuse to run if it is the dev database:** the global setup wipes it before every run.
- **API test files run one at a time (`fileParallelism: false`):** the local `prisma dev` database is single-user (PGlite), so parallel files would only queue.
- **Each test suite signs in to a brand-new business instead of resetting tables between tests:** suites stay independent, and every test also checks that scoping holds with many businesses in one database.

## Data model

- **IDs are UUID v7 (`@default(uuid(7)) @db.Uuid`):** they are time-ordered, so indexes stay compact and cursor paging has a stable order.
- **Product `DELETE` also counts deleted purchases, sales and counts when it checks for records (409):** those can still be restored and would otherwise point at nothing.
- **Shipment codes `S1`, `S2`… are generated when left empty, counting deleted shipments too:** a code is never reused, so restoring a shipment can't clash.
- **A purchase can't be restored while its shipment is deleted (409):** restoring it quietly would change the other purchases' landed costs.
- **Selling more than is in stock is allowed.** Stock goes negative and shows as "out": real sales often get entered before the stock, and blocking them would lose data.
- **The demo seed refuses to run when `NODE_ENV=production` and skips itself if the demo user exists:** it can never touch a live database or duplicate data.
- **`user:create` also accepts `--business-id` and `--role`:** the same script can add a second owner or a staff account to an existing business.

## API shape

- **Success responses are `{ success: true, message, data, meta? }`. Errors are `{ success: false, error: { code, message, fields? } }`:** the spec's error shape is kept as is, `success`/`message` follow the frontend convention, and `fields` gives a message for each invalid field.
- **Validation `fields` keys:** body paths as they are (`newProduct.name`), query and route params with a prefix (`query.limit`, `params.id`), and unknown keys get "Unknown field". Forms can map body errors straight onto their inputs.
- **Money goes in as major units with explicit names (`unitPriceEur: 6.5`, `sellPriceBdt: 1500`) and comes out as minor units (`…EurCents`, `…BdtPoisha`):** forms send what people type, and responses match the database and the engine with no float drift.
- **The API rounds once, at the boundary (`roundMinor`). Only `/summary` also returns formatted `display` strings:** the dashboard is the one screen that only shows numbers. Other screens format with the shared helpers.
- **Each module has route, validation, controller, service, mapper and interface files:** mappers keep row-to-view conversion out of services and let the export reuse it.
- **Body and query schemas live in `packages/shared`. Route-param schemas live in the API:** the web forms validate with the same schemas, while params are only the API's concern.
- **Express 5's built-in async error handling, with no `catchAsync` wrapper:** Express 5 passes rejected promises to the error handler itself.
- **Controllers are typed with `IValidatedRequest<typeof XValidation.route>`, and the middleware is typed loosely:** Express's types can't show that a middleware changes the request's types.
- **Endpoints beyond the spec's table:** `GET /shipments/next-code` (prefills the form), `POST /stock/count/batch` (stocktake mode), `POST /stock/adjustments` (damaged, gift, lost), `DELETE /stock/adjustments/:id` (restoring an adjustment needs a way to delete it), and owner-only `/users` CRUD (staff accounts have to come from somewhere).
- **`/summary` and `/export.xlsx` also accept `?preset=this_month|last_month|this_year|all_time`. With no period they use this month:** the dashboard's period buttons map to presets. The export's Stock sheet always shows current stock.
- **Product filters are `all`, `low`, `out` and `low_or_out`, plus `includeArchived`:** the Stock screen's "needs attention" view needs low and out together.
- **The product list isn't paginated:** filtering on computed stock needs the whole list, and a few hundred products is one small response.
- **`/auth/me` returns the business settings (name, rate, low-stock threshold) to every role:** staff forms need the rate, even though `GET /settings` is owner-only.

## Security

- **STAFF can also create and edit products, shipments and expenses.** The spec's list of what staff can't do is enforced (delete, change settings, export, manage users), and restore is owner-only too: adding stock creates products and may need a shipment, and none of these actions destroys data.
- **Login limits are 5 failed attempts a minute per IP and email pair, plus 20 a minute per IP:** the pair limit is the spec's rule, and the per-IP limit stops one address from cycling through emails.
- **Rate limits use express-rate-limit's in-memory store:** fine for one API instance. Running several would need a shared store (Redis).
- **The session JWT holds only the user id. The user and role are reloaded on every request:** removing a user or changing a role takes effect immediately.
- **The session slides forward by reissuing the cookie once the token is a day old, not on every request:** the 30 days still slide, without a `Set-Cookie` on every response.
- **`COOKIE_SECURE` defaults to true only when `NODE_ENV=production`:** sign-in then works over `http://localhost` in every browser, including Safari.
- **An unknown email still costs one bcrypt comparison (against a dummy hash):** the response time doesn't reveal which emails have accounts.
- **Passwords are 8 characters to 72 bytes:** bcrypt ignores anything past 72 bytes.
- **Signed-out requests to unknown `/api/*` paths get 401, not 404:** anonymous callers can't probe which routes exist.
- **JSON bodies are capped at 200 kB:** the largest real request (a 500-item stocktake) is far smaller.
- **`/api` responses are `Cache-Control: no-store` with ETags off:** responses are per-user and must never come from a shared or browser cache.
- **Request logs hold method, path without the query string, status, duration and request id:** search terms in query strings can contain customer names and phone numbers. Cookies and passwords are redacted as well.

## Calculations

- **"Today" and the period presets use Europe/Rome everywhere,** not only for purchase dates as the spec says: one business calendar keeps the dashboard, defaults and export consistent.
- **The dashboard's unpaid and to-deliver figures are current totals, not limited to the period:** they are a to-do list, and an order from last month is still owed.
- **Gross profit includes only sales with a known cost. The summary reports `salesMissingCost` and its revenue separately:** counting unknown costs as 0 would overstate profit.
- **Stock value counts only products with stock on hand:** negative stock has no value.
- **Cash spent is dated by purchase date (goods), shipment sent date (shipping and customs) and expense date:** that's when the money left.
- **Every figure is computed by loading the business's records and running the engine on each request:** a few milliseconds at the expected hundreds to thousands of rows. Move to SQL aggregates, or to per-product stats updated on write, once a business passes about 20,000 sales or `/summary` takes over 200 ms. `LedgerService.load` is the one place to change.

## Excel export

- **৳ columns use standard thousands grouping (`#,##0`), not Indian lakh grouping:** Excel number formats can't group digits in twos reliably across locales.
- **Amounts are written as numbers in taka or euros with a number format, not as text:** cells stay summable and sortable.

## Dependencies

- **`npm audit` reports 11 issues (5 high) and they stay unfixed for now.** They come from exceljs 4.4.0 (unzipper, archiver, uuid, glob) and the Prisma CLI (effect). The code paths aren't used: the API only writes workbooks, unzipper is only used by ExcelJS's streaming reader, and `effect` only parses our own `prisma.config.ts` at CLI time. npm's suggested fixes are major downgrades (exceljs 1.7, prisma 6), so they're not applied. Check again when exceljs or Prisma 7 ships an update.
