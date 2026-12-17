# Build "Stock & Sales": a stock, sales and profit web app (Italy → Bangladesh reseller)

You are Claude Code, building a production app for me. I'm a full-stack developer (TypeScript, React, Node), so write clean, idiomatic, well-structured code I can maintain myself. Read this whole file before you start.

---

## 0. How to work

1. **Plan first.** Before writing code, create `PLAN.md` with the architecture, folder layout, data model and the phases below. Then start building. Don't wait for my approval unless something under "Open questions" blocks you.
2. **Check versions and docs. Don't rely on memory.** Next.js 16, Prisma ORM 7, Express 5, Tailwind 4 and Zod 4 all changed their APIs recently. Run `npm view <pkg> version` before installing anything, and read the current official docs for anything you're not sure about.
3. **Pin these versions exactly.** Some `latest` tags point at releases we must NOT use:
   - `npm install prisma` currently installs **Prisma 8 (a release candidate)**. Install `prisma@7`, `@prisma/client@7` and `@prisma/adapter-pg@7` explicitly. We use **Prisma ORM 7**.
   - `typescript@latest` is **7.x**, and `typescript-eslint` doesn't support it yet. Use **TypeScript `~6.0`** (or the newest version that `typescript-eslint` supports).
4. **Work in phases** (section 13). At the end of each phase, typecheck, lint and test, fix every error, then commit with a clear message.
5. **Record decisions.** Note any choice you make that isn't specified here in `DECISIONS.md`, with one line on why.
6. **Ask only when blocked.** Ask me only if a decision can't be undone or really could go either way. Otherwise pick a sensible default and record it.
7. **No secrets in git.** Provide `.env.example` files only.

---

## 1. The business (context)

- I buy products in **Italy** (perfumes, cosmetics, chocolates, shoes, clothes and so on) and sell them in **Bangladesh** through a **Facebook page**.
- Goods travel to Bangladesh in **shipments** (courier, someone's luggage, cargo or post). Each shipment has a shipping cost in **euros** and customs or local costs in **taka**.
- I pay in **EUR** and sell in **BDT (৳)**. The euro-to-taka rate changes over time.
- Customers pay by **bKash, Nagad, Rocket, cash on delivery or bank transfer**. Many orders are unpaid until delivery.
- I'm usually on my **phone**. The app must be fast and thumb-friendly, and work as an **installable home-screen app (PWA)**.
- The headline feature is **scanning product barcodes with the phone's live camera** to find a product, add stock, sell it or count it.

Core questions the app must answer at a glance:
- **Stock:** how many of each product I have left, and which are low or out.
- **Costs:** what each item really cost me in taka once shipping and customs are included (its "landed cost").
- **Profit:** my profit per sale, per product, and overall after expenses.
- **Unpaid orders:** who still owes me money and which orders aren't delivered yet.

---

## 2. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Monorepo | npm workspaces | `apps/web`, `apps/api`, `packages/shared` |
| Runtime | Node.js 24 LTS | ESM everywhere (`"type": "module"`) |
| Language | TypeScript ~6.0, `strict: true` | No `any` without a comment explaining why |
| Frontend | **Next.js 16** (App Router), React 19 | `output: "standalone"`. Next 16 renamed `middleware.ts` to `proxy.ts`: check the docs |
| Styling | Tailwind CSS 4 | CSS-first config (`@import "tailwindcss"`) |
| Data fetching | TanStack Query 5 | Optimistic updates for quick actions |
| Forms | react-hook-form + Zod resolver | The same Zod schemas as the API, from `packages/shared` |
| Backend | **Express 5 + TypeScript** | `tsx watch` in dev, `tsc` build, `node dist/server.js` in prod |
| Validation | Zod 4 | Validate every request body, query and param |
| ORM | **Prisma ORM 7** (pinned, see 0.3) | New `prisma-client` generator, `prisma.config.ts`, driver adapter `@prisma/adapter-pg` |
| Database | **Prisma Postgres** | Free plan. Use `npx prisma dev` (local Prisma Postgres) or Docker Postgres for local dev |
| Auth | Email + password, JWT in an httpOnly cookie | `bcryptjs` (pure JS, portable) and `jose` |
| Barcode | Native `BarcodeDetector`, falling back to the `barcode-detector` npm polyfill (zxing-wasm) | Self-host the `.wasm` file (section 8) |
| Excel export | `exceljs` on the API | |
| Tests | Vitest, Supertest (API), optional Playwright for e2e | |
| Lint/format | ESLint (flat config) + typescript-eslint, Prettier | |
| Logging | pino | No personal data in logs |

### Prisma 7 specifics (follow the current docs, these are the key changes)

- **`prisma.config.ts`:** the datasource URL lives here (`datasource: { url: env("DATABASE_URL") }`), not in `schema.prisma`. Load env with `import "dotenv/config"`. Set the seed command here too (`migrations.seed: "tsx prisma/seed.ts"`).
- **Generator:** `generator client { provider = "prisma-client"; output = "../src/generated/prisma" }`. Import `PrismaClient` from that generated path, not from `@prisma/client`.
- **Driver adapter:** a driver adapter is required: `new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })`. Export one shared client instance.
- **Connection string:** use Prisma Postgres's **direct TCP connection string** (`postgres://…`) with `@prisma/adapter-pg`.
- **Removed in 7:** client middleware (`$use`) is gone, so use Client Extensions if you need hooks.

---

## 3. Architecture

```
stock-sales/
├─ apps/
│  ├─ web/            Next.js 16 PWA (UI only; talks to the API via /api)
│  └─ api/            Express 5 REST API + Prisma 7
│     └─ prisma/      schema.prisma, migrations/, seed.ts
├─ packages/
│  └─ shared/         Zod schemas, TS types, enums, costing engine (pure functions), money/format helpers
├─ PLAN.md  DECISIONS.md  DEPLOY.md  README.md
└─ package.json       workspaces + root scripts: dev, build, lint, typecheck, test
```

- **Same origin, so cookies work on iPhone.** The browser only ever calls `https://<web-domain>/api/...`. Next.js `rewrites()` proxies `/api/:path*` to `API_URL`, so the auth cookie stays first-party. Safari blocks third-party cookies, so don't make the browser call the API's domain directly.
- **Data scoping:** every record belongs to a `Business`. Users belong to a business, and every query is scoped by `businessId` taken from the session, never from the request body. Write one helper and use it everywhere.
- **Calculations:** derived numbers (stock, landed cost, profit) are **computed, not stored**, by the pure costing engine in `packages/shared`. The API loads a business's data and runs the engine. Data volumes are small (hundreds to a few thousand rows). Note in DECISIONS.md where we'd move to SQL aggregates if it grows.

---

## 4. Data model (Prisma)

Store money as **integers in minor units** (`…EurCents`, `…BdtPoisha`, where ৳1 = 100 poisha) and exchange rates as `Decimal(10,4)` (taka per €1). Use `@db.Date` for business dates (purchase, sale and so on) and `DateTime` for timestamps. Give every model `createdAt`/`updatedAt`. Records that can be undone get `deletedAt DateTime?` (soft delete).

```prisma
enum Role           { OWNER STAFF }
enum PaymentStatus  { PAID PENDING }
enum DeliveryStatus { PENDING DELIVERED RETURNED }
enum PaymentMethod  { BKASH NAGAD ROCKET CASH_ON_DELIVERY BANK OTHER }
enum ShipmentMethod { COURIER LUGGAGE CARGO POST }
enum ShipmentStatus { PREPARING IN_TRANSIT ARRIVED }
enum ExpenseType    { FACEBOOK_ADS PACKAGING LOCAL_DELIVERY OTHER }
enum Currency       { EUR BDT }

model Business  { id, name, eurToBdt Decimal(10,4) default 142, lowStockThreshold Int default 2, users, products, ... }
model User      { id, businessId, email @unique, name, passwordHash, role Role default OWNER, lastLoginAt? }
model Product   { id, businessId, name, barcode String?, category String?, sellPriceBdtPoisha Int?, notes?, archivedAt?
                  @@unique([businessId, barcode]) }          // Postgres allows many NULL barcodes
model Shipment  { id, businessId, code String /* "S1" */, sentOn Date, method, status,
                  shippingEurCents Int default 0, customsBdtPoisha Int default 0, eurToBdt Decimal(10,4), notes?, deletedAt?
                  @@unique([businessId, code]) }
model Purchase  { id, businessId, productId, shipmentId?, quantity Int, unitPriceEurCents Int? /* null = price unknown yet */,
                  eurToBdt Decimal(10,4), shop String?, purchasedOn Date, notes?, deletedAt? }
model Sale      { id, businessId, productId, quantity Int, unitPriceBdtPoisha Int, customerName String?, customerPhone String?,
                  paymentStatus default PENDING, paymentMethod?, deliveryStatus default PENDING, soldOn Date, notes?, deletedAt? }
model StockAdjustment { id, businessId, productId, delta Int, reason String /* "Stock count" | "Damaged" | "Gift" ... */,
                  adjustedOn Date, deletedAt? }
model Expense   { id, businessId, type, amountMinor Int, currency, eurToBdt Decimal(10,4)? /* required when EUR */,
                  spentOn Date, notes?, deletedAt? }
```

- **Rate per record:** each purchase, shipment and euro expense stores the rate in force when it was entered. The default is the business's current rate, and the user can edit it. Changing the rate in Settings must **not** change past costs.
- **Indexes:** add sensible ones (e.g. `[businessId, soldOn]`, `[businessId, productId]`).
- **Unique names:** product names must be unique per business, ignoring case. Enforce this in the service layer with a friendly error.

---

## 5. Business rules: the costing engine (`packages/shared/src/costing.ts`)

Write pure, fully typed functions that take plain arrays and return computed views. Exclude soft-deleted records everywhere.

1. **Shipment allocation, by value.** For each shipment:
   - `goodsEur` = Σ(qty × unit price) of its purchases that have a price.
   - `shippingShare` = shippingEur / goodsEur.
   - `customsPerEurBdt` = customsBdt / goodsEur.
   - If `goodsEur` is 0, both are 0.
2. **Landed unit cost of a purchase (BDT):**
   `unitEur × purchase.eurToBdt + unitEur × shippingShare × shipment.eurToBdt + unitEur × customsPerEurBdt`.
   With no shipment, it's just `unitEur × purchase.eurToBdt`. With no price, the cost is unknown: flag it in the UI ("add the price to see profit").
3. **Product:**
   - `purchased` = Σ purchase qty.
   - `sold` = Σ sale qty where delivery ≠ RETURNED.
   - `adjusted` = Σ adjustment delta.
   - `inStock` = purchased − sold + adjusted.
   - `avgCost` = Σ(landed unit × qty) / Σ(qty of priced purchases). This is a weighted average cost.
   - `stockValue` = max(inStock, 0) × avgCost.
   - `margin` = sellPrice − avgCost.
   - It's `low` when 0 < inStock ≤ threshold and `out` when inStock ≤ 0.
4. **Sale:**
   - `revenue` = 0 if RETURNED, else qty × unit price.
   - `cogs` = 0 if RETURNED, else qty × product.avgCost.
   - `profit` = revenue − cogs. Profit is `null` when avgCost is unknown, and the UI shows how many sales are missing a cost.
5. **Expense in BDT:** amount × eurToBdt if EUR, else the amount.
6. **Summary for a period** (`from`/`to`, default "this month", with presets for this month, last month, this year and all time):
   - revenue, cogs, gross profit, expenses, **net profit** = gross profit − expenses;
   - **unpaid** = Σ revenue of PENDING-payment sales (not returned), with a count;
   - **to deliver** count;
   - items in stock and stock value, both "now";
   - **cash spent** = goods + shipping (at their rates) + customs + expenses in the period.
7. **Count stock:** the user enters the counted quantity, the server computes `delta = counted − current inStock` and stores a StockAdjustment. Do nothing if the delta is 0.
8. **Rounding:** compute in floating point from integer inputs, and round only for display (৳ to whole taka, € to cents). The API returns minor units plus pre-formatted strings where that helps.

---

## 6. API (Express 5, all under `/api`)

- **Errors:** errors are `{ "error": { "code": "...", "message": "..." } }`. A record from another business returns **404**, never 403, so we don't leak that it exists.
- **Lists:** support `?q=`, `?from&to`, `?limit&cursor` where useful.

| Area | Endpoints |
|---|---|
| Health | `GET /api/health` |
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Settings | `GET /settings`, `PATCH /settings` (rate, low-stock threshold, business name); OWNER only |
| Products | `GET /products?q=&filter=low|out`, `GET /products/:id` (with computed stats and the last 20 history events), `GET /products/by-barcode/:code` (404 if unknown), `POST`, `PATCH`, `DELETE` (409 if it has records; offer archive instead) |
| Purchases | CRUD, `POST /purchases` may include `newProduct {name, barcode?, category?, sellPriceBdt?}` to create both in one transaction |
| Shipments | CRUD; `GET` includes goods value, shipping %, item count; `DELETE` returns 409 while purchases reference it |
| Sales | CRUD (also accepts `newProduct`), `PATCH /sales/:id/status` for quick Paid/Delivered/Returned |
| Stock | `POST /stock/count {productId, counted}`, `GET /stock/adjustments` |
| Expenses | CRUD |
| Undo | `POST /:resource/:id/restore` for soft-deleted purchases, sales, shipments, expenses and adjustments |
| Dashboard | `GET /summary?from&to` |
| Export | `GET /export.xlsx?from&to`: workbook with sheets Summary, Stock, Sales, Purchases, Shipments, Expenses; formatted headers, ৳/€ number formats, frozen header row |

- **STAFF role:** can create and edit purchases, sales and counts. Can't delete, change settings, export or manage users.
- **First user:** created with a CLI script: `npm run user:create -w apps/api -- --email me@x.com --name "Anisul" --business "My shop"`. It prompts for the password. **No public sign-up page.**

---

## 7. Frontend (Next.js 16, mobile-first)

**Look and feel.** Keep this design, from my prototype:
- Font: **Hanken Grotesk**.
- Colours: white background, near-black text (#111110), concrete grey panels (#d8d8d4), and **safety yellow #ffe600 used only on the Scan button**.
- Dark mode: background #1a1a19, same idea.
- Big type for key numbers.

Follow the system light/dark setting. Every touch target is ≥ 44px and inputs are 16px, so iOS doesn't zoom in.

**Navigation:** a bottom tab bar with **Home · Stock · Sales · More** (More holds Purchases, Shipments, Expenses, Settings, Export).

**Screens**

- **Home.** A large yellow **Scan barcode** button. Quick actions: **Add stock · Sell · Count · New product**, plus "+ Shipment" and "+ Expense". Summary cards for the selected period: Net profit (largest), Sales, Customers owe you, Items in stock, Stock value, Cash spent. Show a note when sales are missing costs.
- **Stock.** Search by name, barcode or category, with an "Low or out" filter. Each row shows name, category, cost, selling price, profit per item, and the stock number large, with Low/Out badges.
- **Product detail.** Big in-stock number. Cost each, sells for, profit each, bought, sold, stock value. History (bought, sold, returned, counted). Actions: **Add stock · Sell · Count · Edit**.
- **Sales.** Filters: All / Unpaid / To deliver. Each row shows customer, product × qty, total, profit, and Paid/Pending and delivery badges. A one-tap **Paid** button on unpaid rows, with optimistic update and Undo.
- **Purchases, Shipments, Expenses.** Lists with tap-to-edit. A shipment shows goods value, shipping % and customs per €100.
- **Settings.** Exchange rate (shows "applies to new entries; past costs keep their own rate"), low-stock threshold, users (OWNER), Download Excel, Sign out.
- **Login.** Email and password.

**Forms.** Open them as **bottom sheets** on mobile and dialogs on desktop:
- **Add stock:**
  - Product picker (search + Scan + inline "New product" with name, barcode, selling price, category).
  - Quantity stepper (− / +).
  - Price per item € (optional, with a hint that it's needed for profit).
  - Shipment select, including "+ New shipment (S{n})", which creates it inline.
  - Rate (prefilled), shop, date (default today, Europe/Rome), notes.
- **Sell:**
  - Product picker; the price prefills from the product.
  - Quantity stepper. Warn, without blocking, if it's more than the stock.
  - Price ৳ and customer name.
  - Phone (`type=tel`).
  - Payment: Paid/Pending chips. Paid via: bKash/Nagad/Rocket/COD/Bank chips. Delivery: Pending/Delivered/Returned chips.
  - Date and notes.
- **Count:** product, plus a "You have" stepper prefilled with the current stock.
- **Shipment, Expense, Product:** straightforward forms. Expense has currency chips: BDT/EUR.

**Behaviour**
- Toasts confirm actions, and deletes offer **Undo**, which calls the restore endpoint.
- Delete needs a second tap ("Tap again to delete"). No `confirm()` dialogs.
- Formatting: ৳ with Indian/Bangladeshi digit grouping (`toLocaleString("en-IN")`, e.g. ৳1,20,000); € with 2 decimals; dates like "14 Dec".
- Accessibility: proper labels, visible focus, `aria-live` for toasts, and no motion when the user prefers reduced motion.
- Empty states tell the user what to do next.

---

## 8. Barcode scanning (the headline feature)

Build a `<BarcodeScanner onResult onClose />` full-screen sheet.

- **Camera:** `navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })`. The `<video>` needs `playsInline muted autoPlay`, which iOS requires. Camera access only works over **HTTPS** (and localhost).
- **Decoder:**
  - Use the native `BarcodeDetector` if it's available and supports the formats.
  - Otherwise import the `barcode-detector` polyfill (zxing-wasm). **Self-host its `.wasm`** in `apps/web/public/` and point the module at it (the package documents how to override the wasm location), so it works offline and doesn't depend on a third-party CDN.
  - Formats: ean_13, ean_8, upc_a, upc_e, code_128, code_39, itf, qr_code.
- **Scan loop:**
  - Decode about 8 times a second from a centre region of the frame (draw it to an OffscreenCanvas).
  - **Accept a code only after the same value is read twice in a row.** Blurry frames can produce wrong numbers.
  - On success: vibrate (`navigator.vibrate?.(60)`), play a short beep, stop the camera and return the code.
- **Controls:**
  - **Torch** toggle, if `track.getCapabilities().torch` is supported.
  - **Take a photo instead:** `<input type="file" accept="image/*" capture="environment">`. Decode the still image by trying several downscaled centre crops (e.g. 60%, 30% and 85% of the frame), each at 0° and 90°, and keep the same "seen twice" rule.
  - **Type the number** manually.
- **Permission denied:** show clear steps to re-enable the camera for iPhone and Android, plus the photo and typing fallbacks.
- **Lifecycle:** stop all tracks when the scanner closes, when the page is hidden (`visibilitychange`) and on unmount.
- **What happens after a scan:**
  - **Known barcode** → product detail sheet (Add stock / Sell / Count).
  - **Unknown barcode** → Add stock form with an inline new product, barcode prefilled.
  - **Inside a form's product picker** → selects that product, or opens the inline new product.
- **Stocktake mode** (Count screen → "Scan to count"):
  - Scan items one after another without closing the camera. Each scan adds 1 to that product in a running tally, with a 1.5-second cooldown per code so one item isn't counted twice.
  - Show the tally list with − / + to correct.
  - **Apply counts** creates the adjustments in one request.

---

## 9. PWA (installable home-screen app)

- **Manifest:** `app/manifest.ts` with
  - name "Stock & Sales", short_name "Stock";
  - `display: "standalone"`, `start_url: "/"`, `scope: "/"`;
  - theme and background colours that match the design;
  - icons at 192 and 512 (plus a 512 maskable), and a 180×180 apple-touch-icon.
  - Generate simple icons: a yellow square with black barcode bars.
- **iOS tags:** add Apple web-app metadata through Next's `metadata.appleWebApp` (capable, title, status bar style).
- **Service worker:** a hand-written `public/sw.js`, registered from a small client component in production only.
  - **Cache-first:** `/_next/static/*`, fonts, icons, the zxing `.wasm`.
  - **Network-first:** page navigations, falling back to a cached offline page that says "You're offline: your data will load when you reconnect".
  - **Never cache** `/api/*`.
  - Use versioned cache names. When a new SW is waiting, show a "New version available, Reload" toast.
- **Install:**
  - Android/Chrome: an "Install app" button driven by `beforeinstallprompt`.
  - iOS Safari, when not already standalone: a one-time sheet that explains Share → **Add to Home Screen**.

---

## 10. Security and quality

- **API protection:**
  - `helmet` on the API.
  - CORS off in production, since we're same-origin via rewrites. Allow only the local web origin in dev.
  - `app.set("trust proxy", 1)` behind the hosting proxy.
  - Rate limits with `express-rate-limit`: login 5/min per IP and email, the API overall about 300/min per user.
- **Sessions:**
  - JWT (HS256, `jose`) in an `httpOnly`, `Secure`, `SameSite=Lax` cookie named `ss_session`.
  - Sessions last 30 days and slide forward on activity. `JWT_SECRET` must be at least 32 random bytes; refuse to start without it.
  - Passwords use `bcryptjs` with cost 12. Errors are generic ("Wrong email or password").
- **Other checks:**
  - Zod on every input. Reject unknown keys.
  - Next `proxy.ts` (Next 16) redirects unauthenticated users to `/login`. The API is the real gate.
  - pino request logging without bodies or phone numbers. Central error handler, no stack traces in production.
  - `env.ts` on both apps validates environment variables with Zod at startup.

---

## 11. Tests and acceptance checks

### Costing engine (Vitest): these worked examples must pass exactly (round to 2 decimals)

**Example A.** Rate 142 for everything.
- Purchase 12 × Nutella at €6.50 in shipment S1. S1: shipping €20.00, customs ৳500.
- Expected:
  - landed unit cost = **৳1,201.33**.
  - Sell 4 at ৳1,500, delivered → revenue ৳6,000, COGS ৳4,805.33, **profit ৳1,194.67**.
  - Count stock: counted 7 → adjustment −1, **in stock 7**, stock value **৳8,409.33**.
  - Expense €8 (rate 142) → ৳1,136. **Net profit ৳58.67**.
  - **Cash spent ৳15,552.00**, from (78 + 20) × 142 + 500 + 1,136.
- Mark that sale RETURNED → revenue 0, profit 0, in stock back to 11.

**Example B** (allocation by value). Rate 142. One shipment S1 with shipping €85 and customs ৳3,000 containing:
- 3 × Dior at €95 → landed **৳15,945.66**
- 12 × Nutella at €6.50 → landed **৳1,091.02**
- 2 × Nike at €110 → landed **৳18,463.40**

Goods value €583.00, shipping share 14.58%.

**Example C.**
- A purchase with no price → product cost unknown, sale profit `null`, and the summary reports 1 sale missing cost.
- Changing the business rate afterwards doesn't change Example A's landed cost.

### API (Vitest + Supertest against a test database)
- Auth: login, me, logout, and rate limiting.
- **Business isolation:** user B gets 404 for user A's records.
- Validation errors return 400 with field messages.
- Undo/restore works.
- `/summary` matches the engine.
- The export returns a valid xlsx.

### Manual checklist (write it into README)
Install on an iPhone and an Android phone, scan a real product barcode, add stock, sell, mark paid, count, then download Excel.

---

## 12. Deployment

**Database: Prisma Postgres, free plan.**
- Use the direct `postgres://` connection string with `@prisma/adapter-pg`.
- Run `prisma migrate deploy` as a release/build step for the API.

**App hosting: keep the code host-agnostic.**
- Each app builds with `npm run build` and starts with `npm start`. Both read `PORT`. Next uses `output: "standalone"`. The API exposes `/api/health`.
- Watch out for these:
  - **Vercel's free Hobby plan is for non-commercial use only**, and this is a business, so don't default to Vercel Hobby.
  - **Render's free web services sleep after 15 minutes idle** and take about a minute to wake. That's bad for a phone app I open many times a day, so if we use Render, only do it with a paid instance.
  - **Prisma Compute** (same platform as the database) hosts Next.js and Node servers and has a free plan. Check its current docs to see whether an **Express + Prisma 7** server is supported. Some of its guides assume Prisma 8.
- In `DEPLOY.md`, compare the 2–3 best current options for: Next.js web + Express API + Prisma Postgres, low or zero cost, commercial use allowed, no sleeping. Recommend one, give exact step-by-step instructions, including environment variables, custom domain and HTTPS. Then **ask me which host to use before deploying anything**.

**Environment variables**
- Web: `API_URL` (server-side only, used by rewrites).
- API: `DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`, `PORT`, `WEB_ORIGIN` (dev CORS).

---

## 13. Phases and definition of done

1. **Scaffold.** Workspaces, TS configs, ESLint/Prettier, root scripts, `.env.example`, `PLAN.md`. `npm run dev` starts web and API together.
2. **Database.** Prisma 7 setup (config, generator, adapter), schema, first migration, `user:create` script, and a `seed.ts` that loads Example B as demo data only when `SEED_DEMO=1`.
3. **Shared package.** Zod schemas, types, money/format helpers, and the costing engine with the section 11 tests passing.
4. **API.** Auth, all routes, business scoping, soft delete/restore, summary, Excel export, security middleware, API tests passing.
5. **Web app.** Layout, tab bar, login, Home, Stock, Product detail, Sales, Purchases, Shipments, Expenses, Settings, all forms and toasts with Undo, light/dark.
6. **Scanner.** Live camera + polyfill with self-hosted wasm, photo fallback, typed fallback, torch, then stocktake mode.
7. **PWA.** Manifest, icons, iOS metadata, service worker, offline page, install prompts.
8. **Hardening and docs.** Accessibility pass, Lighthouse PWA/performance check on mobile, README (local setup with `npx prisma dev`, scripts, manual test checklist), DEPLOY.md.

**Done means:**
- `npm run typecheck && npm run lint && npm test` pass at the root.
- The app runs locally with one command.
- Every acceptance example passes.
- The app installs to a phone home screen and scans a real barcode over HTTPS.

---

## 14. Out of scope for v1 (note these as ideas in README)

- FIFO costing.
- Offline queue for writes. v1 needs a connection to save.
- Reading shop receipts with OCR.
- Facebook/Messenger integration.
- Customer invoices.
- Multiple warehouses.
- More currencies than EUR/BDT.
- Bangla UI translation.

## Open questions (ask me only if they block you)

- Business name for the first account and the `user:create` defaults.
- Which host to deploy to (section 12).
