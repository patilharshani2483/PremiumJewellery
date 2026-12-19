import bcrypt from "bcryptjs";
import { env } from "../env.ts";
import { Category, Collection, Coupon, Product, refreshRating, Review, User } from "../models.ts";
import { CATEGORIES, COLLECTIONS, PRODUCTS } from "./catalogue.ts";
import { SAMPLE_REVIEWS } from "./reviews.ts";

const photo = (n: string) => `/photos/${n}.webp`;
const PREFIX: Record<string, string> = { rings: "RG", earrings: "ER", necklaces: "NK", pendants: "PD", bracelets: "BR", bangles: "BG" };

export async function seed({ samples = false } = {}) {
  const insert = (M: any, key: string, docs: any[]) => M.bulkWrite(docs.map((d) => ({ updateOne: { filter: { [key]: d[key] }, update: { $setOnInsert: d }, upsert: true } })));
  await insert(Category, "slug", CATEGORIES.map(([slug, name, tagline, img], order) => ({ slug, name, tagline, image: photo(img), order, active: true })));
  await insert(Collection, "slug", COLLECTIONS.map(([slug, name, tagline, description, img, tone], order) => ({ slug, name, tagline, description, image: photo(img), tone, order, active: true })));
  await insert(Product, "slug", PRODUCTS.map((p, i) => ({
    slug: p.slug, name: p.name, sku: `PC-${PREFIX[p.category]}-${String(101 + i)}`, category: p.category, collectionSlug: p.collection, material: p.material, purity: p.purity,
    stone: p.stone, stoneDetail: p.stoneDetail, weight: p.weight, dimensions: p.dims, price: p.price, mrp: p.mrp ?? 0, blurb: p.blurb, description: p.story, sizes: p.sizes, occasions: p.occasions,
    images: ["front", "in a second light", "close up", "from another angle"].map((view, k) => ({ src: `/products/${p.slug}/${k + 1}.webp`, small: k < 2 ? `/products/${p.slug}/${k + 1}-s.webp` : "", alt: `${p.name}, ${view}` })),
    video: `/products/${p.slug}/film.mp4`, design: p.design, stock: p.stock, sold: 0, isNewArrival: Boolean(p.isNew), isBestseller: Boolean(p.best), active: true, rating: 0, reviewCount: 0,
  })));
  const year = new Date(Date.now() + 365 * 86400000);
  await insert(Coupon, "code", [
    { code: "WELCOME10", description: "10% off your first order, up to ₹5,000", type: "percent", value: 10, minOrder: 2000, maxDiscount: 5000, usageLimit: 0, perUser: 1, used: 0, active: true, expiresAt: year },
    { code: "SILVER500", description: "₹500 off orders above ₹5,000", type: "flat", value: 500, minOrder: 5000, maxDiscount: 0, usageLimit: 0, perUser: 3, used: 0, active: true, expiresAt: year },
    { code: "UTSAV5000", description: "₹5,000 off orders above ₹1,00,000", type: "flat", value: 5000, minOrder: 100000, maxDiscount: 0, usageLimit: 200, perUser: 1, used: 0, active: true, expiresAt: year },
  ]);
  if (env.adminEmail && env.adminPassword) {
    if (env.adminPassword.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
    await User.updateOne({ email: env.adminEmail }, { $setOnInsert: { name: "Rajani Jewels Admin", email: env.adminEmail, role: "admin", passwordHash: await bcrypt.hash(env.adminPassword, 12) } }, { upsert: true });
  } else console.warn("ADMIN_EMAIL and ADMIN_PASSWORD are not set, so no admin account was created.");

  if (samples && !(await Review.exists({ sample: true }))) {
    for (const [slug, author, city, rating, title, body, featured] of SAMPLE_REVIEWS) {
      const p = await Product.findOne({ slug });
      if (!p) continue;
      await Review.create({ product: p._id, author, city, rating, title, body, featured, sample: true, status: "approved" });
      await refreshRating(p._id);
    }
  }
  console.log(`Seeded: ${await Product.countDocuments()} products, ${await Category.countDocuments()} categories, ${await Collection.countDocuments()} collections.`);
}

export async function removeSamples() {
  const ids = await Review.distinct("product", { sample: true });
  const { deletedCount } = await Review.deleteMany({ sample: true });
  for (const id of ids) await refreshRating(id);
  console.log(`Removed ${deletedCount} sample reviews.`);
}
