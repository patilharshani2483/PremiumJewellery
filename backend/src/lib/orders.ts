import crypto from "node:crypto";
import { env } from "../env.ts";
import { Cart, Coupon, Order, Payment, Product, User, type OrderDoc, type OrderStatus } from "../models.ts";
import { HttpError } from "./http.ts";
import { notify } from "./mail.ts";
import * as razorpay from "./razorpay.ts";

type Line = { product: unknown; qty: number; name?: string };

/** Takes stock line by line with a conditional update, and puts everything back if any line falls short. */
export async function reserve(items: Line[]) {
  const taken: Line[] = [];
  for (const i of items) {
    const ok = await Product.findOneAndUpdate({ _id: i.product, active: true, stock: { $gte: i.qty } }, { $inc: { stock: -i.qty, sold: i.qty } });
    if (!ok) {
      await release(taken);
      throw new HttpError(409, `${i.name ?? "A piece in your bag"} is no longer available in that quantity.`);
    }
    taken.push(i);
  }
}
export async function release(items: Line[]) {
  for (const i of items) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty, sold: -i.qty } });
}
export async function claimCoupon(code: string) {
  const ok = await Coupon.findOneAndUpdate(
    { code, active: true, $or: [{ usageLimit: 0 }, { $expr: { $lt: ["$used", "$usageLimit"] } }] },
    { $inc: { used: 1 } },
  );
  if (!ok) throw new HttpError(409, "This code has been fully redeemed.");
}
export const unclaimCoupon = (code: string) => Coupon.updateOne({ code, used: { $gt: 0 } }, { $inc: { used: -1 } });

export const orderNumber = () => {
  const ymd = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `RJ${ymd}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

/** Marks a Razorpay order paid. Safe to call twice: the browser callback and the webhook both land here. */
export async function settle(providerOrderId: string, providerPaymentId: string) {
  const payment = await Payment.findOne({ provider: "razorpay", providerOrderId });
  if (!payment) throw new HttpError(404, "We could not match this payment to an order.");
  const existing = await Order.findById(payment.order);
  if (!existing) throw new HttpError(404, "Order not found.");
  if (payment.status === "captured" || payment.status === "refunded") return existing;

  let remote = await razorpay.fetchPayment(providerPaymentId);
  if (remote.order_id !== providerOrderId || remote.amount !== payment.amount * 100 || remote.currency !== "INR")
    throw new HttpError(400, "Payment details do not match this order.");
  if (remote.status === "authorized") remote = await razorpay.capturePayment(providerPaymentId, remote.amount);
  if (remote.status !== "captured") throw new HttpError(402, "This payment has not been completed.");

  const won = await Payment.findOneAndUpdate(
    { _id: payment._id, status: { $nin: ["captured", "refunded"] } },
    { status: "captured", providerPaymentId, error: "" },
  );
  if (!won) return (await Order.findById(payment.order))!;

  const order = await Order.findOneAndUpdate(
    { _id: payment.order, status: "pending_payment" },
    { status: "confirmed", paymentStatus: "paid", $push: { history: { status: "confirmed", note: "Payment received" } } },
    { returnDocument: "after" },
  );
  if (order) {
    await afterConfirm(order as OrderDoc);
    return order;
  }
  // Paid after the reservation lapsed: the stock has gone back on sale, so the money is owed back.
  return (await Order.findByIdAndUpdate(
    payment.order,
    { paymentStatus: "refund_due", $push: { history: { status: "cancelled", note: "Payment arrived after the order lapsed. Refund due." } } },
    { returnDocument: "after" },
  ))!;
}

export async function afterConfirm(order: OrderDoc) {
  await Cart.updateOne({ user: order.user }, { items: [] });
  const user = await User.findById(order.user);
  if (user)
    await notify(
      user,
      `Order ${order.number} confirmed`,
      `Thank you. Your order of ₹${order.total.toLocaleString("en-IN")} is confirmed and our atelier has begun preparing it.`,
      `/account/orders/${order.number}`,
    );
}

/** Cancels once, returning stock and the coupon. Returns null if the order was no longer in one of `from`. */
export async function cancelOrder(id: unknown, from: OrderStatus[], note: string) {
  const order = await Order.findOneAndUpdate(
    { _id: id, status: { $in: from } },
    { status: "cancelled", $push: { history: { status: "cancelled", note } } },
    { returnDocument: "after" },
  );
  if (!order) return null;
  await release(order.items);
  if (order.coupon) await unclaimCoupon(order.coupon);
  if (order.paymentStatus === "paid") order.paymentStatus = "refund_due";
  else {
    order.paymentStatus = "failed";
    await Payment.updateMany({ order: order._id, status: { $in: ["created", "due_on_delivery", "failed"] } }, { status: "void" });
  }
  await order.save();
  return order;
}

export async function sweepUnpaid(olderThanMs = 30 * 60 * 1000) {
  const stale = await Order.find({ status: "pending_payment", createdAt: { $lt: new Date(Date.now() - olderThanMs) } }).select("_id");
  for (const o of stale) await cancelOrder(o._id, ["pending_payment"], "Payment was not completed in time");
  return stale.length;
}

export const checkoutParams = (order: OrderDoc, providerOrderId: string) => ({
  key: env.razorpay.id, orderId: providerOrderId, amount: order.total * 100, currency: "INR",
});
