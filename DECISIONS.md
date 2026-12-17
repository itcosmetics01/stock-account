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

## Web app

- **Each area of the app is a route group (`app/(stock)/`, `app/(sales)/`…) that holds its own `_actions/`, `_components/` and `_config/`. Code used by more than one area moves to `components/shared/`, `service/`, `hooks/`, `lib/` or `utils/`:** that's the owner's Next.js module convention. ESLint (`no-restricted-imports`) stops one group from importing another's private folders.
- **Data goes through TanStack Query, the spec's choice, so a module's `_actions/` holds request functions and their `useX` hooks rather than server actions. Each write lists the query keys it changes in `meta.invalidates`, which does the job `revalidateTag` does elsewhere:** the browser calls the same-origin `/api` directly. The API stays the only backend, and optimistic updates and Undo stay simple.
- **Write toasts and cache refreshes run once, in the query client's `MutationCache`:** every write shows the API's message and refreshes what it changed, with no code repeated per form. A write opts out with `meta.successToast: false` when it shows its own Undo toast, or `meta.errorToast: false` (sign-in shows its error inline instead).
- **A 401 anywhere sends the browser to `/login?next=…` with a full page load:** no data from the old session stays in memory.
- **Reads retry only after a network failure or a 5xx, at most twice, and writes never retry:** a 4xx won't change on retry, and a repeated write could save twice.
- **Products are loaded once (`GET /products?includeArchived=true`) and searched and filtered in the browser:** the list isn't paginated, so the Stock screen, the product pickers and the scanner share one cached list and update as you type without a request.
- **Forms validate with the shared Zod schemas through `zodResolver`, and API field errors go back onto the same fields (`utils/formErrors.ts`):** a form accepts exactly what the API accepts.
- **The forms check a new product's name and barcode against the cached list before saving, using the API's rules:** Add stock may create an inline new shipment first, and a duplicate the API rejects would otherwise leave that shipment empty.
- **All forms open from one `SheetHost`, driven by a typed `ISheet` value (`openSheet({ kind: "sell", productId })`):** any screen, the scanner or another sheet can open any form. The sheet is a Base UI Drawer below 768 px wide and a Dialog above.
- **An open sheet belongs to the page it was opened on:** following a link out of a sheet ("Open product page") closes it instead of carrying it to the next screen.
- **shadcn/ui uses its Base UI style (`base-nova`), not Radix, and the drawer is Base UI's, not `vaul`:** one headless library for every primitive, and Base UI's drawer keeps inputs above the on-screen keyboard (`VirtualKeyboardProvider`).
- **The generated shadcn components were resized to the spec's minimums (44 px touch targets, 16 px inputs) and the unused ones deleted:** iOS zooms into inputs under 16 px.
- **Toast styles use Tailwind's important modifier (`text-base!`):** Sonner injects unlayered CSS that would otherwise override Tailwind's layered utilities. Without it toasts render at 13 px with a 36 px Undo button.
- **`cn()` is re-exported from shadcn's `cn` package, a compiled drop-in for `clsx` + `tailwind-merge` that the shadcn CLI installs:** it does the same join-and-merge, kept as generated.
- **Dark mode follows the system setting only (Tailwind's default `prefers-color-scheme` variant), with no theme switch and no `next-themes`:** that's what the spec asks for, and it needs no script before first paint.
- **Money inputs accept a decimal comma: "6,50" is 6.5, while "1,500" is 1500:** prices are typed in Italy, where the comma is the decimal separator. A comma followed by one or two digits is read as decimal, and anything else as thousands grouping.
- **The Sell form also offers "Other" next to bKash, Nagad, Rocket, COD and Bank:** the API's enum has it, for payments that fit none of the five.
- **Deleting a product is permanent and has no Undo. Archiving has the Undo:** the API only lets a product with no records be deleted, so archiving is the everyday way to hide one.
- **The sign-in error shows inline, above the button, rather than as a toast:** it stays visible while the password is corrected, and it's announced (`role="alert"`).
- **The Excel export is fetched and saved from a blob, rather than by linking to `/api/export.xlsx`:** the button can show progress, success and readable errors (such as 403 for staff), and the file name comes from `Content-Disposition`.
- **`proxy.ts` only checks that the session cookie exists:** the web app can't verify the JWT and doesn't need to. The API is the real gate, and an invalid cookie gets a 401 that sends the user to `/login`.
- **`SESSION_COOKIE_NAME` lives in `packages/shared`, which is marked `"sideEffects": false`:** `proxy.ts` and the API use the same name, and bundles keep only the helpers they import.
- **`API_URL` is read at build time and compiled into the rewrite, so rebuild after changing it. `lib/env.ts` requires it in production builds but lets `next typegen` (part of `npm run typecheck`) run without it:** Next loads the config in production mode for typegen too.
- **`next.config.ts` imports `./lib/env.ts` with its extension (`allowImportingTsExtensions`):** Node loads the config as native TypeScript, and that needs explicit extensions.
- **There's no Content-Security-Policy yet. The other headers are set (`nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, and a `Permissions-Policy` that allows only the camera):** a CSP for Next's inline scripts needs per-request nonces, which makes every page dynamic. Revisit in phase 8.
- **`eslint-config-next` isn't used:** it doesn't support ESLint 10 yet, so the root flat config adds `@next/eslint-plugin-next` (Core Web Vitals rules), `eslint-plugin-react-hooks` and `@tanstack/eslint-plugin-query` directly.
- **`next dev` is told not to write `AGENTS.md` (`agentRules: false`, `experimental.agentUpgrade: false`):** it's a generated file for AI coding tools and has no place in the repo.
- **The API keeps idle connections open for 65 s (`keepAliveTimeout`):** Next's rewrite proxy reuses idle connections for up to 5 s, the same as Node's default server timeout. That race made some proxied requests fail with ECONNRESET, which showed as a 500.
- **TanStack Query Devtools only show in development, and only with `NEXT_PUBLIC_QUERY_DEVTOOLS=true` in `apps/web/.env`:** their floating button covered header actions and the scanner's close button.
- **Web unit tests (Vitest) sit next to the code they test, and the screens are checked by hand:** the tests cover the pure logic (amount parsing, product search, duplicate checks, the API client, the sign-in redirect guard, the scanner's rules, the install prompt, iPhone detection), and the README's manual checklist covers the rest.
- **`allowedDevOrigins` lists this computer's own IPv4 addresses, read when `next dev` starts:** Next.js 16 refuses its dev connection (`/_next/hmr`) from any host but `localhost`, so a phone that opened `http://192.168.x.x:3000` got the page, but React never started. Only this computer's addresses are added, so pages from other sites are still refused.
- **The sign-in form has `method="post"`:** if Sign in is tapped before React starts, the browser sends the form itself. Without a method that was a GET, which put the email and password in the address bar, the history and the dev server's log. A POST to `/login` just shows the form again.
- **The theme, and which currency comes first, are chosen under More → Display and kept per device (localStorage), not per user or business:** they're about how one phone looks, they need no API change, and the theme must be known before the page paints, before any request.
- **Dark mode is a `dark` class on `<html>` (Tailwind `@custom-variant dark`), set by an inline script in `<head>` before the first paint:** the system media query alone couldn't be overridden by a choice. Auto (the default) still follows the device, also while the app is open. A Content-Security-Policy added later must allow this script by hash or nonce. `<html>` has `suppressHydrationWarning` because the script changes it before React starts.
- **Transitions are paused for one tick while the theme switches:** otherwise chips and buttons with colour transitions faded slowly while everything else changed at once, and the chosen chip briefly looked unchosen.
- **Every amount shows in both taka and euros, and More → Display only picks which comes first:** the owner buys in euros and sells in taka, and asked to see both. The choice applies to amounts kept in taka (prices, sales, costs, profit). Amounts kept in euros (purchase prices, shipping, euro expenses) always show euros first, because that's what was paid and typed. Forms stay in taka because prices are typed in taka, and the Excel export is unchanged.
- **A purchase, shipment or euro expense converts at its own rate, and everything else at the current rate in Settings:** changing the rate must not change past costs, so a purchase keeps showing what it cost in both currencies. Sales keep no rate of their own, so sales, products and Home use the rate in Settings and change when it changes. Home says which rate it used.

## Scanner

- **The polyfill's `.wasm` is copied from `node_modules` into `public/zxing/` before `dev` and `build` (`apps/web/scripts/copyScannerWasm.ts`), and is git-ignored:** it always matches the installed `barcode-detector`, and the repo carries no 1 MB binary. It's requested as `/zxing/zxing_reader.wasm?v=<zxing-wasm version>`, so a cached old copy is never paired with newer code.
- **The native `BarcodeDetector` is used only if it reads all eight formats, otherwise the polyfill:** a detector that can't read one of them (UPC-A, say) would silently miss those products.
- **The polyfill is loaded with a dynamic `import()` the first time a scanner opens:** phones with a native detector never download it, and the app's first load stays small.
- **"Seen twice" means two reads in a row of the same value, at most 1 s apart. Frames where nothing was read don't break the streak:** a moving phone often has blurry frames between two good ones, and requiring back-to-back frames would make scanning feel slow.
- **The live decoder reads the middle 80% × 60% of the frame, scaled down to 960 px at most:** that's a bit larger than the aiming frame, so aiming needn't be exact, and small enough for 8 decodes a second on a phone.
- **A photo gets crops of 60%, 30%, 85% and 100%, each upright and turned 90°, and a code must be read by two of them:** the spec's three crops plus the whole photo, for a barcode that fills the picture.
- **The camera logic is a plain class (`utils/scanner/CameraScanner.ts`) that `useCameraScanner` subscribes to with `useSyncExternalStore`:** the stream, the scan loop, the torch and the cancelling of stale runs stay out of React's render cycle, and no effect sets state synchronously (a React Compiler lint rule).
- **The camera starts again by itself when the page becomes visible:** after allowing the camera in Settings and coming back, scanning just works.
- **Stocktake counts a code at most once every 1.5 s, timed from its last count rather than its last sighting:** identical items (12 jars with one barcode) can be scanned one after another. An item held in view counts again after 1.5 s, which the beep makes obvious and the − button corrects.
- **In stocktake, a product brought down to 0 leaves the tally, and only the products in the tally are applied:** an item you don't have can't be scanned, so 0 means "not this one", and products you didn't scan keep their stock.
- **Closing stocktake with counts that weren't applied needs a second tap ("Tap again to discard"):** the spec rules out `confirm()`, and one stray tap shouldn't lose a shelf of counting.
- **The beep is unlocked when a scanner opens and is best-effort:** browsers allow sound only after a tap, and iPhones only close to one. If sound stays locked the scan still works, silently, and phones that can vibrate still do.
- **The product forms' barcode fields have a Scan button too:** the spec only puts scanning in the product picker, but typing 13 digits is slow and error-prone.
- **The scanner screen is always dark, in light mode too:** a camera picture reads best on black, and yellow stays reserved for the Scan button.

## PWA

- **The service worker is registered as `/sw.js?v=<build id>` and reads its version from its own URL, instead of a version constant bumped by hand:** every build gets a new worker and fresh caches without anyone remembering to bump anything, and `public/sw.js` stays a plain hand-written file with no build step. The id is `BUILD_ID` when the build command sets it, otherwise one is made per build in `next.config.ts`, which also makes it Next's build id.
- **The generated id is put in `process.env` (`NEXT_PUBLIC_BUILD_ID`) rather than the `env` config option:** Next inlines `NEXT_PUBLIC_` variables from there (`env` is marked legacy), and its build workers load the config again and inherit the variable, so one build can't end up with two ids.
- **One cache per build (`stock-sales-<build id>`), deleted when the next build's worker takes over. Static files are cache-first, and only complete 200 answers from this origin are kept:** `/_next/static` URLs change with their content, and files with fixed names (icons, the manifest, the offline page) can't outlive their build.
- **Page loads are network-first, no page is ever cached, and the only fallback is `offline.html`:** every screen needs live data from `/api`, which is never cached, so a cached screen could only show errors. The offline page says so and reloads by itself when the connection comes back. Navigation preload is on, so going through the worker costs no time.
- **`offline.html` is self-contained (inline styles, system fonts, the app's colours copied in):** anything it linked to might not be cached.
- **A new worker waits until the page sends `SKIP_WAITING`. A page that is already the new build hands over at once and shows nothing. Only a page of an older build shows "New version available, Reload":** pages come from the network, so the first page load after a deploy is already current, and a prompt there would reload into the same version. The prompt is for a screen left open across a deploy.
- **Open pages ask `/version.json` which build the server runs when they return to the foreground (at most once a minute) and every 30 minutes, then install that build's worker:** the browser's own update check re-fetches the old script URL, which can't show a new build because the URL changes with the build. If another tab already put the new worker in charge, the older page offers the reload all the same.
- **After Reload, if the new worker hasn't taken over within 3 s, the page reloads anyway:** the button always does something, and the reloaded page finishes the hand-over.
- **`/sw.js` is served with `Cache-Control: no-cache, no-store, must-revalidate` and `Content-Security-Policy: default-src 'self'`, and registered with `updateViaCache: "none"`:** that follows the Next.js PWA guide. The browser always fetches the worker fresh, and the worker can only talk to this origin.
- **In development the app unregisters any service worker on its origin and deletes its caches:** a production build tried on the same port would otherwise keep serving its old files to `next dev`.
- **`beforeinstallprompt` is caught by a module that `Providers` imports, so it listens before React renders, and the app calls `preventDefault()`:** the event fires once per page load, possibly on the sign-in page and before hydration. The app shows its own Install app button instead of the browser's banner.
- **Chrome, Edge and Samsung Internet get an "Install the app" card on Home and an Install app row on More. The card's "Not now" is remembered on the device (localStorage):** the card is easy to find and easy to dismiss for good, and the More row stays until the app is installed.
- **On iPhone and iPad, the Add to Home Screen steps open by themselves once, on the first signed-in screen, and again from More → Install app. They show only in Safari, not in Chrome, Firefox or in-app browsers on iOS. iPads are recognised by their Mac user agent plus a touch screen:** the spec asks for iOS Safari. Other iOS browsers have their own menus, and in-app browsers can't add to the Home Screen.
- **The icons are drawn by `apps/web/scripts/generateIcons.ts` (a small PNG encoder on `node:zlib`, no image library) and committed:** they're tiny, and the build doesn't depend on an image tool. The maskable icon keeps the bars well inside Android's 80% safe zone.
- **The 180 px Apple icon and the SVG favicon use Next's `app/apple-icon.png` and `app/icon.svg` file conventions. The manifest has `id: "/"` and white theme and background colours:** a manifest can only have one theme colour, and the per-scheme `<meta name="theme-color">` tags already handle dark mode.
- **The app's name, description and theme colours are constants in `lib/appMetadata.ts`, shared by the layout's metadata and the manifest:** `offline.html` can't import them, so it repeats them, and both files say so.

## Deployment (Vercel)

- **Two Vercel projects from one repository, Root Directory `apps/api` and `apps/web`, each with a `vercel.json` that sets its build:** the owner chose Vercel, and the shared package and Prisma client aren't in git, so each build starts at the repository root and makes them first.
- **`DEPLOY.md` covers Vercel only, plus a short note for other hosts:** the owner chose Vercel, and the code stays host-agnostic (`npm run build`, `npm start`, `PORT`, `/api/health`).
- **Vercel serves the API from the compiled `dist/app.js` (`outputDirectory: "dist"`):** otherwise its Express preset picks `src/app.ts` and compiles it with its own TypeScript settings, which fail on helmet's types. This way Vercel runs exactly what `npm run build` makes. `app.ts` default-exports the app and `server.ts` listens with it.
- **Migrations run in the API's build, on production deploys only (`VERCEL_ENV=production`):** the spec asks for `prisma migrate deploy` as a build step, and a branch preview must never change the production schema.
- **An unset `NODE_ENV` means `production` in the API, and Vercel never sets it:** as a project variable it breaks `next build` (`development`) or makes npm skip the build tools (`production`). A host that forgets it still gets Secure cookies and no CORS. `.env.example` sets `development` for local work.
- **The API gives Prisma its own `pg.Pool`, registered with `attachDatabasePool` from `@vercel/functions`:** Vercel pauses idle instances, and a paused pool can't close its idle connections. Off Vercel the call does nothing, and `disposeExternalPool` keeps `$disconnect()` closing the pool.
- **`DATABASE_URL` is Prisma Postgres's direct connection, not the pooled one:** Prisma recommends the direct connection for migrations, and a small team stays far below its connection limit.
- **`.vercelignore` repeats `.gitignore`'s secret and generated entries:** the Vercel CLI uploads from a computer and doesn't read `.gitignore`, so without it `vercel deploy` would upload the `.env` files.
- **Both apps pin Node `24.x` in `engines`:** Vercel otherwise builds and runs on its newest default. This matches `.nvmrc`.

## Dependencies

- **`npm audit` reports 11 issues (5 high) and they stay unfixed for now.** They come from exceljs 4.4.0 (unzipper, archiver, uuid, glob) and the Prisma CLI (effect). The code paths aren't used: the API only writes workbooks, unzipper is only used by ExcelJS's streaming reader, and `effect` only parses our own `prisma.config.ts` at CLI time. npm's suggested fixes are major downgrades (exceljs 1.7, prisma 6), so they're not applied. Check again when exceljs or Prisma 7 ships an update.
