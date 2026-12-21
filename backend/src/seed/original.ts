/**
 * The original Rajani Jewels catalogue in the shape this shop uses. Everything comes from the first site:
 * nothing is priced there, so every piece starts as "price on request" (price 0) until a price is set in the admin area.
 */
import { ORIGINALS, type Original } from "./original-products.ts";

export const GROUPS = [
  { slug: "necklace-set", name: "Necklace & Set", tagline: "Polki sets, necklaces, pendants & mangalsutra", face: "30401-1.jpeg" },
  { slug: "bangle-bracelet", name: "Bangle & Bracelet", tagline: "Bangles, bracelets & bajubandh", face: "29948-1.jpeg" },
  { slug: "earrings", name: "Earrings Collection", tagline: "Studs, drops & jhumkas", face: "30091-1.jpeg" },
  { slug: "rings-nose", name: "Rings & Nose Jewellery", tagline: "Women's rings, nath & nose pins", face: "31062-1.jpeg" },
  { slug: "traditional-bridal", name: "Traditional & Bridal", tagline: "Tika, sarpech, temple & Rajasthani jewellery", face: "30437-1.jpeg" },
  { slug: "mens", name: "Men's Jewellery", tagline: "Rings, bracelets, brooches & cufflinks", face: "30038-1.jpeg" },
];

/** name shown, the word added to a design name that does not say what it is, and the group it is sold under */
export const TYPES: Record<string, [name: string, noun: string, group: string]> = {
  bajubandh: ["Bajubandh", "Bajubandh", "bangle-bracelet"], bangle: ["Bangle", "Bangle", "bangle-bracelet"], bracelet: ["Bracelet", "Bracelet", "bangle-bracelet"],
  earrings: ["Earrings", "Earrings", "earrings"], jhumka: ["Jhumka", "Jhumka", "earrings"],
  "mens-ring": ["Men's Ring", "Ring", "mens"], "mens-bracelet": ["Men's Bracelet", "Bracelet", "mens"], brooch: ["Brooch", "Brooch", "mens"], "cuff-button": ["Cuff Button", "Cufflinks", "mens"],
  "gemstone-jewellery": ["Gemstone Jewellery", "", "necklace-set"], mangalsutra: ["Mangalsutra", "Mangalsutra", "necklace-set"], necklace: ["Necklace", "Necklace", "necklace-set"],
  "pearl-jewellery": ["Pearl Jewellery", "", "necklace-set"], pendant: ["Pendant", "Pendant", "necklace-set"], "pendant-set": ["Pendant Set", "Pendant Set", "necklace-set"], "polki-set": ["Polki Set", "Polki Set", "necklace-set"],
  "womens-ring": ["Women's Ring", "Ring", "rings-nose"], nath: ["Nath", "Nath", "rings-nose"], "nose-pin": ["Nose Pin", "Nose Pin", "rings-nose"],
  anklet: ["Anklet", "Anklet", "traditional-bridal"], "hip-hop-jewellery": ["Hip Hop Jewellery", "", "traditional-bridal"], "rajasthani-jewellery": ["Rajasthani Jewellery", "", "traditional-bridal"],
  sarpech: ["Sarpech", "Sarpech", "traditional-bridal"], "temple-jewellery": ["Temple Jewellery", "", "traditional-bridal"], tika: ["Tika", "Tika", "traditional-bridal"], "watch-gold": ["Watch Gold", "", "traditional-bridal"],
};

export const CRAFTS = [
  { slug: "polki-jewellery", name: "Polki Jewellery", tagline: "Timeless royal elegance", description: "Uncut diamond jewellery set in 22K & 18K gold with timeless royal elegance.", face: "30395-1.jpeg" },
  { slug: "diamond-jewellery", name: "Diamond Jewellery", tagline: "Classic, bridal and contemporary", description: "Certified brilliant-cut diamonds in classic, bridal, and contemporary designs.", face: "30236-1.jpeg" },
  { slug: "gemstone-jewellery", name: "Gemstone Jewellery", tagline: "Selected for beauty and character", description: "Natural rubies, emeralds, sapphires, pearls, and more, selected for beauty and character.", face: "31065-1.jpeg" },
  { slug: "gold-jewellery", name: "Gold Jewellery", tagline: "Weddings, gifting and daily elegance", description: "BIS hallmarked gold jewellery designed for weddings, gifting, and daily elegance.", face: "29945-1.jpeg" },
];

const OCCASIONS: Record<string, RegExp> = { bridal: /wedding|bridal|reception|engagement/i, party: /party/i, traditional: /traditional|festive/i, daily: /daily|office|casual|formal/i };
const HEIRLOOM = ["polki-set", "temple-jewellery", "tika", "sarpech", "nath", "rajasthani-jewellery"];
const TONES: Record<string, RegExp> = { white: /white|clear/i, green: /green|emerald/i, red: /red|ruby/i, blue: /blue|sapphire/i, pink: /pink/i, yellow: /yellow/i, pearl: /pearl/i };
const RING_SIZES = ["8", "10", "12", "14", "16", "18", "20", "22", "24"];
const BANGLE_SIZES = ["2.4", "2.6", "2.8"];
const NEW_COUNT = 16; // the newest listings carried the "New" badge

/** Films that show a piece from the catalogue. The other films of the first site were never tied to a listing; they live in the gallery. */
const FILMS: Record<string, string> = { "29988": "01", "29979": "09" };

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function toProduct(p: Original, i: number) {
  const attr = (k: string) => p.attrs.find(([l]) => l === k)?.[1] ?? "";
  const [typeName, noun, group] = TYPES[p.type];
  const metal = attr("Metal"), stoneText = attr("Stone Type") || (attr("Diamond Type") && "Diamond"), hallmarked = attr("Certification") === "BIS Hallmarked";
  const name = noun && !p.name.toLowerCase().includes(noun.toLowerCase().split(" ")[0]) ? `${p.name} ${noun}` : p.name;
  const stone = p.type === "pearl-jewellery" && !stoneText ? "Pearl" : p.type === "gemstone-jewellery" && !stoneText ? "Gemstone" : !stoneText ? "" : /^none/i.test(stoneText) ? "None"
    : /emerald/i.test(stoneText) ? "Emerald" : /ruby|sapphire|gemstone|kundan|bead/i.test(stoneText) ? "Gemstone" : /pearl/i.test(stoneText) ? "Pearl" : /diamond/i.test(stoneText) ? "Diamond" : "Gemstone";
  const material = /tone/i.test(metal) ? "other" : "gold";
  const bits = [metal && metal !== "Gold" && metal, stoneText && stone !== "None" && stoneText.toLowerCase()].filter(Boolean);
  const occasion = attr("Occasion");
  const seen = `${attr("Stone Color")} ${attr("Diamond Color")} ${attr("Stone Type")} ${p.type === "pearl-jewellery" ? "pearl" : ""}`;
  const film = FILMS[p.id];
  return {
    slug: `${slugify(name)}-${p.id}`, name, sku: `RJ-${p.id}`, category: group, type: p.type, typeName,
    collectionSlug: p.type === "polki-set" ? "polki-jewellery" : stone === "Diamond" ? "diamond-jewellery" : stone && stone !== "None" ? "gemstone-jewellery" : material === "gold" ? "gold-jewellery" : "",
    material, purity: metal || "Gold", stone, stoneDetail: attr("Stone Type"), weight: 0, dimensions: "", price: 0, mrp: 0, blurb: typeName,
    description: `Handcrafted ${typeName.toLowerCase()} by the karigars of Rajani Jewels in Surat${bits.length ? `, in ${bits.join(" with ")}` : ""}. ${hallmarked ? "BIS hallmarked gold. " : ""}Every piece can be customised in metal, size and stones. Send us an enquiry and our team will share the price, weight and delivery details.`,
    specs: p.attrs.map(([label, value]) => ({ label, value })),
    tones: Object.keys(TONES).filter((t) => TONES[t].test(seen)),
    sizes: /ring$/.test(p.type) ? RING_SIZES : ["bangle", "bracelet", "mens-bracelet"].includes(p.type) ? BANGLE_SIZES : [],
    occasions: occasion ? Object.keys(OCCASIONS).filter((k) => OCCASIONS[k].test(occasion)) : HEIRLOOM.includes(p.type) ? ["bridal", "traditional"] : [],
    images: p.photos.map((f, k) => ({ src: `/catalogue/${f}`, small: `/catalogue/${f.replace(/\.\w+$/, "-card.webp")}`, alt: k ? `${name}, view ${k + 1}` : name })),
    video: film ? `/films/video-${film}.mp4` : "", design: null, stock: 0, sold: 0, isNewArrival: i < NEW_COUNT, isBestseller: false, active: true, rating: 0, reviewCount: 0,
  };
}
export const originalProducts = () => ORIGINALS.map(toProduct);
