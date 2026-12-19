import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import request from "supertest";
import { app, customer, ready, adminAgent } from "./setup.ts";

test("admin area is closed to customers and visitors", async () => {
  await request(app).get("/api/admin/analytics").expect(401);
  await (await customer()).get("/api/admin/analytics").expect(403);
  const a = await adminAgent();
  await a.post("/api/admin/categories").set("Origin", "https://evil.example").send({ name: "X", slug: "xx" }).expect(403);
});

test("admin: product with uploaded image goes live, changes and is deleted", async () => {
  const a = await adminAgent();
  const png = await sharp({ create: { width: 900, height: 1100, channels: 3, background: "#b08d57" } }).png().toBuffer();
  const up = await a.post("/api/admin/upload").attach("images", png, "gold.png").expect(201);
  await request(app).get(up.body.images[0].src).expect(200).expect("Content-Type", /webp/);
  await a.post("/api/admin/upload").attach("images", Buffer.from("<svg onload=alert(1)>"), "x.png").expect(422);
  const item = { name: "Test Band", slug: "test-band", sku: "T-1", category: "rings", material: "gold", purity: "18K", price: 1000, stock: 3, images: up.body.images };
  const made = await a.post("/api/admin/products").send(item).expect(201);
  await a.post("/api/admin/products").send(item).expect(409);
  await a.post("/api/admin/products").send({ ...item, slug: "b2", sku: "T-2", mrp: 500 }).expect(422);
  const id = made.body.product._id;
  await request(app).get("/api/products/test-band").expect(200);
  await a.put(`/api/admin/products/${id}`).send({ ...item, name: "Renamed Band", mrp: 1500 }).expect(200);
  await a.patch(`/api/admin/products/${id}`).send({ stock: 9 }).expect(200);
  const seen = (await request(app).get("/api/products/test-band")).body.product;
  assert.deepEqual([seen.name, seen.stock, seen.mrp], ["Renamed Band", 9, 1500]);
  await a.patch(`/api/admin/products/${id}`).send({ active: false }).expect(200);
  await request(app).get("/api/products/test-band").expect(404);
  await a.delete(`/api/admin/products/${id}`).expect(200);
});

test("admin: categories, collections, coupons, customers", async () => {
  const a = await adminAgent();
  const cat = (await a.post("/api/admin/categories").send({ name: "Anklets", slug: "anklets" }).expect(201)).body.item;
  await a.put(`/api/admin/categories/${cat._id}`).send({ name: "Anklets", slug: "payal" }).expect(200);
  await a.delete(`/api/admin/categories/${cat._id}`).expect(200);
  const rings = (await a.get("/api/admin/categories")).body.items.find((c: any) => c.slug === "rings");
  await a.delete(`/api/admin/categories/${rings._id}`).expect(409);
  const col = (await a.post("/api/admin/collections").send({ name: "Test", slug: "test-col" }).expect(201)).body.item;
  await a.delete(`/api/admin/collections/${col._id}`).expect(200);
  const cp = (await a.post("/api/admin/coupons").send({ code: "flat100", type: "flat", value: 100 }).expect(201)).body.item;
  await a.put(`/api/admin/coupons/${cp._id}`).send({ code: "FLAT100", type: "flat", value: 150 }).expect(200);
  await a.delete(`/api/admin/coupons/${cp._id}`).expect(200);
  const c = await customer();
  const row = (await a.get(`/api/admin/customers?q=${c.email}`)).body.items[0];
  await a.patch(`/api/admin/customers/${row._id}`).send({ blocked: true }).expect(200);
  assert.equal((await c.get("/api/auth/me")).body.user, null);
  await request(app).post("/api/auth/login").send({ email: c.email, password: "secret-123" }).expect(403);
});

test("admin: an order moves through delivery, then can be reviewed and counted", async () => {
  const { c, addressId } = await ready("rassi-twist-bangle", 1, "2.6");
  const id = (await c.post("/api/orders").send({ addressId, method: "cod" }).expect(201)).body.order._id;
  const a = await adminAgent();
  const move = (b: object) => a.patch(`/api/admin/orders/${id}`).send(b);
  await move({ status: "delivered" }).expect(409);
  await move({ status: "quality_check" }).expect(200);
  await move({ status: "shipped" }).expect(422);
  await move({ status: "shipped", carrier: "Blue Dart", trackingNumber: "BD1" }).expect(200);
  await move({ status: "out_for_delivery" }).expect(200);
  assert.equal((await move({ status: "delivered" }).expect(200)).body.order.paymentStatus, "paid");
  assert.equal((await c.get("/api/notifications")).body.items.length, 5);
  await c.post("/api/products/rassi-twist-bangle/reviews").send({ rating: 4, body: "Lovely twist, sits well." }).expect(201);
  await c.post("/api/products/rassi-twist-bangle/reviews").send({ rating: 4, body: "Trying to post again." }).expect(409);
  const r = (await a.get("/api/admin/reviews?status=pending")).body.items[0];
  assert.equal(r.verified, true);
  assert.equal((await request(app).get("/api/products/rassi-twist-bangle")).body.reviews.length, 0);
  await a.patch(`/api/admin/reviews/${r._id}`).send({ status: "approved" }).expect(200);
  assert.equal((await request(app).get("/api/products/rassi-twist-bangle")).body.product.rating, 4);
  const stats = (await a.get("/api/admin/analytics?days=7").expect(200)).body;
  assert.equal(stats.series.length, 7);
  assert.ok(stats.revenue >= 4290 && stats.series.at(-1).revenue === stats.revenue);
});
