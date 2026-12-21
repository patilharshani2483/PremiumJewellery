import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import request from "supertest";
import { app, M, adminAgent, bySlug, customer } from "./setup.ts";
import { ORIGINALS } from "../src/seed/original-products.ts";

const seed = async () => (await import("../src/seed/seed.ts")).seed(); // after the test settings are in place
const pub = path.resolve(import.meta.dirname, "../../frontend/public");
const get = async (q: string) => (await request(app).get(`/api/products?${q}`).expect(200)).body;

test("the original catalogue replaces the samples once and is never doubled", async () => {
  await seed();
  assert.equal((await get("limit=1")).total, 191);
  assert.equal((await bySlug("noor-jhumka")).active, false);
  const site = (await request(app).get("/api/site")).body;
  assert.deepEqual(site.categories.map((c: any) => c.slug), ["necklace-set", "bangle-bracelet", "earrings", "rings-nose", "traditional-bridal", "mens"]);
  assert.equal(site.categories.reduce((n: number, c: any) => n + c.count, 0), 191);
  // What the owner changes afterwards is kept.
  await M.Product.updateOne({ sku: "RJ-30401" }, { name: "Owner's name" });
  await M.Product.updateOne({ slug: "noor-jhumka" }, { active: true });
  await seed();
  assert.equal(await M.Product.countDocuments({ sku: /^RJ-/ }), 191);
  assert.equal((await M.Product.findOne({ sku: "RJ-30401" }))!.name, "Owner's name");
  assert.equal((await bySlug("noor-jhumka")).active, true);
  await M.Product.updateOne({ slug: "noor-jhumka" }, { active: false });
});

test("every original listing kept its details, and its photographs and film exist", async () => {
  for (const o of ORIGINALS) {
    const p = (await M.Product.findOne({ sku: `RJ-${o.id}` }))!;
    assert.ok(p, o.id);
    assert.deepEqual(p.specs.map((s) => [s.label, s.value]), o.attrs);
    assert.equal(p.type, o.type);
    assert.equal(p.images.length, o.photos.length);
    for (const f of [...p.images.flatMap((i) => [i.src, i.small]), p.video].filter(Boolean)) assert.ok(fs.existsSync(path.join(pub, f)), f);
  }
});

test("price on request: shown, filtered and searched, but never sold for nothing", async () => {
  const p = (await M.Product.findOne({ sku: "RJ-30395" }))!;
  assert.equal(p.price, 0);
  assert.equal((await request(app).post("/api/cart/quote").send({ items: [{ product: String(p._id), size: "", qty: 1 }], coupon: "" })).body.items.length, 0);
  const c = await customer();
  const { body } = await c.post("/api/addresses").send({ name: "Test Person", phone: "9876543210", line1: "12 Marine Drive", city: "Mumbai", state: "Maharashtra", pincode: "400001" }).expect(201);
  await c.put("/api/cart").send({ items: [{ product: String(p._id), size: "", qty: 1 }] });
  const r = await c.post("/api/orders").send({ addressId: body.address._id, method: "cod" });
  assert.ok(r.status >= 400, String(r.status));
  assert.equal((await get("max=5000")).total, 0);
  assert.equal((await get("sale=1")).total, 0);
  assert.equal((await get("q=RJ-30395")).total, 1);
  assert.ok((await get("q=polki")).total >= 15);
  assert.ok((await get("type=nath")).items.every((i: any) => i.typeName === "Nath"));
  assert.ok((await get("occasion=party&tone=green")).total > 0);
  // Once the owner sets a price and stock it can be bought, and sorts ahead of the unpriced.
  const a = await adminAgent();
  await a.patch(`/api/admin/products/${p._id}`).send({ price: 185000, stock: 2 }).expect(200);
  assert.equal((await get("sort=price-asc&limit=2")).items[0].sku, "RJ-30395");
  assert.equal((await request(app).post("/api/cart/quote").send({ items: [{ product: String(p._id), size: "", qty: 1 }], coupon: "" })).body.subtotal, 185000);
});
