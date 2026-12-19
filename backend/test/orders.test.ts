import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "node:test";
import request from "supertest";
import { HOOK, remote, payFor, app, M, lib, bySlug, stockOf, customer, ready, adminAgent } from "./setup.ts";

test("cash on delivery: stock, coupon, notification, cancel", async () => {
  const before = await stockOf("jasmine-pendant");
  const { c, addressId } = await ready("jasmine-pendant", 2);
  const { body } = await c.post("/api/orders").send({ addressId, method: "cod", coupon: "WELCOME10" }).expect(201);
  assert.equal(body.order.status, "confirmed");
  assert.equal(body.order.total, 5580 - 558);
  assert.equal(await stockOf("jasmine-pendant"), before - 2);
  assert.equal((await c.get("/api/cart")).body.items.length, 0);
  assert.match((await c.get("/api/notifications")).body.items[0].title, /confirmed/);
  await request(app).post("/api/orders/track").send({ number: body.order.number, email: c.email }).expect(200);
  await request(app).post("/api/orders/track").send({ number: body.order.number, email: "x@test.dev" }).expect(404);
  // the code is single use per customer
  await c.put("/api/cart").send({ items: [{ product: String((await bySlug("jasmine-pendant"))._id), qty: 1 }] });
  await c.post("/api/orders").send({ addressId, method: "cod", coupon: "WELCOME10" }).expect(422);
  // another customer cannot see or cancel it
  const other = await customer();
  await other.get(`/api/orders/${body.order.number}`).expect(404);
  await other.post(`/api/orders/${body.order.number}/cancel`).expect(404);
  await c.post(`/api/orders/${body.order.number}/cancel`).expect(200);
  await c.post(`/api/orders/${body.order.number}/cancel`).expect(409);
  assert.equal(await stockOf("jasmine-pendant"), before);
});

test("the last piece can only be sold once", async () => {
  await M.Product.updateOne({ slug: "dahlia-studs" }, { stock: 1 });
  const buyers = await Promise.all([1, 2, 3, 4].map(() => ready("dahlia-studs")));
  const codes = await Promise.all(buyers.map(({ c, addressId }) => c.post("/api/orders").send({ addressId, method: "cod" }).then((r: any) => r.status)));
  assert.deepEqual(codes.sort(), [201, 409, 409, 409]);
  assert.equal(await stockOf("dahlia-studs"), 0);
});

test("razorpay: verified payment confirms once; forged signatures and wrong amounts do not", async () => {
  const { c, addressId } = await ready("first-light-studs");
  const { body } = await c.post("/api/orders").send({ addressId, method: "razorpay" }).expect(201);
  assert.equal(body.order.status, "pending_payment");
  assert.equal(body.checkout.amount, 32500 * 100);
  const good = payFor(body.checkout.orderId);
  await c.post("/api/payments/razorpay/verify").send({ ...good, razorpay_signature: "0".repeat(64) }).expect(400);
  await c.post("/api/payments/razorpay/verify").send(payFor(body.checkout.orderId, { amount: 100 })).expect(400);
  await (await customer()).post("/api/payments/razorpay/verify").send(good).expect(404);
  assert.equal((await c.get(`/api/orders/${body.order.number}`)).body.order.status, "pending_payment");
  const done = await c.post("/api/payments/razorpay/verify").send(good).expect(200);
  assert.equal(done.body.order.status, "confirmed");
  assert.equal(done.body.order.paymentStatus, "paid");
  await c.post("/api/payments/razorpay/verify").send(good).expect(200);
  assert.equal((await c.get("/api/notifications")).body.items.length, 1);
});

test("razorpay webhook: confirms without the browser, rejects bad signatures", async () => {
  const { c, addressId } = await ready("solis-solitaire-pendant");
  const { body } = await c.post("/api/orders").send({ addressId, method: "razorpay" }).expect(201);
  const pay = payFor(body.checkout.orderId, { status: "captured" });
  const raw = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: pay.razorpay_payment_id, order_id: pay.razorpay_order_id } } } });
  const send = (sig: string) => request(app).post("/api/payments/razorpay/webhook").set("Content-Type", "application/json").set("x-razorpay-signature", sig).send(raw);
  await send("00").expect(400);
  await send(crypto.createHmac("sha256", HOOK).update(raw).digest("hex")).expect(200);
  assert.equal((await c.get(`/api/orders/${body.order.number}`)).body.order.paymentStatus, "paid");
});

test("razorpay outage or abandonment returns the stock; late money is flagged for refund", async () => {
  const before = await stockOf("nazar-eye-pendant");
  const { c, addressId } = await ready("nazar-eye-pendant");
  remote.down = true;
  await c.post("/api/orders").send({ addressId, method: "razorpay" }).expect(502);
  remote.down = false;
  assert.equal(await stockOf("nazar-eye-pendant"), before);
  const { body } = await c.post("/api/orders").send({ addressId, method: "razorpay" }).expect(201);
  await c.post(`/api/orders/${body.order.number}/pay`).expect(200);
  assert.equal(await stockOf("nazar-eye-pendant"), before - 1);
  await lib.sweepUnpaid(-1000);
  assert.equal(await stockOf("nazar-eye-pendant"), before);
  const late = await c.post("/api/payments/razorpay/verify").send(payFor(body.checkout.orderId)).expect(200);
  assert.equal(late.body.order.status, "cancelled");
  assert.equal(late.body.order.paymentStatus, "refund_due");
  const a = await adminAgent();
  await a.post(`/api/admin/orders/${late.body.order._id}/refund`).expect(200);
  await a.post(`/api/admin/orders/${late.body.order._id}/refund`).expect(409);
  assert.equal(remote.refunds.length, 1);
});
