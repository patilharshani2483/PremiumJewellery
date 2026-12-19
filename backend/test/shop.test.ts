import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "node:test";
import request from "supertest";
import { app, M, bySlug, customer } from "./setup.ts";

test("accounts: register, session, duplicate, wrong password, logout", async () => {
  const c = await customer();
  assert.equal((await c.get("/api/auth/me")).body.user.email, c.email);
  await request(app).post("/api/auth/register").send({ name: "Again", email: c.email.toUpperCase(), password: "secret-123" }).expect(409);
  await request(app).post("/api/auth/register").send({ name: "Weak", email: "weak@test.dev", password: "short" }).expect(422);
  await request(app).post("/api/auth/login").send({ email: c.email, password: "wrong-999" }).expect(401);
  await request(app).post("/api/auth/login").send({ email: { $ne: null }, password: "x" }).expect(422);
  await c.post("/api/auth/logout").expect(200);
  assert.equal((await c.get("/api/auth/me")).body.user, null);
  const stored = await M.User.findOne({ email: c.email }).select("+passwordHash");
  assert.match(stored!.passwordHash, /^\$2[ab]\$12\$/);
});

test("password reset works once and ends other sessions", async () => {
  const c = await customer();
  await request(app).post("/api/auth/forgot").send({ email: "nobody@test.dev" }).expect(200);
  await request(app).post("/api/auth/forgot").send({ email: c.email }).expect(200);
  const token = "a".repeat(64);
  await M.User.updateOne({ email: c.email }, { resetHash: crypto.createHash("sha256").update(token).digest("hex") });
  await request(app).post("/api/auth/reset").send({ token, password: "brand-new-1" }).expect(200);
  await request(app).post("/api/auth/reset").send({ token, password: "brand-new-2" }).expect(400);
  assert.equal((await c.get("/api/auth/me")).body.user, null);
  await request(app).post("/api/auth/login").send({ email: c.email, password: "brand-new-1" }).expect(200);
});

test("catalogue: filters, search, sorting and paging", async () => {
  const get = async (q: string) => (await request(app).get(`/api/products?${q}`).expect(200)).body;
  const all = await get("limit=48");
  assert.equal(all.total, 40);
  assert.equal((await get("page=2&limit=12")).items.length, 12);
  assert.ok((await get("category=rings")).items.every((i: any) => i.category === "rings"));
  assert.ok((await get("material=silver&max=5000")).items.every((i: any) => i.material === "silver" && i.price <= 5000));
  const asc = (await get("sort=price-asc&limit=48")).items.map((i: any) => i.price);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  assert.ok((await get("q=pearl%20drops")).items.some((i: any) => i.slug === "monsoon-pearl-drops"));
  assert.equal((await get("q=%5B(%2A")).total, 0);
  assert.ok((await get("sale=1&limit=48")).items.every((i: any) => i.mrp > i.price));
  const p = (await request(app).get("/api/products/noor-jhumka").expect(200)).body;
  assert.equal(p.product.images.length, 4);
  assert.ok(p.related.length >= 4);
  await request(app).get("/api/products/none").expect(404);
});

test("bag totals come from the database and coupons obey their rules", async () => {
  const p = await bySlug("jasmine-pendant"); // 2790
  const quote = (coupon: string, qty = 1) => request(app).post("/api/cart/quote").send({ items: [{ product: String(p._id), qty, price: 1 }], coupon });
  const q = (await quote("welcome10").expect(200)).body;
  assert.equal(q.subtotal, 2790);
  assert.equal(q.discount, 279);
  assert.equal(q.total, 2511);
  assert.equal((await quote("UTSAV5000")).body.coupon.ok, false);
  assert.equal((await quote("NOPE")).body.discount, 0);
  await quote("", 99).expect(422);
  const ring = await bySlug("aria-solitaire-ring");
  assert.equal((await request(app).post("/api/cart/quote").send({ items: [{ product: String(ring._id), size: "99", qty: 1 }] })).body.items.length, 0);
});

test("wishlist, pincode, newsletter, contact, sitemap", async () => {
  const c = await customer();
  const p = await bySlug("noor-jhumka");
  await c.put(`/api/wishlist/${p._id}`).expect(200);
  await c.post("/api/wishlist/merge").send({ ids: [String((await bySlug("aria-solitaire-ring"))._id)] }).expect(200);
  assert.equal((await c.get("/api/wishlist")).body.ids.length, 2);
  await c.delete(`/api/wishlist/${p._id}`).expect(200);
  assert.equal((await request(app).get("/api/delivery/400001").expect(200)).body.serviceable, true);
  await request(app).get("/api/delivery/012345").expect(422);
  await request(app).post("/api/newsletter").send({ email: "n@test.dev" }).expect(200);
  await request(app).post("/api/newsletter").send({ email: "n@test.dev" }).expect(200);
  await request(app).post("/api/contact").send({ name: "Asha", email: "a@test.dev", subject: "Care", body: "How do I clean pearls?" }).expect(201);
  const map = await request(app).get("/sitemap.xml").expect(200);
  assert.match(map.text, /\/product\/noor-jhumka/);
  await request(app).get("/robots.txt").expect(200, /Sitemap/);
});
