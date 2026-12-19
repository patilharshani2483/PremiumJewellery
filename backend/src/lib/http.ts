import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { ZodError, type ZodType } from "zod";
import { env, isProd } from "../env.ts";
import { User, type UserDoc } from "../models.ts";

declare global {
  namespace Express {
    interface Request { user?: UserDoc }
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}
export const notFound = (what = "That") => new HttpError(404, `${what} could not be found.`);

export function parse<T>(schema: ZodType<T>, value: unknown): T {
  const r = schema.safeParse(value ?? {});
  if (!r.success) throw r.error;
  return r.data;
}
export const isId = (v: unknown): v is string => typeof v === "string" && mongoose.isValidObjectId(v) && v.length === 24;
export function idParam(req: Request, name = "id") {
  const v = req.params[name];
  if (!isId(v)) throw notFound();
  return v;
}

const COOKIE = "perfcat_session";
const WEEK = 7 * 24 * 3600 * 1000;
export function startSession(res: Response, user: UserDoc) {
  const token = jwt.sign({ sub: String(user._id), v: user.tokenVersion }, env.jwt, { expiresIn: "7d", algorithm: "HS256" });
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: isProd && env.site.startsWith("https"), maxAge: WEEK, path: "/" });
}
export const endSession = (res: Response) => res.clearCookie(COOKIE, { path: "/" });

export const loadUser: RequestHandler = async (req, _res, next) => {
  const token = req.cookies?.[COOKIE];
  if (!token) return next();
  try {
    const p = jwt.verify(token, env.jwt, { algorithms: ["HS256"] }) as { sub: string; v: number };
    const user = await User.findById(p.sub);
    if (user && !user.blocked && user.tokenVersion === p.v) req.user = user as UserDoc;
  } catch (err) {
    if (!(err instanceof jwt.JsonWebTokenError)) return next(err);
  }
  next();
};
export const requireUser: RequestHandler = (req, _res, next) => next(req.user ? undefined : new HttpError(401, "Please sign in to continue."));
export const requireAdmin: RequestHandler = (req, _res, next) =>
  next(!req.user ? new HttpError(401, "Please sign in to continue.") : req.user.role === "admin" ? undefined : new HttpError(403, "You do not have access to this area."));

/** Cookies are SameSite=Lax; this also refuses writes that a browser says came from another site. */
export const sameOrigin: RequestHandler = (req, _res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (!origin) return next();
  let host = "";
  try { host = new URL(origin).host; } catch { /* opaque origin */ }
  if (host === req.get("host") || origin === env.site || (!isProd && /^localhost:\d+$/.test(host))) return next();
  next(new HttpError(403, "This request came from an unexpected place."));
};

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return void res.status(err.status).json({ message: err.message, fields: err.fields });
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const i of err.issues) fields[i.path.join(".") || "form"] ??= i.message;
    return void res.status(422).json({ message: Object.values(fields)[0] ?? "Please check the form.", fields });
  }
  if (err?.code === 11000) return void res.status(409).json({ message: `That ${Object.keys(err.keyPattern ?? { value: 1 })[0]} is already in use.` });
  if (err instanceof mongoose.Error.ValidationError) return void res.status(422).json({ message: Object.values(err.errors)[0].message });
  if (err?.name === "MulterError") return void res.status(413).json({ message: "That image is too large. The limit is 8 MB." });
  if (err?.type === "entity.parse.failed") return void res.status(400).json({ message: "Malformed request." });
  console.error(err);
  res.status(500).json({ message: "Something went wrong on our side. Please try again." });
}
