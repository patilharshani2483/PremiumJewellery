/** Everything the business should confirm before launch lives here. Empty contact fields stay hidden on the site. */
export const BRAND = {
  email: "sales@rajanijewels.com",
  phone: "+91 85294 12560",
  whatsapp: "918529412560",
  hours: "",
  address: "518, 5th Floor, Shashwat, Pipla Sheri, Mahidharpura, Surat – 395003, Gujarat, India",
  map: "https://www.google.com/maps/search/?api=1&query=518%2C%205th%20Floor%2C%20Shashwat%2C%20Pipla%20Sheri%2C%20Mahidharpura%2C%20Surat%20395003",
  legalName: "Rajani Jewels",
  tagline: "Handcrafted Gold, Polki, Diamond & Gemstone Jewellery",
  film: "https://www.youtube.com/watch?v=v4LtXgAx-pY",
  social: {
    Instagram: "https://www.instagram.com/rajanijewels/",
    Facebook: "https://www.facebook.com/Rajanijorwal28",
    YouTube: "https://www.youtube.com/@rajanijorwal3843",
  },
};

export const ANNOUNCEMENTS = [
  { text: "Free delivery on all products across India", to: "/help#delivery" },
  { text: "Handcrafted Gold, Polki, Diamond & Gemstone Jewellery", to: "/shop" },
  { text: "Made in Surat, Crafted for the World", to: "/about" },
];

export interface NavItem {
  label: string;
  to: string;
  image: string;
  caption: string;
  groups: { title: string; links: [label: string, to: string][] }[];
}
const kinds = (group: string, list: [string, string][]) => list.map(([l, t]) => [l, `/shop/${group}?type=${t}`] as [string, string]);
const moments = (group: string) => ({ title: "By moment", links: [["Wedding & bridal", "bridal"], ["Party wear", "party"], ["Traditional & festive", "traditional"], ["Daily & office", "daily"]].map(([l, o]) => [l, `/shop/${group}?occasion=${o}`] as [string, string]) });
const pic = (id: string) => `/catalogue/${id}-1-card.webp`;

export const NAV: NavItem[] = [
  { label: "New Arrivals", to: "/shop/new-arrivals", image: pic("31070"), caption: "", groups: [
    { title: "Just in", links: [["All new pieces", "/shop/new-arrivals"], ["New rings", "/shop/new-arrivals?category=rings-nose"], ["New earrings", "/shop/new-arrivals?category=earrings"]] },
    { title: "Also see", links: [["Designs in motion", "/gallery"], ["Everything", "/shop"]] }] },
  { label: "Necklaces", to: "/shop/necklace-set", image: pic("30401"), caption: "", groups: [
    { title: "By type", links: kinds("necklace-set", [["Necklaces", "necklace"], ["Polki sets", "polki-set"], ["Pendants", "pendant"], ["Pendant sets", "pendant-set"]]) },
    { title: "Also here", links: kinds("necklace-set", [["Mangalsutra", "mangalsutra"], ["Pearl jewellery", "pearl-jewellery"], ["Gemstone jewellery", "gemstone-jewellery"]]) }, moments("necklace-set")] },
  { label: "Bangles", to: "/shop/bangle-bracelet", image: pic("29948"), caption: "", groups: [
    { title: "By type", links: kinds("bangle-bracelet", [["Bangles", "bangle"], ["Bracelets", "bracelet"], ["Bajubandh", "bajubandh"]]) }, moments("bangle-bracelet")] },
  { label: "Earrings", to: "/shop/earrings", image: pic("30091"), caption: "", groups: [
    { title: "By type", links: kinds("earrings", [["Earrings", "earrings"], ["Jhumka", "jhumka"]]) }, moments("earrings")] },
  { label: "Rings", to: "/shop/rings-nose", image: pic("31062"), caption: "", groups: [
    { title: "By type", links: kinds("rings-nose", [["Women's rings", "womens-ring"], ["Nath", "nath"], ["Nose pins", "nose-pin"]]) }, moments("rings-nose")] },
  { label: "Bridal", to: "/shop/traditional-bridal", image: pic("30440"), caption: "", groups: [
    { title: "By type", links: kinds("traditional-bridal", [["Tika", "tika"], ["Sarpech", "sarpech"], ["Temple jewellery", "temple-jewellery"], ["Rajasthani jewellery", "rajasthani-jewellery"]]) },
    { title: "Also here", links: kinds("traditional-bridal", [["Anklets", "anklet"], ["Hip hop jewellery", "hip-hop-jewellery"], ["Watch gold", "watch-gold"]]) },
    { title: "For the big day", links: [["All bridal pieces", "/shop?occasion=bridal"], ["Polki", "/collections/polki-jewellery"]] }] },
  { label: "Men's Jewellery", to: "/shop/mens", image: pic("30038"), caption: "", groups: [
    { title: "By type", links: kinds("mens", [["Men's rings", "mens-ring"], ["Men's bracelets", "mens-bracelet"], ["Brooches", "brooch"], ["Cufflinks", "cuff-button"]]) }, moments("mens")] },
  { label: "Party Wear", to: "/collections/party-wear", image: pic("30386"), caption: "", groups: [
    { title: "Made to sparkle", links: ([["Necklaces", "necklace"], ["Pendant sets", "pendant-set"], ["Earrings", "earrings"], ["Rings", "womens-ring"], ["Bracelets", "bracelet"]] as const).map(([l, t]) => [l, `/shop?occasion=party&type=${t}`] as [string, string]) },
    { title: "See them all", links: [["The party wear book", "/collections/party-wear"], ["Every party piece", "/shop?occasion=party"]] }] },
  { label: "Collections", to: "/collections", image: pic("30395"), caption: "", groups: [
    { title: "The collections", links: [["Polki", "/collections/polki-jewellery"], ["Diamond", "/collections/diamond-jewellery"], ["Gemstone", "/collections/gemstone-jewellery"], ["Gold", "/collections/gold-jewellery"]] },
    { title: "More to see", links: [["Party wear", "/collections/party-wear"], ["Designs in motion", "/gallery"], ["Custom design", "/contact?subject=Custom%20design"]] }] },
];

const pick = (label: string) => NAV.find((n) => n.label === label)!;
/** The bar across the top on wide screens. The menu on small screens lists everything in NAV. */
export const MAIN_NAV: NavItem[] = [
  { label: "Jewellery", to: "/shop", image: pic("30236"), caption: "", groups: [
    { title: "By category", links: [["Necklace & set", "/shop/necklace-set"], ["Bangle & bracelet", "/shop/bangle-bracelet"], ["Earrings", "/shop/earrings"], ["Rings & nose", "/shop/rings-nose"], ["Traditional & bridal", "/shop/traditional-bridal"], ["Men's jewellery", "/shop/mens"]] },
    { title: "By craft", links: [["Diamond", "/shop/diamond-jewellery"], ["Gold", "/shop/gold-jewellery"], ["Gemstone", "/shop/gemstone-jewellery"], ["Polki", "/collections/polki-jewellery"]] },
    { title: "To begin with", links: [["Everything", "/shop"], ["Designs in motion", "/gallery"], ["Custom design", "/contact?subject=Custom%20design"]] }] },
  ...["New Arrivals", "Party Wear", "Necklaces", "Earrings", "Rings", "Bridal", "Collections"].map(pick),
];

/** Special listing pages that are filters rather than categories. */
export const EDITS: Record<string, { title: string; intro: string; params: Record<string, string>; locked: string[]; image: string }> = {
  "new-arrivals": { title: "New Arrivals", intro: "The newest pieces from the karigars of Rajani Jewels.", params: { new: "1", sort: "newest" }, locked: [], image: "shadow-hoops" },
  bestsellers: { title: "Bestsellers", intro: "What our customers come back for.", params: { best: "1" }, locked: [], image: "chain-black" },
  "diamond-jewellery": { title: "Diamond Jewellery", intro: "Certified brilliant-cut diamonds in classic, bridal, and contemporary designs.", params: { stone: "Diamond" }, locked: ["stone"], image: "halo-dark" },
  "gold-jewellery": { title: "Gold Jewellery", intro: "BIS hallmarked gold jewellery designed for weddings, gifting, and daily elegance.", params: { material: "gold" }, locked: ["material"], image: "bands" },
  "gemstone-jewellery": { title: "Gemstone Jewellery", intro: "Natural rubies, emeralds, sapphires, pearls, and more, selected for beauty and character.", params: { stone: "Gemstone,Emerald,Pearl" }, locked: ["stone"], image: "sapphire-drops" },
};

export const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];

/** Editorial pictures are shown in two frames only: upright 4:5 and landscape 3:2. These photographs are landscape. */
const LANDSCAPE = /\/(bands|book-rings|dark-portrait|flower-studs|halo-dark|pearl-box|red-lip|ring-box|rose-bracelet|temple-gold)(-s)?\.webp/;
export const frameOf = (src: string) => (LANDSCAPE.test(src) ? "wide" : "tall");
/** Where the jewellery sits in a photograph, so no crop cuts it off. */
const FOCUS: Record<string, string> = { "30038": "70% 60%", "30437": "62% 62%", "30401": "52% 40%", "30281": "50% 60%", "30200": "50% 55%", "aa-ear": "60% 22%", saree: "50% 9%", "chain-black": "50% 38%", magazine: "70% 45%", "halo-dark": "48% 50%", "flower-studs": "66% 50%", "bangles-yellow": "60% 62%", bride: "50% 12%", hands: "50% 45%", "layered-chains": "50% 100%", layers: "50% 70%", "neck-diamond": "60% 25%", "pendant-linen": "50% 45%", "sapphire-drops": "45% 50%", "shadow-hoops": "50% 92%", "pearl-box": "70% 50%", "temple-gold": "40% 50%", "rings-tray": "50% 30%" };
export const focusOf = (src: string) => FOCUS[src.match(/\/photos\/([\w-]+?)(-s)?\.webp$/)?.[1] ?? src.match(/\/catalogue\/(\d+)-/)?.[1] ?? ""];

/** Site photographs have an 800px version beside them; pictures uploaded in the admin area do not. */
export const small = (src: string) => (/^\/photos\/[\w-]+\.webp$/.test(src) ? src.replace(".webp", "-s.webp") : src);
/** The strongest photograph for each category. A picture uploaded in the admin area takes its place. */
const FACES: Record<string, string> = { earrings: "shadow-hoops", rings: "halo-dark", necklaces: "medallion", pendants: "layered-chains", bracelets: "magazine", bangles: "bangles-yellow", chatoyance: "chain-black", "monsoon-pearl": "pearl-box", "velvet-hour": "sapphire-drops", "first-light": "neck-diamond", "jaipur-garden": "rose-bracelet", utsav: "saree" };
export const face = (slug: string, image: string) => (image.startsWith("/photos/") && FACES[slug] ? `/photos/${FACES[slug]}.webp` : image);
/** The wide photograph behind the title of a category or collection. Product photographs are too small to fill a screen. */
const BANNERS: Record<string, string> = { "necklace-set": "medallion", "bangle-bracelet": "bangles-yellow", earrings: "aa-ear", "rings-nose": "halo-dark", "traditional-bridal": "temple-gold", mens: "chain-black", "polki-jewellery": "temple-gold", "diamond-jewellery": "halo-dark", "gemstone-jewellery": "sapphire-drops", "gold-jewellery": "bands" };
export const banner = (slug: string, image?: string) => (image?.startsWith("/catalogue/") && BANNERS[slug] ? `/photos/${BANNERS[slug]}.webp` : image);
/** Whole catalogue photographs have a softened 4:5 copy; films have a light silent one. */
export const isWhole = (src = "") => src.startsWith("/catalogue/");
export const lightFilm = (src: string) => (src.startsWith("/films/") ? src.replace(".mp4", "-s.mp4") : src);
