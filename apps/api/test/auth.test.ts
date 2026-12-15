import type { IMeView } from "@stock-sales/shared";
import request from "supertest";
import { describe, expect, it } from "vitest";
import {
  app,
  createBusiness,
  createUser,
  dataOf,
  errorOf,
  login,
  PASSWORD,
  sessionCookieFrom,
  uniqueEmail,
} from "./helpers.js";

describe("auth", () => {
  it("signs in and sets an httpOnly, SameSite=Lax session cookie", async () => {
    const business = await createBusiness("My shop");
    const user = await createUser(business.id);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: `  ${user.email.toUpperCase()} `, password: PASSWORD });

    expect(res.status).toBe(200);
    const setCookie = (res.get("Set-Cookie") ?? []).join("\n");
    expect(setCookie).toMatch(/^ss_session=/);
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);

    const me = dataOf<IMeView>(res);
    expect(me.user.email).toBe(user.email);
    expect(me.business).toMatchObject({ name: "My shop", eurToBdt: 142, lowStockThreshold: 2 });
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });

  it("answers a wrong password and an unknown email the same way", async () => {
    const business = await createBusiness();
    const user = await createUser(business.id);

    const wrongPassword = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "not-the-password" });
    const unknownEmail = await request(app)
      .post("/api/auth/login")
      .send({ email: uniqueEmail("nobody"), password: PASSWORD });

    for (const res of [wrongPassword, unknownEmail]) {
      expect(res.status).toBe(401);
      expect(errorOf(res)).toEqual({
        code: "INVALID_CREDENTIALS",
        message: "Wrong email or password",
      });
      expect(res.get("Set-Cookie")).toBeUndefined();
    }
  });

  it("returns the signed-in user from /auth/me", async () => {
    const business = await createBusiness();
    const user = await createUser(business.id, "STAFF");
    const cookie = await login(user.email);

    const res = await request(app).get("/api/auth/me").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(dataOf<IMeView>(res).user).toMatchObject({ id: user.id, role: "STAFF" });
  });

  it("refuses requests without a valid session", async () => {
    const noCookie = await request(app).get("/api/products");
    const badCookie = await request(app).get("/api/products").set("Cookie", "ss_session=forged");

    expect(noCookie.status).toBe(401);
    expect(errorOf(noCookie).code).toBe("UNAUTHORIZED");
    expect(badCookie.status).toBe(401);
  });

  it("signs out by clearing the cookie", async () => {
    const business = await createBusiness();
    const user = await createUser(business.id);
    const cookie = await login(user.email);

    const res = await request(app).post("/api/auth/logout").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(sessionCookieFrom(res)).toBe("ss_session=");
    expect((res.get("Set-Cookie") ?? []).join("\n")).toMatch(/Expires=Thu, 01 Jan 1970/);
  });

  it("rate-limits repeated failed sign-ins for an email", async () => {
    const email = uniqueEmail("target");
    const attempt = () =>
      request(app).post("/api/auth/login").send({ email, password: "guess-guess" });

    for (let i = 0; i < 5; i += 1) expect((await attempt()).status).toBe(401);

    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(errorOf(blocked).code).toBe("RATE_LIMITED");
  });
});
