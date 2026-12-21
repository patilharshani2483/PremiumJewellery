/** Starts a private database, a stand-in for Razorpay and the app. Each test file gets its own, so files run side by side. */
import crypto from "node:crypto";
import http from "node:http";
import { after, before } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import sharp from "sharp";
import request from "supertest";

/* A stand-in for Razorpay's REST API. Signatures are made exactly as theirs are: HMAC-SHA256 with the key secret. */
export const SECRET = "test_secret_value";
export const HOOK = "test_webhook_value";
export const remote = { orders: new Map<string, any>(), payments: new Map<string, any>(), refunds: [] as any[], down: false };
const rzp = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c)).on("end", () => {
    const send = (code: number, d: object) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(d)); };
    if (remote.down) return send(500, { error: { description: "down" } });
    const b = body ? JSON.parse(body) : {};
    const [, kind, id, action] = req.url!.split("/");
    if (kind === "orders") { const o = { id: `order_${crypto.randomBytes(6).toString("hex")}`, ...b }; remote.orders.set(o.id, o); return send(200, o); }
    const p = remote.payments.get(id);
    if (!p) return send(404, { error: { description: "no such payment" } });
    if (action === "capture") p.status = "captured";
    if (action === "refund") { remote.refunds.push({ id, ...b }); return send(200, { id: "rfnd_1" }); }
    send(200, p);
  });
});
export const payFor = (orderId: string, over: object = {}) => {
  const id = `pay_${crypto.randomBytes(6).toString("hex")}`;
  remote.payments.set(id, { id, order_id: orderId, amount: remote.orders.get(orderId)?.amount, currency: "INR", status: "authorized", ...over });
  return { razorpay_order_id: orderId, razorpay_payment_id: id, razorpay_signature: crypto.createHmac("sha256", SECRET).update(`${orderId}|${id}`).digest("hex") };
};

let db: MongoMemoryServer;
export let app: any;
export let M: typeof import("../src/models.ts");
export let lib: typeof import("../src/lib/orders.ts");

before(async () => {
  await new Promise<void>((r) => rzp.listen(0, r));
  Object.assign(process.env, {
    NODE_ENV: "test", MONGODB_URI: "", SMTP_URL: "", RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: SECRET, RAZORPAY_WEBHOOK_SECRET: HOOK, COD_LIMIT: "0", FREE_SHIPPING_OVER: "2000", SHIPPING_FEE: "99",
    RAZORPAY_API_BASE: `http://127.0.0.1:${(rzp.address() as any).port}`, ADMIN_EMAIL: "admin@test.dev", ADMIN_PASSWORD: "admin-pass-123",
  });
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri("test"));
  M = await import("../src/models.ts");
  lib = await import("../src/lib/orders.ts");
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await (await import("../src/seed/seed.ts")).seed({ samples: true, demo: true });
  app = (await import("../src/app.ts")).createApp();
});
after(async () => {
  await mongoose.disconnect();
  await db.stop();
  rzp.close();
});

export const bySlug = async (slug: string) => (await M.Product.findOne({ slug }))!;
export const stockOf = async (slug: string) => (await bySlug(slug)).stock;
export let n = 0;
export async function customer() {
  const agent = request.agent(app);
  const email = `c${++n}@test.dev`;
  await agent.post("/api/auth/register").send({ name: "Test Person", email, password: "secret-123" }).expect(201);
  return Object.assign(agent, { email });
}
export const ADDRESS = { name: "Test Person", phone: "9876543210", line1: "12 Marine Drive", city: "Mumbai", state: "Maharashtra", pincode: "400001" };
export async function ready(slug: string, qty = 1, size = "") {
  const c = await customer();
  const { body } = await c.post("/api/addresses").send(ADDRESS).expect(201);
  await c.put("/api/cart").send({ items: [{ product: String((await bySlug(slug))._id), size, qty }] }).expect(200);
  return { c, addressId: body.address._id as string };
}
export async function adminAgent() {
  const a = request.agent(app);
  await a.post("/api/auth/login").send({ email: "admin@test.dev", password: "admin-pass-123" }).expect(200);
  return a;
}
