import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import sharp from "sharp";
import { z } from "zod";
import { razorpayReady } from "../env.ts";
import { HttpError, idParam, notFound, parse, requireAdmin } from "../lib/http.ts";
import { notify } from "../lib/mail.ts";
import { cancelOrder, release } from "../lib/orders.ts";
import { refundPayment } from "../lib/razorpay.ts";
import {
  Category, Collection, Coupon, Message, Order, ORDER_STATUSES, Payment, Product, refreshRating, Review, Subscriber, User, type OrderStatus,
} from "../models.ts";

export const admin = Router();
admin.use(requireAdmin);

const pageOf = (q: any, size = 20) => ({ page: Math.max(1, Math.floor(Number(q.page) || 1)), size });
const rx = (s: unknown) => new RegExp(String(s).slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
const slug = z.string().trim().toLowerCase().min(2, "Enter a URL name.").max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.");
const asset = z.string().trim().max(400).regex(/^(\/(?!\/)|https:\/\/)/, "Use an uploaded image or an https link.");

/* ── Overview ── */
admin.get("/analytics", async (req, res) => {
  const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  const DAY = 86400000;
  const IST = 5.5 * 3600000;
  const start = new Date(Math.floor((Date.now() + IST) / DAY) * DAY - IST - (days - 1) * DAY);
  const before = new Date(start.getTime() - days * DAY);
  const live = { status: { $nin: ["pending_payment", "cancelled", "returned"] } };
  const sum = (from: Date, to?: Date) =>
    Order.aggregate([{ $match: { ...live, createdAt: { $gte: from, ...(to && { $lt: to }) } } }, { $group: { _id: null, revenue: { $sum: "$total" }, orders: { $sum: 1 } } }]);
  const [[now], [prev], series, byCategory, top, byStatus, lowStock, customers, newCustomers, pendingReviews, refunds, openMessages] = await Promise.all([
    sum(start), sum(before, start),
    Order.aggregate([{ $match: { ...live, createdAt: { $gte: start } } }, { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+05:30" } }, revenue: { $sum: "$total" }, orders: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { ...live, createdAt: { $gte: start } } }, { $unwind: "$items" },
      { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "p" } },
      { $group: { _id: { $ifNull: [{ $first: "$p.category" }, "other"] }, revenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } } } }, { $sort: { revenue: -1 } },
    ]),
    Order.aggregate([
      { $match: { ...live, createdAt: { $gte: start } } }, { $unwind: "$items" },
      { $group: { _id: "$items.product", name: { $last: "$items.name" }, image: { $last: "$items.image" }, units: { $sum: "$items.qty" }, revenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } } } },
      { $sort: { revenue: -1 } }, { $limit: 6 },
    ]),
    Order.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Product.find({ active: true, price: { $gt: 0 }, stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8).select("name slug stock images"),
    User.countDocuments({ role: "customer" }), User.countDocuments({ role: "customer", createdAt: { $gte: start } }),
    Review.countDocuments({ status: "pending" }), Order.countDocuments({ paymentStatus: "refund_due" }), Message.countDocuments({ handled: false }),
  ]);
  const byDay = new Map(series.map((s) => [s._id, s]));
  res.json({
    days, revenue: now?.revenue ?? 0, orders: now?.orders ?? 0, prevRevenue: prev?.revenue ?? 0, prevOrders: prev?.orders ?? 0, customers, newCustomers, pendingReviews, refunds, openMessages,
    razorpay: razorpayReady(),
    series: Array.from({ length: days }, (_, i) => {
      const date = new Date(start.getTime() + i * DAY + IST).toISOString().slice(0, 10);
      return { date, revenue: byDay.get(date)?.revenue ?? 0, orders: byDay.get(date)?.orders ?? 0 };
    }),
    byCategory: byCategory.map((c) => ({ category: c._id, revenue: c.revenue })),
    top: top.map((t) => ({ id: String(t._id), name: t.name, image: t.image, units: t.units, revenue: t.revenue })),
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
    lowStock,
  });
});

/* ── Images: re-encoded, then stored in MongoDB GridFS so they survive redeploys ── */
export const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db!, { bucketName: "media" });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 6 } });
const store = (data: Buffer, name: string) =>
  new Promise<string>((resolve, reject) => {
    const s = bucket().openUploadStream(name);
    s.on("finish", () => resolve(`/api/media/${s.id}.webp`)).on("error", reject);
    s.end(data);
  });
admin.post("/upload", upload.array("images", 6), async (req, res) => {
  const files = (req.files as Express.Multer.File[]) ?? [];
  if (!files.length) throw new HttpError(422, "Choose at least one image.");
  const images = [];
  for (const f of files) {
    const base = sharp(f.buffer, { limitInputPixels: 60_000_000 }).rotate();
    const [large, small] = await Promise.all([
      base.clone().resize({ width: 1400, height: 1750, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer(),
      base.clone().resize({ width: 520, height: 650, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(),
    ]).catch(() => {
      throw new HttpError(422, `"${f.originalname}" is not an image we can read. Use JPG, PNG or WebP.`);
    });
    images.push({ src: await store(large, f.originalname), small: await store(small, f.originalname), alt: "" });
  }
  res.status(201).json({ images });
});

/* ── Products ── */
const productBody = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120), slug, sku: z.string().trim().min(2, "Enter a SKU.").max(40),
  category: z.string().min(1, "Choose a category."), collectionSlug: z.string().default(""), material: z.enum(["gold", "silver", "platinum", "other"]),
  purity: z.string().trim().min(1, "Enter the purity.").max(80), stone: z.string().trim().max(40).default("None"), stoneDetail: z.string().trim().max(200).default(""),
  weight: z.number().min(0).max(5000).default(0), dimensions: z.string().trim().max(200).default(""),
  price: z.number().int("Use whole rupees.").min(0).max(100_000_000), mrp: z.number().int("Use whole rupees.").min(0).max(100_000_000).default(0),
  blurb: z.string().trim().max(200).default(""), description: z.string().trim().max(4000).default(""), sizes: z.array(z.string().trim().min(1).max(20)).max(30).default([]),
  occasions: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(20).default([]),
  images: z.array(z.object({ src: asset, small: asset.or(z.literal("")).default(""), alt: z.string().max(200).default("") })).max(10).default([]),
  video: asset.or(z.literal("")).default(""), stock: z.number().int().min(0).max(100000), isNewArrival: z.boolean().default(false), isBestseller: z.boolean().default(false), active: z.boolean().default(true),
}).refine((p) => !p.mrp || p.mrp >= p.price, { path: ["mrp"], message: "The original price cannot be lower than the selling price." });

async function checkRefs(b: z.infer<typeof productBody>) {
  if (!(await Category.exists({ slug: b.category }))) throw new HttpError(422, "Choose an existing category.", { category: "Not found." });
  if (b.collectionSlug && !(await Collection.exists({ slug: b.collectionSlug }))) throw new HttpError(422, "Choose an existing collection.", { collectionSlug: "Not found." });
  if (b.active && !b.images.length) throw new HttpError(422, "Add at least one image before making this piece visible.", { images: "Required." });
}
admin.get("/products", async (req, res) => {
  const { page, size } = pageOf(req.query);
  const where: Record<string, any> = {};
  if (req.query.q) where.$or = [{ name: rx(req.query.q) }, { sku: rx(req.query.q) }];
  if (req.query.category) where.category = String(req.query.category);
  if (req.query.stock === "low") Object.assign(where, { stock: { $lte: 5 }, price: { $gt: 0 } });
  const [items, total] = await Promise.all([Product.find(where).sort({ updatedAt: -1, _id: 1 }).skip((page - 1) * size).limit(size), Product.countDocuments(where)]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / size)) });
});
admin.get("/products/:id", async (req, res) => {
  const product = await Product.findById(idParam(req));
  if (!product) throw notFound("That product");
  res.json({ product });
});
admin.post("/products", async (req, res) => {
  const b = parse(productBody, req.body);
  await checkRefs(b);
  res.status(201).json({ product: await Product.create(b) });
});
admin.put("/products/:id", async (req, res) => {
  const b = parse(productBody, req.body);
  await checkRefs(b);
  const product = await Product.findByIdAndUpdate(idParam(req), b, { returnDocument: "after", runValidators: true });
  if (!product) throw notFound("That product");
  res.json({ product });
});
admin.patch("/products/:id", async (req, res) => {
  const b = parse(z.object({ stock: z.number().int().min(0).max(100000), price: z.number().int().min(0), mrp: z.number().int().min(0), active: z.boolean() }).partial(), req.body);
  const product = await Product.findById(idParam(req));
  if (!product) throw notFound("That product");
  product.set(b);
  if (product.mrp && product.mrp < product.price) throw new HttpError(422, "The original price cannot be lower than the selling price.");
  await product.save();
  res.json({ product });
});
admin.delete("/products/:id", async (req, res) => {
  const p = await Product.findByIdAndDelete(idParam(req));
  if (!p) throw notFound("That product");
  await Review.deleteMany({ product: p._id });
  res.json({ ok: true });
});

/* ── Categories and collections ── */
const taxonomy = {
  name: z.string().trim().min(2, "Enter a name.").max(60), slug, tagline: z.string().trim().max(160).default(""), image: asset.or(z.literal("")).default(""),
  order: z.number().int().min(0).max(999).default(0), active: z.boolean().default(true),
};
function crud(path: string, M: any, body: z.ZodType<any>, field: string, label: string) {
  admin.get(`/${path}`, async (_req, res) => {
    const [items, counts] = await Promise.all([M.find().sort({ order: 1 }).lean(), Product.aggregate([{ $group: { _id: `$${field}`, n: { $sum: 1 } } }])]);
    const n = new Map(counts.map((c) => [c._id, c.n]));
    res.json({ items: items.map((i: any) => ({ ...i, products: n.get(i.slug) ?? 0 })) });
  });
  admin.post(`/${path}`, async (req, res) => void res.status(201).json({ item: await M.create(parse(body, req.body)) }));
  admin.put(`/${path}/:id`, async (req, res) => {
    const b = parse(body, req.body);
    const old = await M.findByIdAndUpdate(idParam(req), b, { returnDocument: "before", runValidators: true });
    if (!old) throw notFound(label);
    if (old.slug !== b.slug) await Product.updateMany({ [field]: old.slug }, { [field]: b.slug });
    res.json({ item: await M.findById(old._id) });
  });
  admin.delete(`/${path}/:id`, async (req, res) => {
    const item = await M.findById(idParam(req));
    if (!item) throw notFound(label);
    const used = await Product.countDocuments({ [field]: item.slug });
    if (used) throw new HttpError(409, `${used} product${used > 1 ? "s" : ""} still use this. Move them first.`);
    await item.deleteOne();
    res.json({ ok: true });
  });
}
crud("categories", Category, z.object(taxonomy), "category", "That category");
crud("collections", Collection, z.object({ ...taxonomy, description: z.string().trim().max(600).default(""), tone: z.string().regex(/^#[0-9a-f]{6}$/i, "Use a hex colour.").default("#4a0d1c") }), "collectionSlug", "That collection");

/* ── Orders ── */
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["cancelled"], confirmed: ["quality_check", "shipped", "cancelled"], quality_check: ["shipped", "cancelled"], shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"], delivered: ["returned"], cancelled: [], returned: [],
};
const SAY: Partial<Record<OrderStatus, string>> = {
  quality_check: "is being inspected by our atelier", shipped: "is on its way", out_for_delivery: "is out for delivery today", delivered: "has been delivered", cancelled: "has been cancelled", returned: "has been returned",
};
admin.get("/orders", async (req, res) => {
  const { page, size } = pageOf(req.query);
  const where: Record<string, any> = {};
  if (ORDER_STATUSES.includes(req.query.status as OrderStatus)) where.status = req.query.status;
  if (req.query.status === "refund_due") where.paymentStatus = "refund_due";
  if (req.query.q) where.$or = [{ number: rx(req.query.q) }, { email: rx(req.query.q) }, { "address.name": rx(req.query.q) }];
  const [items, total] = await Promise.all([Order.find(where).sort({ createdAt: -1 }).skip((page - 1) * size).limit(size), Order.countDocuments(where)]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / size)) });
});
admin.get("/orders/:id", async (req, res) => {
  const order = await Order.findById(idParam(req)).populate("user", "name email phone");
  if (!order) throw notFound("That order");
  res.json({ order, payments: await Payment.find({ order: order._id }), next: NEXT[order.status] });
});
admin.patch("/orders/:id", async (req, res) => {
  const b = parse(z.object({ status: z.enum(ORDER_STATUSES), note: z.string().trim().max(200).default(""), carrier: z.string().trim().max(60).default(""), trackingNumber: z.string().trim().max(60).default("") }), req.body);
  const current = await Order.findById(idParam(req));
  if (!current) throw notFound("That order");
  if (!NEXT[current.status].includes(b.status)) throw new HttpError(409, "The order cannot move to that status from where it is.");
  if (b.status === "shipped" && (!b.carrier || !b.trackingNumber)) throw new HttpError(422, "Add the courier and tracking number.", { trackingNumber: "Required." });
  let order;
  if (b.status === "cancelled") order = await cancelOrder(current._id, [current.status], b.note || "Cancelled by Rajani Jewels");
  else {
    order = await Order.findOneAndUpdate(
      { _id: current._id, status: current.status },
      { status: b.status, ...(b.status === "shipped" && { carrier: b.carrier, trackingNumber: b.trackingNumber }), $push: { history: { status: b.status, note: b.note } } },
      { returnDocument: "after" },
    );
    if (order && b.status === "delivered" && order.method === "cod") {
      await Payment.updateOne({ order: order._id, provider: "cod" }, { status: "captured" });
      order.paymentStatus = "paid";
      await order.save();
    }
    if (order && b.status === "returned") {
      await release(order.items);
      order.paymentStatus = "refund_due";
      await order.save();
    }
  }
  if (!order) throw new HttpError(409, "Someone else has just updated this order. Please reload.");
  const user = await User.findById(order.user);
  if (user && SAY[b.status]) {
    const track = b.status === "shipped" ? ` ${b.carrier} tracking number: ${b.trackingNumber}.` : "";
    await notify(user, `Order ${order.number} ${SAY[b.status]}`, `Your order ${SAY[b.status]}.${track}`, `/account/orders/${order.number}`);
  }
  res.json({ order, next: NEXT[order.status as OrderStatus] });
});
admin.post("/orders/:id/refund", async (req, res) => {
  const order = await Order.findOneAndUpdate({ _id: idParam(req), paymentStatus: "refund_due" }, { paymentStatus: "refunded" }, { returnDocument: "after" });
  if (!order) throw new HttpError(409, "There is no refund due on this order.");
  const payment = await Payment.findOne({ order: order._id, status: "captured" });
  try {
    if (payment?.provider === "razorpay") payment.refundId = (await refundPayment(payment.providerPaymentId!, payment.amount)).id;
  } catch (err) {
    await Order.updateOne({ _id: order._id }, { paymentStatus: "refund_due" });
    throw err;
  }
  if (payment) {
    payment.status = "refunded";
    await payment.save();
  }
  order.history.push({ status: order.status, note: payment?.provider === "razorpay" ? "Refund issued through Razorpay" : "Refund recorded" });
  await order.save();
  const user = await User.findById(order.user);
  if (user) await notify(user, `Refund for ${order.number}`, `A refund of ₹${order.total.toLocaleString("en-IN")} has been issued.`, `/account/orders/${order.number}`);
  res.json({ order });
});

/* ── Customers ── */
admin.get("/customers", async (req, res) => {
  const { page, size } = pageOf(req.query);
  const where = req.query.q ? { $or: [{ name: rx(req.query.q) }, { email: rx(req.query.q) }, { phone: rx(req.query.q) }] } : {};
  const [users, total] = await Promise.all([User.find(where).sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).lean(), User.countDocuments(where)]);
  const stats = await Order.aggregate([
    { $match: { user: { $in: users.map((u) => u._id) }, status: { $nin: ["pending_payment", "cancelled", "returned"] } } }, { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$total" } } },
  ]);
  const by = new Map(stats.map((s) => [String(s._id), s]));
  res.json({
    items: users.map((u) => ({ _id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, blocked: u.blocked, createdAt: u.createdAt, orders: by.get(String(u._id))?.orders ?? 0, spent: by.get(String(u._id))?.spent ?? 0 })),
    total, page, pages: Math.max(1, Math.ceil(total / size)),
  });
});
admin.patch("/customers/:id", async (req, res) => {
  const b = parse(z.object({ blocked: z.boolean(), role: z.enum(["customer", "admin"]) }).partial(), req.body);
  const target = idParam(req);
  if (target === String(req.user!._id)) throw new HttpError(409, "You cannot change your own access.");
  const user = await User.findByIdAndUpdate(target, { ...b, ...(b.blocked && { $inc: { tokenVersion: 1 } }) }, { returnDocument: "after" });
  if (!user) throw notFound("That customer");
  res.json({ ok: true });
});

/* ── Coupons ── */
const couponBody = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Use 3 to 20 letters and numbers."), description: z.string().trim().max(120).default(""), type: z.enum(["percent", "flat"]),
  value: z.number().int().min(1, "Enter a value."), minOrder: z.number().int().min(0).default(0), maxDiscount: z.number().int().min(0).default(0), usageLimit: z.number().int().min(0).default(0),
  perUser: z.number().int().min(0).default(1), expiresAt: z.coerce.date().nullable().default(null), active: z.boolean().default(true),
}).refine((c) => c.type === "flat" || c.value <= 90, { path: ["value"], message: "Percentage discounts can be at most 90." });
admin.get("/coupons", async (_req, res) => void res.json({ items: await Coupon.find().sort({ createdAt: -1 }) }));
admin.post("/coupons", async (req, res) => void res.status(201).json({ item: await Coupon.create(parse(couponBody, req.body)) }));
admin.put("/coupons/:id", async (req, res) => {
  const item = await Coupon.findByIdAndUpdate(idParam(req), parse(couponBody, req.body), { returnDocument: "after", runValidators: true });
  if (!item) throw notFound("That coupon");
  res.json({ item });
});
admin.delete("/coupons/:id", async (req, res) => {
  if (!(await Coupon.findByIdAndDelete(idParam(req)))) throw notFound("That coupon");
  res.json({ ok: true });
});

/* ── Reviews ── */
admin.get("/reviews", async (req, res) => {
  const { page, size } = pageOf(req.query);
  const where = ["pending", "approved", "rejected"].includes(String(req.query.status)) ? { status: String(req.query.status) as "pending" } : {};
  const [items, total] = await Promise.all([Review.find(where).sort({ createdAt: -1 }).skip((page - 1) * size).limit(size).populate("product", "name slug images"), Review.countDocuments(where)]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / size)) });
});
admin.patch("/reviews/:id", async (req, res) => {
  const b = parse(z.object({ status: z.enum(["pending", "approved", "rejected"]), featured: z.boolean() }).partial(), req.body);
  const r = await Review.findByIdAndUpdate(idParam(req), b, { returnDocument: "after" });
  if (!r) throw notFound("That review");
  await refreshRating(r.product);
  res.json({ ok: true });
});
admin.delete("/reviews/:id", async (req, res) => {
  const r = await Review.findByIdAndDelete(idParam(req));
  if (!r) throw notFound("That review");
  await refreshRating(r.product);
  res.json({ ok: true });
});

/* ── Inbox ── */
admin.get("/inbox", async (_req, res) => {
  const [messages, subscribers, count] = await Promise.all([Message.find().sort({ handled: 1, createdAt: -1 }).limit(100), Subscriber.find().sort({ createdAt: -1 }).limit(200), Subscriber.countDocuments()]);
  res.json({ messages, subscribers, count });
});
admin.patch("/inbox/:id", async (req, res) => {
  const b = parse(z.object({ handled: z.boolean() }), req.body);
  if (!(await Message.findByIdAndUpdate(idParam(req), b))) throw notFound("That message");
  res.json({ ok: true });
});
