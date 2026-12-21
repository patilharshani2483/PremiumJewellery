import { env, razorpayReady } from "../env.ts";
import { Coupon, Order, Product, type ProductT } from "../models.ts";

export interface LineInput { product: string; size: string; qty: number }

export const card = (p: ProductT) => ({
  id: String(p._id), slug: p.slug, name: p.name, category: p.category, collection: p.collectionSlug, material: p.material, purity: p.purity, stone: p.stone,
  price: p.price, mrp: p.mrp, blurb: p.blurb, images: p.images.slice(0, 2), sizes: p.sizes, stock: p.stock, isNew: p.isNewArrival, best: p.isBestseller,
  sku: p.sku, type: p.type ?? "", typeName: p.typeName ?? "", video: p.video,
  rating: p.rating, reviewCount: p.reviewCount, has3d: Boolean(p.design),
});

export async function checkCoupon(code: string, subtotal: number, userId?: unknown) {
  const c = await Coupon.findOne({ code: code.trim().toUpperCase(), active: true });
  const no = (message: string) => ({ ok: false as const, code: code.toUpperCase(), discount: 0, message });
  if (!c || (c.expiresAt && c.expiresAt < new Date())) return no("This code is not valid or has expired.");
  if (c.usageLimit && c.used >= c.usageLimit) return no("This code has been fully redeemed.");
  if (subtotal < c.minOrder) return no(`Add ₹${(c.minOrder - subtotal).toLocaleString("en-IN")} more to use ${c.code}.`);
  if (userId && c.perUser) {
    const used = await Order.countDocuments({ user: userId, coupon: c.code, status: { $ne: "cancelled" } });
    if (used >= c.perUser) return no("You have already used this code.");
  }
  let discount = c.type === "percent" ? Math.floor((subtotal * c.value) / 100) : c.value;
  if (c.maxDiscount) discount = Math.min(discount, c.maxDiscount);
  discount = Math.min(discount, subtotal - 1);
  return { ok: true as const, code: c.code, discount, message: c.description || "Applied" };
}

/** The only place totals are worked out. Prices always come from the database, never from the browser. */
export async function quote(lines: LineInput[], couponCode = "", userId?: unknown) {
  const merged = new Map<string, LineInput>();
  for (const l of lines) {
    const key = `${l.product}|${l.size}`;
    const m = merged.get(key);
    if (m) m.qty = Math.min(10, m.qty + l.qty);
    else merged.set(key, { ...l });
  }
  const found = await Product.find({ _id: { $in: [...merged.values()].map((l) => l.product) }, active: true, price: { $gt: 0 } }).lean<ProductT[]>();
  const byId = new Map(found.map((p) => [String(p._id), p]));
  const left = new Map(found.map((p) => [String(p._id), p.stock]));
  const items = [...merged.values()].flatMap((l) => {
    const p = byId.get(l.product);
    if (!p || !p.price || (p.sizes.length && !p.sizes.includes(l.size))) return [];
    const remaining = left.get(l.product)!;
    left.set(l.product, remaining - l.qty);
    return [{ product: card(p), size: p.sizes.length ? l.size : "", qty: l.qty, lineTotal: p.price * l.qty, available: remaining >= l.qty }];
  });
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const savings = items.reduce((s, i) => s + Math.max(0, (i.product.mrp || 0) - i.product.price) * i.qty, 0);
  const coupon = couponCode && subtotal ? await checkCoupon(couponCode, subtotal, userId) : null;
  const discount = coupon?.discount ?? 0;
  const shipping = !items.length || subtotal - discount >= env.freeShippingOver ? 0 : env.shippingFee;
  const total = subtotal - discount + shipping;
  return {
    items, subtotal, savings, coupon, discount, shipping, total, freeShippingOver: env.freeShippingOver,
    methods: { razorpay: razorpayReady(), cod: !env.codLimit || total <= env.codLimit, codLimit: env.codLimit },
  };
}
export type Quote = Awaited<ReturnType<typeof quote>>;
