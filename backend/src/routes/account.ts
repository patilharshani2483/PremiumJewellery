import { Router, raw } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { delivery } from "../lib/delivery.ts";
import { HttpError, idParam, isId, notFound, parse, requireUser } from "../lib/http.ts";
import { afterConfirm, cancelOrder, checkoutParams, claimCoupon, orderNumber, release, reserve, settle, unclaimCoupon } from "../lib/orders.ts";
import { card, quote, type LineInput } from "../lib/pricing.ts";
import * as razorpay from "../lib/razorpay.ts";
import { Address, Cart, Notification, Order, Payment, Product, Wishlist, type OrderDoc, type ProductT } from "../models.ts";
import { emailField, phoneField } from "./auth.ts";

const limiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000, limit: process.env.NODE_ENV === "test" ? 1000 : limit, standardHeaders: true, legacyHeaders: false,
    message: { message: "Too many requests. Please wait a few minutes." },
  });
const id = z.string().refine(isId, "Unknown piece.");

/* ── Bag ── */
export const cart = Router();
const bag = z.object({
  items: z.array(z.object({ product: id, size: z.string().max(20).default(""), qty: z.number().int().min(1).max(10) })).max(40),
  coupon: z.string().trim().max(30).default(""),
});

cart.post("/quote", async (req, res) => {
  const b = parse(bag, req.body);
  res.json(await quote(b.items, b.coupon, req.user?._id));
});
cart.get("/", requireUser, async (req, res) => {
  const c = await Cart.findOne({ user: req.user!._id }).lean();
  res.json({ items: (c?.items ?? []).map((i) => ({ product: String(i.product), size: i.size, qty: i.qty })) });
});
cart.put("/", requireUser, async (req, res) => {
  const b = parse(bag, req.body);
  const q = await quote(b.items, b.coupon, req.user!._id);
  await Cart.updateOne(
    { user: req.user!._id },
    { items: q.items.map((i) => ({ product: i.product.id, size: i.size, qty: i.qty })) as any },
    { upsert: true },
  );
  res.json(q);
});

/* ── Wishlist ── */
export const wishlist = Router();
const ids = z.object({ ids: z.array(id).max(100) });
wishlist.post("/cards", async (req, res) => {
  const p = await Product.find({ _id: { $in: parse(ids, req.body).ids }, active: true }).lean<ProductT[]>();
  res.json({ items: p.map(card) });
});
wishlist.use(requireUser);
wishlist.get("/", async (req, res) => {
  const w = await Wishlist.findOne({ user: req.user!._id }).lean();
  res.json({ ids: (w?.products ?? []).map(String) });
});
wishlist.post("/merge", async (req, res) => {
  const w = await Wishlist.findOneAndUpdate(
    { user: req.user!._id }, { $addToSet: { products: { $each: parse(ids, req.body).ids } } }, { upsert: true, returnDocument: "after" },
  );
  res.json({ ids: w!.products.map(String) });
});
wishlist.put("/:id", async (req, res) => {
  const product = idParam(req);
  if (!(await Product.exists({ _id: product }))) throw notFound("That piece");
  await Wishlist.updateOne({ user: req.user!._id }, { $addToSet: { products: product } }, { upsert: true });
  res.json({ ok: true });
});
wishlist.delete("/:id", async (req, res) => {
  await Wishlist.updateOne({ user: req.user!._id }, { $pull: { products: idParam(req) } });
  res.json({ ok: true });
});

/* ── Addresses ── */
export const addresses = Router();
addresses.use(requireUser);
// A list left on "Choose" sends nothing: read a missing field as empty, so the shopper sees "Choose a state." and not a type error.
const text = (min: number, message: string, max: number) => z.preprocess((v) => v ?? "", z.string().trim().min(min, message).max(max));
const addressBody = z.object({
  label: z.string().trim().max(20).default("Home"),
  name: text(2, "Enter the recipient's name.", 80),
  phone: phoneField,
  line1: text(4, "Enter a street address.", 160),
  line2: z.string().trim().max(160).default(""),
  city: text(2, "Enter a city.", 60),
  state: text(2, "Choose a state.", 60),
  pincode: z.preprocess((v) => v ?? "", z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit pincode.")),
  isDefault: z.boolean().default(false),
});
addresses.get("/", async (req, res) => {
  res.json({ addresses: await Address.find({ user: req.user!._id }).sort({ isDefault: -1, createdAt: -1 }) });
});
addresses.post("/", async (req, res) => {
  const b = parse(addressBody, req.body);
  const user = req.user!._id;
  const count = await Address.countDocuments({ user });
  if (count >= 10) throw new HttpError(409, "You can save up to 10 addresses.");
  if (b.isDefault) await Address.updateMany({ user }, { isDefault: false });
  res.status(201).json({ address: await Address.create({ ...b, user, isDefault: b.isDefault || !count }) });
});
addresses.put("/:id", async (req, res) => {
  const b = parse(addressBody, req.body);
  const user = req.user!._id;
  const current = await Address.findOne({ _id: idParam(req), user });
  if (!current) throw notFound("That address");
  if (b.isDefault) await Address.updateMany({ user, _id: { $ne: current._id } }, { isDefault: false });
  current.set({ ...b, isDefault: b.isDefault || current.isDefault });
  res.json({ address: await current.save() });
});
addresses.delete("/:id", async (req, res) => {
  const a = await Address.findOneAndDelete({ _id: idParam(req), user: req.user!._id });
  if (!a) throw notFound("That address");
  if (a.isDefault) await Address.findOneAndUpdate({ user: req.user!._id }, { isDefault: true }, { sort: { createdAt: -1 } });
  res.json({ ok: true });
});

/* ── Orders ── */
export const orders = Router();
orders.post("/track", limiter(30), async (req, res) => {
  const b = parse(z.object({ number: z.string().trim().toUpperCase().min(6, "Enter your order number.").max(30), email: emailField }), req.body);
  const o = await Order.findOne({ number: b.number, email: b.email });
  if (!o) throw new HttpError(404, "We could not find an order with that number and email.");
  res.json({
    order: {
      number: o.number, status: o.status, history: o.history, carrier: o.carrier, trackingNumber: o.trackingNumber, expectedBy: o.expectedBy,
      items: o.items.map((i) => ({ name: i.name, image: i.image, qty: i.qty })),
    },
  });
});
orders.use(requireUser);
orders.get("/", async (req, res) => {
  res.json({ orders: await Order.find({ user: req.user!._id }).sort({ createdAt: -1 }).limit(100) });
});
orders.get("/:number", async (req, res) => {
  const order = await Order.findOne({ number: req.params.number, user: req.user!._id });
  if (!order) throw notFound("That order");
  res.json({ order });
});

orders.post("/", limiter(30), async (req, res) => {
  const b = parse(z.object({
    addressId: z.string().refine(isId, "Choose a delivery address."), method: z.enum(["razorpay", "cod"]),
    coupon: z.string().trim().max(30).default(""), giftNote: z.string().trim().max(300).default(""),
  }), req.body);
  const user = req.user!;
  const [address, stored] = await Promise.all([
    Address.findOne({ _id: b.addressId, user: user._id }).lean(),
    Cart.findOne({ user: user._id }).lean(),
  ]);
  if (!address) throw new HttpError(422, "Choose a delivery address.");
  const eta = delivery(address.pincode);
  if (!eta?.serviceable) throw new HttpError(422, "We do not deliver to that pincode yet.");
  const input: LineInput[] = (stored?.items ?? []).map((i) => ({ product: String(i.product), size: i.size, qty: i.qty }));
  const q = await quote(input, b.coupon, user._id);
  if (!q.items.length) throw new HttpError(422, "Your bag is empty.");
  if (b.coupon && !q.coupon?.ok) throw new HttpError(422, q.coupon?.message ?? "This code cannot be used.");
  if (!q.methods[b.method])
    throw new HttpError(422, b.method === "cod" ? `Cash on delivery is available up to ₹${q.methods.codLimit.toLocaleString("en-IN")}.` : "Online payment is not available right now.");

  const items = q.items.map((i) => ({
    product: i.product.id, slug: i.product.slug, name: i.product.name, image: i.product.images[0]?.small || i.product.images[0]?.src || "",
    size: i.size, price: i.product.price, qty: i.qty,
  }));
  const code = q.coupon?.ok ? q.coupon.code : "";
  const cod = b.method === "cod";
  await reserve(items);
  let claimed = false;
  let order: OrderDoc | undefined;
  try {
    if (code) {
      await claimCoupon(code);
      claimed = true;
    }
    order = (await Order.create({
      number: orderNumber(), user: user._id, email: user.email, items: items as any,
      address: { name: address.name, phone: address.phone, line1: address.line1, line2: address.line2, city: address.city, state: address.state, pincode: address.pincode },
      subtotal: q.subtotal, discount: q.discount, coupon: code, shipping: q.shipping, total: q.total, giftNote: b.giftNote, method: b.method, expectedBy: eta.by,
      status: cod ? "confirmed" : "pending_payment",
      history: [{ status: cod ? "confirmed" : "pending_payment", note: cod ? "Cash on delivery" : "Awaiting payment" }],
    })) as unknown as OrderDoc;
    if (cod) {
      await Payment.create({ order: order._id, user: user._id, provider: "cod", amount: order.total, status: "due_on_delivery" });
      await afterConfirm(order);
      res.status(201).json({ order });
      return;
    }
    const remote = await razorpay.createOrder(order.total, order.number);
    await Payment.create({ order: order._id, user: user._id, provider: "razorpay", amount: order.total, providerOrderId: remote.id });
    res.status(201).json({ order, checkout: checkoutParams(order, remote.id) });
  } catch (err) {
    if (order) await cancelOrder(order._id, ["pending_payment"], "Payment could not be started");
    else {
      await release(items);
      if (claimed) await unclaimCoupon(code);
    }
    throw err;
  }
});

orders.post("/:number/pay", async (req, res) => {
  const order = (await Order.findOne({ number: req.params.number, user: req.user!._id, status: "pending_payment" })) as OrderDoc | null;
  const p = order && (await Payment.findOne({ order: order._id, provider: "razorpay" }));
  if (!order || !p?.providerOrderId) throw new HttpError(409, "This order can no longer be paid for. Please order again.");
  res.json({ order, checkout: checkoutParams(order, p.providerOrderId) });
});
orders.post("/:number/cancel", async (req, res) => {
  const own = await Order.findOne({ number: req.params.number, user: req.user!._id });
  if (!own) throw notFound("That order");
  const order = await cancelOrder(own._id, ["pending_payment", "confirmed", "quality_check"], "Cancelled by customer");
  if (!order) throw new HttpError(409, "This order has already left us, so it cannot be cancelled.");
  res.json({ order });
});

/* ── Payments ── */
export const payments = Router();
payments.post("/razorpay/verify", requireUser, async (req, res) => {
  const b = parse(z.object({ razorpay_order_id: z.string().max(60), razorpay_payment_id: z.string().max(60), razorpay_signature: z.string().max(200) }), req.body);
  if (!(await Payment.exists({ providerOrderId: b.razorpay_order_id, user: req.user!._id }))) throw notFound("That payment");
  if (!razorpay.verifyCheckout(b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature))
    throw new HttpError(400, "We could not verify this payment. If you were charged, it will be reconciled automatically.");
  res.json({ order: await settle(b.razorpay_order_id, b.razorpay_payment_id) });
});

/** Mounted before the JSON parser: the signature covers the raw bytes. */
export const webhook = Router();
webhook.post("/", raw({ type: "*/*", limit: "1mb" }), async (req, res) => {
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
  if (!razorpay.verifyWebhook(body, req.get("x-razorpay-signature") ?? "")) throw new HttpError(400, "Invalid signature.");
  const event = JSON.parse(body.toString("utf8"));
  const pay = event.payload?.payment?.entity;
  if (pay?.order_id && (await Payment.exists({ providerOrderId: pay.order_id }))) {
    if (event.event === "payment.captured" || event.event === "order.paid") await settle(pay.order_id, pay.id);
    if (event.event === "payment.failed")
      await Payment.updateOne({ providerOrderId: pay.order_id, status: "created" }, { error: String(pay.error_description ?? "Payment failed").slice(0, 300) });
  }
  res.json({ ok: true });
});

/* ── Notifications ── */
export const notifications = Router();
notifications.use(requireUser);
notifications.get("/", async (req, res) => {
  res.json({ items: await Notification.find({ user: req.user!._id }).sort({ createdAt: -1 }).limit(30) });
});
notifications.post("/read", async (req, res) => {
  await Notification.updateMany({ user: req.user!._id, read: false }, { read: true });
  res.json({ ok: true });
});
