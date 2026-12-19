import crypto from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { env } from "../env.ts";
import { background } from "../lib/background.ts";
import { endSession, HttpError, parse, requireUser, startSession } from "../lib/http.ts";
import { esc, sendMail } from "../lib/mail.ts";
import { User, type UserDoc } from "../models.ts";

const relaxed = process.env.NODE_ENV === "test";
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: relaxed ? 1000 : 20, standardHeaders: true, legacyHeaders: false, skipSuccessfulRequests: true,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: relaxed ? 1000 : 8, standardHeaders: true, legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});

export const emailField = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address."));
const password = z.string().min(8, "Use at least 8 characters.").max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.").regex(/\d/, "Include at least one number.");
export const phoneField = z.string().trim().regex(/^(\+91[ -]?)?[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number.");
const nameField = z.string().trim().min(2, "Enter your name.").max(80);
export const publicUser = (u: UserDoc) => ({ id: String(u._id), name: u.name, email: u.email, phone: u.phone, role: u.role });
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
/** Compared against when the email is unknown, so both cases take the same time. */
const DUMMY = bcrypt.hashSync("not-a-real-password", 12);

export const auth = Router();

auth.get("/me", (req, res) => void res.json({ user: req.user ? publicUser(req.user) : null }));

auth.post("/register", limiter, async (req, res) => {
  const b = parse(z.object({ name: nameField, email: emailField, password, phone: phoneField.or(z.literal("")).default("") }), req.body);
  if (await User.exists({ email: b.email }))
    throw new HttpError(409, "An account with this email already exists.", { email: "Already registered. Try signing in." });
  const user = (await User.create({ name: b.name, email: b.email, phone: b.phone, passwordHash: await bcrypt.hash(b.password, 12) })) as UserDoc;
  startSession(res, user);
  background(sendMail(user.email, "Welcome to Rajani Jewels", `<p>Dear ${esc(user.name)}, your account is ready. Use <b>WELCOME10</b> for 10% off your first order.</p>`, { label: "START EXPLORING", href: `${env.site}/shop` }));
  res.status(201).json({ user: publicUser(user) });
});

auth.post("/login", limiter, async (req, res) => {
  const b = parse(z.object({ email: emailField, password: z.string().min(1, "Enter your password.").max(200) }), req.body);
  const user = (await User.findOne({ email: b.email }).select("+passwordHash")) as UserDoc | null;
  const ok = await bcrypt.compare(b.password, user?.passwordHash ?? DUMMY);
  if (!user || !ok) throw new HttpError(401, "That email and password do not match.");
  if (user.blocked) throw new HttpError(403, "This account has been suspended. Please contact us.");
  startSession(res, user);
  res.json({ user: publicUser(user) });
});

auth.post("/logout", (_req, res) => {
  endSession(res);
  res.json({ ok: true });
});

auth.post("/forgot", resetLimiter, async (req, res) => {
  const { email } = parse(z.object({ email: emailField }), req.body);
  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    await User.updateOne({ _id: user._id }, { resetHash: sha(token), resetExpires: new Date(Date.now() + 30 * 60 * 1000) });
    background(sendMail(email, "Reset your password", "<p>Use the link below within 30 minutes. If you did not ask for this, you can ignore it.</p>", {
      label: "CHOOSE A NEW PASSWORD", href: `${env.site}/reset-password?token=${token}`,
    }));
  }
  res.json({ message: "If that email has an account, a reset link is on its way." });
});

auth.post("/reset", resetLimiter, async (req, res) => {
  const b = parse(z.object({ token: z.string().regex(/^[a-f0-9]{64}$/, "This link is not valid."), password }), req.body);
  const user = (await User.findOneAndUpdate(
    { resetHash: sha(b.token), resetExpires: { $gt: new Date() } },
    { passwordHash: await bcrypt.hash(b.password, 12), $unset: { resetHash: 1, resetExpires: 1 }, $inc: { tokenVersion: 1 } },
    { returnDocument: "after" },
  )) as UserDoc | null;
  if (!user) throw new HttpError(400, "This link has expired. Please request a new one.");
  if (user.blocked) throw new HttpError(403, "This account has been suspended. Please contact us.");
  startSession(res, user);
  res.json({ user: publicUser(user) });
});

auth.patch("/me", requireUser, async (req, res) => {
  const b = parse(z.object({ name: nameField, phone: phoneField.or(z.literal("")) }), req.body);
  const user = (await User.findByIdAndUpdate(req.user!._id, b, { returnDocument: "after" })) as UserDoc;
  res.json({ user: publicUser(user) });
});

auth.post("/password", limiter, requireUser, async (req, res) => {
  const b = parse(z.object({ current: z.string().min(1, "Enter your current password."), password }), req.body);
  const user = (await User.findById(req.user!._id).select("+passwordHash")) as UserDoc;
  if (!(await bcrypt.compare(b.current, user.passwordHash))) throw new HttpError(400, "Your current password is not correct.", { current: "Not correct." });
  user.passwordHash = await bcrypt.hash(b.password, 12);
  user.tokenVersion += 1;
  await user.save();
  startSession(res, user);
  res.json({ ok: true });
});
