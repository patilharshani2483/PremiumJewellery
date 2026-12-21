import { BRAND } from "../config";

const wa = (text: string) => `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(text)}`;

/** A WhatsApp message about one piece, worded as on the original site. */
export const askFor = (p: { name: string; sku?: string; slug: string }, size = "") =>
  wa(`Hi Rajani Jewels! I'd like to enquire about this piece:\n1. ${p.name}${p.sku ? ` (${p.sku})` : ""}${size ? `, size ${size}` : ""}\n   ${location.origin}/product/${p.slug}`);

/** The same for a piece that is only seen in a film. */
export const askForFilm = (id: string, label: string) => wa(`Hi Rajani Jewels! I'd like to enquire about the ${label.toLowerCase()} in this film:\n${location.origin}/films/video-${id}.mp4`);

export const chat = () => wa("Hi! I'm interested in your Products and would love to know more about it.");
