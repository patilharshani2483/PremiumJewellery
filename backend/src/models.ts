import mongoose, { Schema, Types, type InferSchemaType, type HydratedDocument } from "mongoose";

const opts = { timestamps: true } as const;
const ref = (name: string, required = true) => ({ type: Schema.Types.ObjectId, ref: name, required });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, default: "" },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["customer", "admin"], default: "customer", index: true },
  blocked: { type: Boolean, default: false },
  tokenVersion: { type: Number, default: 0 },
  resetHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },
}, opts);

const addressSchema = new Schema({
  user: { ...ref("User"), index: true },
  label: { type: String, default: "Home" },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  line1: { type: String, required: true },
  line2: { type: String, default: "" },
  city: { type: String, required: true },
  state: { type: String, required: true },
  pincode: { type: String, required: true },
  isDefault: { type: Boolean, default: false },
}, opts);

const imageSchema = new Schema({ src: { type: String, required: true }, small: { type: String, default: "" }, alt: { type: String, default: "" } }, { _id: false });

const categorySchema = new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  tagline: { type: String, default: "" },
  image: { type: String, default: "" },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, opts);

const collectionSchema = new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  tagline: { type: String, default: "" },
  description: { type: String, default: "" },
  image: { type: String, default: "" },
  tone: { type: String, default: "#4a0d1c" },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
}, opts);

const productSchema = new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, unique: true },
  category: { type: String, required: true, index: true },
  collectionSlug: { type: String, default: "", index: true },
  material: { type: String, enum: ["gold", "silver", "platinum", "other"], required: true, index: true },
  purity: { type: String, required: true },
  stone: { type: String, default: "None", index: true },
  stoneDetail: { type: String, default: "" },
  weight: { type: Number, default: 0 },
  dimensions: { type: String, default: "" },
  /** What kind of piece it is inside its category: polki-set, nath, brooch */
  type: { type: String, default: "", index: true },
  typeName: { type: String, default: "" },
  specs: { type: [new Schema({ label: { type: String, required: true }, value: { type: String, required: true } }, { _id: false })], default: [] },
  /** Colours of the stones, for the finder */
  tones: { type: [String], default: [] },
  /** 0 means price on request: the piece can be asked about, not bought. */
  price: { type: Number, required: true, min: 0, index: true },
  mrp: { type: Number, default: 0 },
  blurb: { type: String, default: "" },
  description: { type: String, default: "" },
  sizes: { type: [String], default: [] },
  occasions: { type: [String], default: [], index: true },
  images: { type: [imageSchema], default: [] },
  video: { type: String, default: "" },
  design: { type: Schema.Types.Mixed, default: null },
  stock: { type: Number, default: 0, min: 0 },
  sold: { type: Number, default: 0 },
  isNewArrival: { type: Boolean, default: false, index: true },
  isBestseller: { type: Boolean, default: false, index: true },
  active: { type: Boolean, default: true, index: true },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
}, opts);

const lineSchema = new Schema({ product: ref("Product"), size: { type: String, default: "" }, qty: { type: Number, min: 1, max: 10, default: 1 } }, { _id: false });
const cartSchema = new Schema({ user: { ...ref("User"), unique: true }, items: { type: [lineSchema], default: [] } }, opts);
const wishlistSchema = new Schema({ user: { ...ref("User"), unique: true }, products: [ref("Product")] }, opts);

export const ORDER_STATUSES = ["pending_payment", "confirmed", "quality_check", "shipped", "out_for_delivery", "delivered", "cancelled", "returned"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const orderSchema = new Schema({
  number: { type: String, required: true, unique: true },
  user: { ...ref("User"), index: true },
  email: { type: String, required: true },
  items: [new Schema({
    product: ref("Product"), slug: String, name: { type: String, required: true }, image: String, size: String,
    price: { type: Number, required: true }, qty: { type: Number, required: true },
  }, { _id: false })],
  address: { type: new Schema({ name: String, phone: String, line1: String, line2: String, city: String, state: String, pincode: String }, { _id: false }), required: true },
  subtotal: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  coupon: { type: String, default: "" },
  shipping: { type: Number, default: 0 },
  total: { type: Number, required: true },
  giftNote: { type: String, default: "" },
  method: { type: String, enum: ["razorpay", "cod"], required: true },
  paymentStatus: { type: String, enum: ["pending", "paid", "failed", "refund_due", "refunded"], default: "pending" },
  status: { type: String, enum: ORDER_STATUSES, required: true, index: true },
  history: [new Schema({ status: String, note: { type: String, default: "" }, at: { type: Date, default: Date.now } }, { _id: false })],
  carrier: { type: String, default: "" },
  trackingNumber: { type: String, default: "" },
  expectedBy: Date,
}, opts);
orderSchema.index({ createdAt: -1 });

const paymentSchema = new Schema({
  order: { ...ref("Order"), index: true },
  user: ref("User"),
  provider: { type: String, enum: ["razorpay", "cod"], required: true },
  amount: { type: Number, required: true },
  status: { type: String, enum: ["created", "captured", "failed", "refunded", "due_on_delivery", "void"], default: "created" },
  providerOrderId: { type: String, index: true, sparse: true },
  providerPaymentId: String,
  refundId: String,
  error: { type: String, default: "" },
}, opts);

const reviewSchema = new Schema({
  product: { ...ref("Product"), index: true },
  user: ref("User", false),
  author: { type: String, required: true },
  city: { type: String, default: "" },
  rating: { type: Number, min: 1, max: 5, required: true },
  title: { type: String, default: "" },
  body: { type: String, required: true },
  verified: { type: Boolean, default: false },
  featured: { type: Boolean, default: false },
  sample: { type: Boolean, default: false },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
}, opts);

const couponSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  description: { type: String, default: "" },
  type: { type: String, enum: ["percent", "flat"], required: true },
  value: { type: Number, required: true, min: 1 },
  minOrder: { type: Number, default: 0 },
  maxDiscount: { type: Number, default: 0 },
  usageLimit: { type: Number, default: 0 },
  perUser: { type: Number, default: 1 },
  used: { type: Number, default: 0 },
  expiresAt: Date,
  active: { type: Boolean, default: true },
}, opts);

const notificationSchema = new Schema({
  user: { ...ref("User"), index: true }, title: { type: String, required: true }, body: { type: String, default: "" }, link: { type: String, default: "" }, read: { type: Boolean, default: false },
}, opts);
const subscriberSchema = new Schema({ email: { type: String, required: true, unique: true, lowercase: true }, source: { type: String, default: "site" } }, opts);
const messageSchema = new Schema({ name: String, email: String, subject: String, body: String, handled: { type: Boolean, default: false } }, opts);

export const User = mongoose.model("User", userSchema);
export const Address = mongoose.model("Address", addressSchema);
export const Category = mongoose.model("Category", categorySchema);
export const Collection = mongoose.model("Collection", collectionSchema);
export const Product = mongoose.model("Product", productSchema);
export const Cart = mongoose.model("Cart", cartSchema);
export const Wishlist = mongoose.model("Wishlist", wishlistSchema);
export const Order = mongoose.model("Order", orderSchema);
export const Payment = mongoose.model("Payment", paymentSchema);
export const Review = mongoose.model("Review", reviewSchema);
export const Coupon = mongoose.model("Coupon", couponSchema);
export const Notification = mongoose.model("Notification", notificationSchema);
export const Subscriber = mongoose.model("Subscriber", subscriberSchema);
export const Message = mongoose.model("Message", messageSchema);

export type ProductT = InferSchemaType<typeof productSchema> & { _id: Types.ObjectId };
export type OrderDoc = HydratedDocument<InferSchemaType<typeof orderSchema>>;
export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;

export async function refreshRating(product: unknown) {
  const [r] = await Review.aggregate([
    { $match: { product: new Types.ObjectId(String(product)), status: "approved" } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
  ]);
  await Product.updateOne({ _id: product }, { rating: r ? Math.round(r.avg * 10) / 10 : 0, reviewCount: r?.n ?? 0 });
}
