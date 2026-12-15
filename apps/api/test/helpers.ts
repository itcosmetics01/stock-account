import { randomUUID } from "node:crypto";
import type { IApiError, IApiSuccess, IRole } from "@stock-sales/shared";
import request from "supertest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { hashPassword } from "../src/utils/password.js";

export const app = createApp();
export const PASSWORD = "correct-horse-battery";

let passwordHash: Promise<string> | undefined;
/** bcrypt with cost 12 is slow on purpose, so hash the shared test password once. */
const getPasswordHash = () => (passwordHash ??= hashPassword(PASSWORD));

export const uniqueEmail = (label: string) => `${label}-${randomUUID().slice(0, 8)}@test.example`;

export const createBusiness = (name = "Test shop") => prisma.business.create({ data: { name } });

export const createUser = async (businessId: string, role: IRole = "OWNER") =>
  prisma.user.create({
    data: {
      businessId,
      email: uniqueEmail(role.toLowerCase()),
      name: `${role.toLowerCase()} user`,
      role,
      passwordHash: await getPasswordHash(),
    },
  });

/** The `ss_session=...` pair from a response's Set-Cookie headers. */
export const sessionCookieFrom = (res: request.Response): string => {
  const pair = (res.get("Set-Cookie") ?? [])
    .map((cookie) => cookie.split(";")[0] ?? "")
    .find((cookie) => cookie.startsWith("ss_session="));
  if (!pair) throw new Error(`No session cookie in the response (status ${res.status})`);
  return pair;
};

export const login = async (email: string, password = PASSWORD): Promise<string> => {
  const res = await request(app).post("/api/auth/login").send({ email, password });
  if (res.status !== 200) throw new Error(`Login failed with ${res.status}`);
  return sessionCookieFrom(res);
};

/** Requests that carry a session cookie. */
export const authed = (cookie: string) => ({
  get: (url: string) => request(app).get(url).set("Cookie", cookie),
  post: (url: string, body?: object) => {
    const req = request(app).post(url).set("Cookie", cookie);
    return body === undefined ? req : req.send(body);
  },
  patch: (url: string, body: object) => request(app).patch(url).set("Cookie", cookie).send(body),
  delete: (url: string) => request(app).delete(url).set("Cookie", cookie),
});

export type IApiClient = ReturnType<typeof authed>;

/** A signed-in user: by default the owner of a brand-new business. */
export const signIn = async (options: { role?: IRole; businessId?: string } = {}) => {
  const businessId = options.businessId ?? (await createBusiness()).id;
  const user = await createUser(businessId, options.role);
  const cookie = await login(user.email);
  return { businessId, user, cookie, api: authed(cookie) };
};

/** The `data` of a success response. */
export const dataOf = <TData>(res: { body: unknown }): TData =>
  (res.body as IApiSuccess<TData>).data;

/** The `meta` of a success response, such as `{ nextCursor }` on paged lists. */
export const metaOf = <TMeta>(res: { body: unknown }): TMeta | undefined =>
  (res.body as IApiSuccess<unknown, TMeta>).meta;

/** The `error` of an error response. */
export const errorOf = (res: { body: unknown }) => (res.body as IApiError).error;
