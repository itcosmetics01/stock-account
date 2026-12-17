# Deploying to Vercel

The app runs as two Vercel projects made from this one repository: **the API** (`apps/api`, Express) and **the web app** (`apps/web`, Next.js). Phones and browsers only talk to the web app. It forwards every `/api/…` request to the API, so the sign-in cookie belongs to the web app's own domain, which Safari requires.

```
browser ──HTTPS──▶ web project ──/api/*──▶ API project ──▶ Prisma Postgres
```

Each app has a `vercel.json` that sets its build, so the dashboard's build settings stay empty.

## Before you start

- **A paid plan.** Vercel's free Hobby plan is for personal, non-commercial use only, and this app runs a business. Use Pro ($20 a month per seat in December 2026).
- **A production database.** Create a new Prisma Postgres database for the live app and copy its connection string, the one that starts with `postgres://`. Don't reuse the development database: it holds the demo shop.
- **The code on GitHub.** Vercel builds what's pushed, so both `vercel.json` files must be in the pushed commit.

## 1. Deploy the API

1. In Vercel, choose **Add New… → Project** and import this repository.
2. Set **Root Directory** to `apps/api` and **Framework Preset** to Express. Leave the build, output and install commands empty.
3. Add these **Environment Variables**, and no others:

   | Name           | Value                                                                   |
   | -------------- | ----------------------------------------------------------------------- |
   | `DATABASE_URL` | The production database's `postgres://…` string                         |
   | `JWT_SECRET`   | A new secret from `openssl rand -base64 48`, not the one in your `.env` |

   **Don't add `NODE_ENV`.** Set to `production`, it makes npm skip the build tools (Prisma's CLI, TypeScript) and the build fails. The API runs as production when it's unset. `PORT`, `WEB_ORIGIN` and the `SEED_*` variables aren't used on Vercel.

4. Click **Deploy**. The build compiles `packages/shared` and the API, generates the Prisma client and, on production deploys only, applies the database migrations (`prisma migrate deploy`).
5. Find the API's address under the project's **Domains**, for example `https://your-api.vercel.app`. Open `/api/health` there: it should say `"database":"ok"`.

## 2. Deploy the web app

1. Choose **Add New… → Project** and import the same repository again.
2. Set **Root Directory** to `apps/web` and **Framework Preset** to Next.js. Leave the build settings empty.
3. Add this **Environment Variable**, and no others:

   | Name      | Value                                                                                            |
   | --------- | ------------------------------------------------------------------------------------------------ |
   | `API_URL` | The API's address from step 1, such as `https://your-api.vercel.app`. No `/api`, no trailing `/` |

   Use the address under **Domains**, not one deployment's own URL (`…-git-main-….vercel.app` or `…-a1b2c3-….vercel.app`). Vercel puts those behind its login, so forwarded requests would get a login page. **Don't add `NODE_ENV`** here either: `next build` stops when it's `development`.

4. Click **Deploy**, open the site and sign in.

`API_URL` is built into the app. After changing it, redeploy the web project: **Deployments** → ⋯ → **Redeploy**.

## 3. Create your account

There's no sign-up page. On your computer, point the account script at the production database:

```sh
DATABASE_URL="postgres://…" npm run user:create -w apps/api -- --email you@example.com --name "Your name" --business "My shop"
```

It asks for the password and prints the new business id. `DATABASE_URL` on the command line wins over the one in `apps/api/.env`. For staff, use `--business-id <id> --role STAFF` instead of `--business`.

## 4. Your domain and HTTPS

- In the **web** project, open **Settings → Domains → Add**, enter your domain (for example `shop.example.com`), and add the DNS record Vercel shows at your domain's registrar.
- Vercel issues and renews the HTTPS certificate itself. Phones need HTTPS to use the camera scanner and to install the app.
- The API needs no domain of its own, because browsers never call it.

## 5. Put the functions near the database

In both projects, open **Settings → Functions → Function Region** and choose the region closest to the database. The Prisma Console shows the database's region. Every screen asks the API, which asks the database, so distance slows every load.

## Updating

- **Push to `main`:** both projects rebuild. The API's build applies new migrations before the new version goes live. Vercel skips a project when nothing it uses changed.
- **Push to another branch:** you get a preview deployment, behind Vercel's login. Previews never migrate the database. But they use the same environment variables, so they read and write the production data unless you give the Preview environment its own `DATABASE_URL`.
- **Instant Rollback** brings back old code, not an old database: migrations stay applied.
- **Who can deploy:** Vercel builds a pushed commit only if its author's GitHub account is linked to a member of the Vercel team. A Hobby team has one member, so commit with that member's GitHub identity. Any other author's push shows as **Blocked**.

## Deploying from your computer

Without a GitHub connection, deploy what's on your computer with the Vercel CLI (`npm i -g vercel`, then `vercel login`). Run it from the repository root, API first:

```sh
vercel link --yes --scope <team> --project <api-project> && vercel deploy --prod
vercel link --yes --scope <team> --project <web-project> && vercel deploy --prod
```

Each `vercel link` switches which project the folder deploys to (`.vercel/` is git-ignored). The CLI doesn't read `.gitignore`, so `.vercelignore` keeps the `.env` files and generated folders out of the upload.

## Good to know

- **Logs:** see each project's **Logs** tab. The API logs one line per request (method, path, status, time), never bodies, cookies or phone numbers.
- **Sign-in limits count per server instance.** Vercel may run more than one instance, so "5 tries a minute" is a brake, not an exact count. Also, requests reach the API through the web project, so the API may see Vercel's address instead of the visitor's. The limit of 20 sign-ins a minute per address can then count everyone together.
- **Request size:** a Vercel function takes up to 4.5 MB, and the API accepts 200 KB per request anyway.
- **Database connections:** each running API instance holds up to 10 connections and closes idle ones before Vercel pauses it. A small team stays far below the database's limit.

## Not on Vercel

Nothing in the code depends on Vercel. Each app builds with `npm run build`, starts with `npm start` and reads `PORT`, and the API answers `GET /api/health`. On another Node host:

- Build `packages/shared` first: `npm run build -w @stock-sales/shared`.
- Run `npm run db:deploy -w @stock-sales/api` as the release step.
- Leave `NODE_ENV` unset: both apps run as production without it.
- Serve the web app with its standalone server, `node apps/web/.next/standalone/apps/web/server.js`. First copy `apps/web/public` to `apps/web/.next/standalone/apps/web/public`, and `apps/web/.next/static` to `apps/web/.next/standalone/apps/web/.next/static`.
