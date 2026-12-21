import bcrypt from "bcryptjs";
import { env } from "../env.ts";
import { Category, Collection, Coupon, Product, refreshRating, Review, User } from "../models.ts";
import { CATEGORIES, COLLECTIONS, PRODUCTS } from "./catalogue.ts";
import { CRAFTS, GROUPS, originalProducts } from "./original.ts";
import { SAMPLE_REVIEWS } from "./reviews.ts";

const photo = (n: string) => `/photos/${n}.webp`;
const PREFIX: Record<string, string> = { rings: "RG", earrings: "ER", necklaces: "NK", pendants: "PD", bracelets: "BR", bangles: "BG" };

const insert = (M: any, key: string, docs: any[]) => M.bulkWrite(docs.map((d) => ({ updateOne: { filter: { [key]: d[key] }, update: { $setOnInsert: d }, upsert: true } })));

/** The original Rajani Jewels catalogue. The first time it arrives, the design samples that stood in for it are hidden, not deleted: past orders still point to them. */
async function seedOriginal() {
  if (!(await Product.exists({ sku: /^RJ-/ }))) {
    const samples = { slug: { $in: PRODUCTS.map((p) => p.slug) }, sku: /^PC-/ };
    const { modifiedCount } = await Product.updateMany(samples, { active: false });
    await Category.updateMany({ slug: { $in: CATEGORIES.map(([slug]) => slug) } }, { active: false });
    await Collection.updateMany({ slug: { $in: COLLECTIONS.map(([slug]) => slug) } }, { active: false });
    const e = GROUPS.find((g) => g.slug === "earrings")!; // the one name both catalogues use
    await Category.updateOne({ slug: e.slug }, { name: e.name, tagline: e.tagline, image: `/catalogue/${e.face}`, order: 2, active: true });
    if (modifiedCount) console.log(`Hid ${modifiedCount} design samples. They can be shown again in the admin area.`);
  }
  await insert(Category, "slug", GROUPS.map(({ face, ...g }, order) => ({ ...g, image: `/catalogue/${face}`, order, active: true })));
  await insert(Collection, "slug", CRAFTS.map(({ face, ...c }, order) => ({ ...c, image: `/catalogue/${face}`, tone: "#4a3416", order, active: true })));
  const now = Date.now(), list = originalProducts();
  // Listed newest first, so each piece is a minute older than the one before it.
  await Product.bulkWrite(list.map((d, i) => ({ updateOne: { filter: { sku: d.sku }, update: { $setOnInsert: { ...d, createdAt: new Date(now - i * 60000), updatedAt: new Date(now - i * 60000) } }, upsert: true, timestamps: false } })) as any);
}

async function seedDemo() {
  await insert(Category, "slug", CATEGORIES.map(([slug, name, tagline, img], order) => ({ slug, name, tagline, image: photo(img), order, active: true })));
  await insert(Collection, "slug", COLLECTIONS.map(([slug, name, tagline, description, img, tone], order) => ({ slug, name, tagline, description, image: photo(img), tone, order, active: true })));
  await insert(Product, "slug", PRODUCTS.map((p, i) => ({
    slug: p.slug, name: p.name, sku: `PC-${PREFIX[p.category]}-${String(101 + i)}`, category: p.category, collectionSlug: p.collection, material: p.material, purity: p.purity,
    stone: p.stone, stoneDetail: p.stoneDetail, weight: p.weight, dimensions: p.dims, price: p.price, mrp: p.mrp ?? 0, blurb: p.blurb, description: p.story, sizes: p.sizes, occasions: p.occasions,
    images: ["front", "in a second light", "close up", "from another angle"].map((view, k) => ({ src: `/products/${p.slug}/${k + 1}.webp`, small: k < 2 ? `/products/${p.slug}/${k + 1}-s.webp` : "", alt: `${p.name}, ${view}` })),
    video: `/products/${p.slug}/film.mp4`, design: p.design, stock: p.stock, sold: 0, isNewArrival: Boolean(p.isNew), isBestseller: Boolean(p.best), active: true, rating: 0, reviewCount: 0,
  })));
}

/** `demo` loads the design samples in place of the real catalogue. The automated tests use it: they need priced pieces to buy. */
export async function seed({ samples = false, demo = false } = {}) {
  if (demo) await seedDemo(); else await seedOriginal();
  const year = new Date(Date.now() + 365 * 86400000);
  await insert(Coupon, "code", [
    { code: "WELCOME10", description: "10% off your first order, up to ₹5,000", type: "percent", value: 10, minOrder: 2000, maxDiscount: 5000, usageLimit: 0, perUser: 1, used: 0, active: true, expiresAt: year },
    { code: "SILVER500", description: "₹500 off orders above ₹5,000", type: "flat", value: 500, minOrder: 5000, maxDiscount: 0, usageLimit: 0, perUser: 3, used: 0, active: true, expiresAt: year },
    { code: "UTSAV5000", description: "₹5,000 off orders above ₹1,00,000", type: "flat", value: 5000, minOrder: 100000, maxDiscount: 0, usageLimit: 200, perUser: 1, used: 0, active: true, expiresAt: year },
  ]);
  await createAdmin();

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

async function createAdmin() {
  if (!env.adminEmail || !env.adminPassword) return console.warn("ADMIN_EMAIL and ADMIN_PASSWORD are not set, so no admin account was created.");
  if (env.adminPassword.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
  await User.updateOne({ email: env.adminEmail }, { $setOnInsert: { name: "Rajani Jewels Admin", email: env.adminEmail, role: "admin", passwordHash: await bcrypt.hash(env.adminPassword, 12) } }, { upsert: true });
}

/** A brand-new database gets the catalogue, and the first admin once those two settings exist. A shop already in use is left alone. */
export async function firstRun() {
  if (!(await Product.exists({})) && !(await Category.exists({}))) await seed();
  else if (env.adminEmail && env.adminPassword && !(await User.exists({ role: "admin" }))) await createAdmin();
}

export async function removeSamples() {
  const ids = await Review.distinct("product", { sample: true });
  const { deletedCount } = await Review.deleteMany({ sample: true });
  for (const id of ids) await refreshRating(id);
  console.log(`Removed ${deletedCount} sample reviews.`);
}
