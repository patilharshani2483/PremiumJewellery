import fs from "node:fs";
import path from "node:path";
import type { Request, Response } from "express";
import { env } from "./env.ts";
import { Category, Collection, Product } from "./models.ts";
import { esc } from "./lib/mail.ts";

export async function sitemap(_req: Request, res: Response) {
  const [products, categories, collections] = await Promise.all([
    Product.find({ active: true }).select("slug updatedAt").lean(), Category.find({ active: true }).select("slug").lean(), Collection.find({ active: true }).select("slug").lean(),
  ]);
  const urls = [
    ...["/", "/shop", "/shop/new-arrivals", "/shop/diamond-jewellery", "/shop/gold-jewellery", "/shop/gemstone-jewellery", "/collections", "/collections/party-wear", "/gallery", "/about", "/help", "/contact", "/privacy", "/terms"].map((loc) => ({ loc, mod: undefined as Date | undefined })),
    ...categories.map((c) => ({ loc: `/shop/${c.slug}`, mod: undefined })), ...collections.map((c) => ({ loc: `/collections/${c.slug}`, mod: undefined })),
    ...products.map((p) => ({ loc: `/product/${p.slug}`, mod: p.updatedAt })),
  ];
  res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${esc(env.site + u.loc)}</loc>${u.mod ? `<lastmod>${u.mod.toISOString().slice(0, 10)}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>`,
  );
}
export const robots = (_req: Request, res: Response) =>
  void res.type("text/plain").send(`User-agent: *\nDisallow: /account\nDisallow: /admin\nDisallow: /checkout\nDisallow: /bag\nDisallow: /api/\nAllow: /api/media/\n\nSitemap: ${env.site}/sitemap.xml\n`);

// Pages the client can show. Keep EDIT_PAGES in step with EDITS in frontend/src/config.ts.
const PAGES = new Set(["", "shop", "collections", "product", "bag", "checkout", "wishlist", "login", "register", "forgot-password", "reset-password", "account", "track", "about", "help", "contact", "gallery", "privacy", "terms", "admin"]);
const EDIT_PAGES = new Set(["new-arrivals", "bestsellers", "diamond-jewellery", "gold-jewellery", "gemstone-jewellery"]);

/** Serves the app shell with page-specific metadata, so link previews and crawlers see real titles. */
export function shell(dist: string) {
  const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
  return async (req: Request, res: Response) => {
    let title = "", description = "", image = "";
    const [, section = "", slug, extra] = req.path.split("/");
    let status = PAGES.has(section) && !(slug && extra && !["account", "admin"].includes(section)) ? 200 : 404;
    if (section === "product" && slug) {
      const p = await Product.findOne({ slug, active: true }).lean();
      if (p) [title, description, image] = [p.name, [p.blurb, p.purity, p.stoneDetail].filter(Boolean).join(". ").replace(/\.\. /g, ". "), p.images[0]?.src ?? ""];
      else status = 404;
    } else if ((section === "shop" || section === "collections") && slug) {
      const c = section === "shop" ? await Category.findOne({ slug }).lean() : await Collection.findOne({ slug }).lean();
      if (section === "collections" && slug === "party-wear") [title, description, image] = ["Party wear jewellery", "Party wear by Rajani Jewels, made to sparkle.", "/catalogue/30386-1.jpeg"];
      else if (c) [title, description, image] = [c.name, c.tagline, c.image];
      else if (section === "collections" || !EDIT_PAGES.has(slug)) status = 404;
    }
    const abs = image && (image.startsWith("/") ? env.site + image : image);
    let out = html.replace("</head>", `<link rel="canonical" href="${esc(env.site + req.path)}"></head>`);
    if (title) {
      out = out.replace(/<title>.*?<\/title>/s, () => `<title>${esc(title)} | Rajani Jewels</title>`)
        .replace(/(<meta name="description" content=")[^"]*/, (_m, a) => a + esc(description))
        .replace(/(<meta property="og:title" content=")[^"]*/, (_m, a) => a + esc(title)).replace(/(<meta property="og:description" content=")[^"]*/, (_m, a) => a + esc(description));
      if (abs) out = out.replace(/(<meta property="og:image" content=")[^"]*/, (_m, a) => a + esc(abs));
    }
    res.status(status).set("Cache-Control", "no-cache").type("html").send(out);
  };
}
