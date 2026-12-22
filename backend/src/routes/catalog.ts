import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { env, razorpayReady } from "../env.ts";
import { delivery } from "../lib/delivery.ts";
import { HttpError, notFound, parse, requireUser } from "../lib/http.ts";
import { card } from "../lib/pricing.ts";
import { Category, Collection, Coupon, Message, Order, Product, Review, Subscriber, type ProductT } from "../models.ts";
import { emailField } from "./auth.ts";

export const catalog = Router();

const writeLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: process.env.NODE_ENV === "test" ? 1000 : 20, standardHeaders: true, legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});
const list = (v: unknown) =>
  (Array.isArray(v) ? v : [v]).flatMap((x) => String(x ?? "").split(",")).map((s) => s.trim()).filter(Boolean).slice(0, 20);
const rx = (s: string) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

const SORT: Record<string, Record<string, 1 | -1>> = {
  featured: { isBestseller: -1, isNewArrival: -1, _id: 1 },
  newest: { isNewArrival: -1, createdAt: -1, _id: 1 },
  "price-asc": { price: 1, _id: 1 },
  "price-desc": { price: -1, _id: 1 },
  rating: { rating: -1, reviewCount: -1, _id: 1 },
  popular: { sold: -1, isBestseller: -1, _id: 1 },
};
const SEARCHED = ["name", "sku", "typeName", "specs.value", "category", "collectionSlug", "stone", "stoneDetail", "purity", "blurb", "occasions"];

catalog.get("/site", async (_req, res) => {
  const [categories, collections, counts] = await Promise.all([
    Category.find({ active: true }).sort({ order: 1 }).lean(),
    Collection.find({ active: true }).sort({ order: 1 }).lean(),
    Product.aggregate([{ $match: { active: true } }, { $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const n = new Map(counts.map((c) => [c._id, c.n]));
  res.set("Cache-Control", "public, max-age=30");
  res.json({
    categories: categories.map((c) => ({ slug: c.slug, name: c.name, tagline: c.tagline, image: c.image || "/photos/stones-s.webp", count: n.get(c.slug) ?? 0 })),
    collections: collections.map((c) => ({ slug: c.slug, name: c.name, tagline: c.tagline, description: c.description, image: c.image || "/photos/stones-s.webp", tone: c.tone })),
    payments: { razorpay: razorpayReady() },
    freeShippingOver: env.freeShippingOver,
  });
});

catalog.get("/products", async (req, res) => {
  const q = req.query;
  const base: Record<string, any> = { active: true };
  const text = String(q.q ?? "").trim().slice(0, 60);
  if (text) {
    base.$and = text.split(/\s+/).slice(0, 6).map((w) => {
      const r = rx(w.length > 4 ? w.replace(/s$/i, "") : w);
      return { $or: SEARCHED.map((f) => ({ [f]: r })) };
    });
  }
  if (q.category) base.category = { $in: list(q.category) };
  if (q.new === "1") base.isNewArrival = true;
  if (q.best === "1") base.isBestseller = true;

  const filters: Record<string, any> = {};
  if (q.type) filters.type = { $in: list(q.type) };
  if (q.collection) filters.collectionSlug = { $in: list(q.collection) };
  if (q.material) filters.material = { $in: list(q.material) };
  if (q.stone) filters.stone = { $in: list(q.stone) };
  if (q.occasion) filters.occasions = { $in: list(q.occasion) };
  if (q.tone) filters.tones = { $in: list(q.tone) };
  if (q.sale === "1") filters.$expr = { $and: [{ $gt: ["$price", 0] }, { $gt: ["$mrp", "$price"] }] };
  const min = Number(q.min) || 0;
  const max = Number(q.max) || 0;
  if (min || max) filters.price = { $gte: Math.max(1, min), ...(max && { $lte: max }) };

  const limit = Math.min(48, Math.max(1, Math.floor(Number(q.limit) || 12)));
  const page = Math.max(1, Math.floor(Number(q.page) || 1));
  const where = { ...base, ...filters };
  const facet = (field: string, unwind = false): any[] => [
    ...(unwind ? [{ $unwind: `$${field}` }] : []), { $group: { _id: `$${field}`, n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } },
  ];
  const { tones: _tone, ...notTone } = filters; // stone colours are counted under every other choice, so a page can offer only colours that have pieces
  const sort = SORT[String(q.sort)] ?? SORT.featured;
  const [items, total, [facets]] = await Promise.all([
    // Sorted by price, pieces without one come last.
    Product.aggregate<ProductT>([{ $match: where }, ...("price" in sort ? [{ $addFields: { ask: { $eq: ["$price", 0] } } }] : []), { $sort: { ...("price" in sort && { ask: 1 }), ...sort } }, { $skip: (page - 1) * limit }, { $limit: limit }] as any[]),
    Product.countDocuments(where),
    Product.aggregate([{ $match: base }, { $facet: {
      category: facet("category"), type: [{ $match: { type: { $gt: "" } } }, { $group: { _id: "$type", n: { $sum: 1 }, name: { $first: "$typeName" } } }, { $sort: { n: -1, _id: 1 } }], collection: facet("collectionSlug"), material: facet("material"), stone: facet("stone"), occasion: facet("occasions", true),
      price: [{ $match: { price: { $gt: 0 } } }, { $group: { _id: null, min: { $min: "$price" }, max: { $max: "$price" } } }],
      tone: [{ $match: notTone }, ...facet("tones", true)],
    } }]),
  ]);
  const tidy = (a: { _id: string; n: number }[]) => a.filter((x) => x._id).map((x) => ({ value: x._id, count: x.n }));
  const range = facets.price[0] ?? { min: 0, max: 0 };
  res.json({
    items: items.map(card), total, page, pages: Math.max(1, Math.ceil(total / limit)),
    facets: {
      category: tidy(facets.category), type: facets.type.map((x: any) => ({ value: x._id, count: x.n, label: x.name })), collection: tidy(facets.collection), material: tidy(facets.material), stone: tidy(facets.stone),
      occasion: tidy(facets.occasion), tone: tidy(facets.tone), price: { min: range.min, max: range.max },
    },
  });
});

catalog.get("/products/:slug", async (req, res) => {
  const p = await Product.findOne({ slug: req.params.slug, active: true }).lean<ProductT>();
  if (!p) throw notFound("That piece");
  const [near, rest, reviews, dist, collection] = await Promise.all([
    Product.find({ active: true, _id: { $ne: p._id }, ...(p.type ? { type: p.type } : { collectionSlug: p.collectionSlug }) }).limit(4).lean<ProductT[]>(),
    Product.find({ active: true, _id: { $ne: p._id }, category: p.category }).limit(8).lean<ProductT[]>(),
    Review.find({ product: p._id, status: "approved" }).sort({ createdAt: -1 }).limit(30).lean(),
    Review.aggregate([{ $match: { product: p._id, status: "approved" } }, { $group: { _id: "$rating", n: { $sum: 1 } } }]),
    Collection.findOne({ slug: p.collectionSlug }).lean(),
  ]);
  const related = [...near, ...rest.filter((r) => !near.some((x) => String(x._id) === String(r._id)))].slice(0, 8);
  res.json({
    product: {
      ...card(p), specs: p.specs ?? [], images: p.images, video: p.video, description: p.description, stoneDetail: p.stoneDetail, weight: p.weight,
      dimensions: p.dimensions, occasions: p.occasions, design: p.design, collectionName: collection?.name ?? "",
    },
    related: related.map(card),
    reviews: reviews.map((r) => ({ id: String(r._id), author: r.author, city: r.city, rating: r.rating, title: r.title, body: r.body, verified: r.verified, sample: r.sample, at: r.createdAt })),
    ratings: [5, 4, 3, 2, 1].map((s) => dist.find((d) => d._id === s)?.n ?? 0),
  });
});

catalog.post("/products/:slug/reviews", writeLimiter, requireUser, async (req, res) => {
  const b = parse(z.object({
    rating: z.number().int().min(1, "Choose a rating.").max(5), title: z.string().trim().max(80).default(""),
    body: z.string().trim().min(10, "Tell us a little more (10 characters or more).").max(1500),
  }), req.body);
  const p = await Product.findOne({ slug: String(req.params.slug), active: true });
  if (!p) throw notFound("That piece");
  if (await Review.exists({ product: p._id, user: req.user!._id })) throw new HttpError(409, "You have already reviewed this piece.");
  const order = await Order.findOne({ user: req.user!._id, "items.product": p._id, status: "delivered" });
  await Review.create({ ...b, product: p._id, user: req.user!._id, author: req.user!.name, city: order?.address.city ?? "", verified: Boolean(order), status: "pending" });
  res.status(201).json({ message: "Thank you. Your review will appear once our team has read it." });
});

catalog.get("/reviews/featured", async (_req, res) => {
  const r = await Review.find({ status: "approved", featured: true }).sort({ createdAt: -1 }).limit(24)
    .populate<{ product: ProductT | null }>({ path: "product", select: "name slug images", match: { active: true } }).lean();
  res.json({
    reviews: r.filter((x) => x.product).slice(0, 8).map((x) => ({
      id: String(x._id), author: x.author, city: x.city, rating: x.rating, title: x.title, body: x.body, sample: x.sample,
      product: { name: x.product!.name, slug: x.product!.slug, image: x.product!.images[0]?.small },
    })),
  });
});

catalog.get("/coupons", async (_req, res) => {
  const c = await Coupon.find({ active: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }).sort({ minOrder: 1 }).limit(6).lean();
  res.json({ coupons: c.map((x) => ({ code: x.code, description: x.description, minOrder: x.minOrder })) });
});

catalog.get("/delivery/:pin", (req, res) => {
  const d = delivery(String(req.params.pin));
  if (!d) throw new HttpError(422, "Enter a valid 6-digit pincode.");
  res.json(d);
});

catalog.post("/newsletter", writeLimiter, async (req, res) => {
  const b = parse(z.object({ email: emailField, source: z.string().max(40).default("site") }), req.body);
  await Subscriber.updateOne({ email: b.email }, { $setOnInsert: b }, { upsert: true });
  res.json({ message: "You are on the list. Look out for our next letter." });
});

catalog.post("/contact", writeLimiter, async (req, res) => {
  const b = parse(z.object({
    name: z.string().trim().min(2, "Enter your name.").max(80), email: emailField, subject: z.string().trim().min(2, "Choose a subject.").max(120),
    body: z.string().trim().min(10, "Please add a few more details.").max(3000),
  }), req.body);
  await Message.create(b);
  res.status(201).json({ message: "Thank you. We have your note and will write back." });
});
