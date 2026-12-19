/** Everything the business should confirm before launch lives here. Empty contact fields stay hidden on the site. */
export const BRAND = {
  email: "",
  phone: "",
  hours: "Monday to Saturday, 10 am to 7 pm IST",
  address: "",
  legalName: "Rajani Jewels",
  returnDays: 15,
  social: {
    Instagram: "https://www.instagram.com/",
    Facebook: "https://www.facebook.com/",
    Pinterest: "https://www.pinterest.com/",
    YouTube: "https://www.youtube.com/",
  },
};

export const ANNOUNCEMENTS = [
  { text: "Free insured delivery on orders over ₹2,000", to: "/help#delivery" },
  { text: "10% off your first order with WELCOME10", to: "/shop" },
  { text: "Turn every piece in 3D before you choose it", to: "/shop/new-arrivals" },
];

export interface NavItem {
  label: string;
  to: string;
  image: string;
  caption: string;
  groups: { title: string; links: [label: string, to: string][] }[];
}
const price = (base: string, steps: [string, string][]) => ({ title: "By price", links: steps.map(([l, q]) => [l, `${base}?${q}`] as [string, string]) });

export const NAV: NavItem[] = [
  { label: "New Arrivals", to: "/shop/new-arrivals", image: "/products/chatoyant-crest-pendant/1-s.webp", caption: "The Chatoyant Crest", groups: [
    { title: "Just in", links: [["All new pieces", "/shop/new-arrivals"], ["New in rings", "/shop/new-arrivals?category=rings"], ["New in earrings", "/shop/new-arrivals?category=earrings"], ["New in bracelets", "/shop/new-arrivals?category=bracelets"]] },
    { title: "Also loved", links: [["Bestsellers", "/shop/bestsellers"], ["On offer", "/shop?sale=1"]] }] },
  { label: "Earrings", to: "/shop/earrings", image: "/photos/aa-ear-s.webp", caption: "Hoops, worn simply", groups: [
    { title: "By style", links: [["Studs", "/shop/earrings?q=studs"], ["Hoops", "/shop/earrings?q=hoops"], ["Drops", "/shop/earrings?q=drop"], ["Jhumkas", "/shop/earrings?q=jhumka"]] },
    { title: "By stone", links: [["Diamond", "/shop/earrings?stone=Diamond"], ["Pearl", "/shop/earrings?stone=Pearl"], ["Sapphire", "/shop/earrings?stone=Sapphire"], ["Ruby", "/shop/earrings?stone=Ruby"]] },
    price("/shop/earrings", [["Under ₹10,000", "max=10000"], ["₹10,000 to ₹60,000", "min=10000&max=60000"], ["Over ₹60,000", "min=60000"]])] },
  { label: "Rings", to: "/shop/rings", image: "/photos/rings-tray-s.webp", caption: "A tray of small decisions", groups: [
    { title: "By style", links: [["Solitaires", "/shop/rings?q=solitaire"], ["Bands", "/shop/rings?q=band"], ["Cocktail", "/shop/rings?q=cocktail"], ["Signet", "/shop/rings?q=signet"]] },
    { title: "By moment", links: [["Engagement", "/shop/rings?occasion=engagement"], ["Anniversary", "/shop/rings?occasion=anniversary"], ["Every day", "/shop/rings?occasion=everyday"]] },
    price("/shop/rings", [["Under ₹30,000", "max=30000"], ["₹30,000 to ₹70,000", "min=30000&max=70000"], ["Over ₹70,000", "min=70000"]])] },
  { label: "Necklaces", to: "/shop/necklaces", image: "/photos/layered-chains-s.webp", caption: "Layer two, or wear one", groups: [
    { title: "By style", links: [["Strands", "/shop/necklaces?q=strand"], ["Rivière", "/shop/necklaces?q=rivi"], ["Station chains", "/shop/necklaces?q=station"], ["Bridal", "/shop/necklaces?occasion=wedding"]] },
    { title: "By stone", links: [["Emerald", "/shop/necklaces?stone=Emerald"], ["Pearl", "/shop/necklaces?stone=Pearl"], ["Diamond", "/shop/necklaces?stone=Diamond"]] }] },
  { label: "Pendants", to: "/shop/pendants", image: "/photos/pendant-linen-s.webp", caption: "Light at the collarbone", groups: [
    { title: "By motif", links: [["The crest", "/shop/pendants?q=crest"], ["Hearts", "/shop/pendants?q=heart"], ["Evil eye", "/shop/pendants?q=nazar"], ["Flowers", "/shop/pendants?collection=jaipur-garden"]] },
    price("/shop/pendants", [["Under ₹10,000", "max=10000"], ["₹10,000 to ₹30,000", "min=10000&max=30000"], ["Over ₹30,000", "min=30000"]])] },
  { label: "Bracelets", to: "/shop/bracelets", image: "/photos/hands-s.webp", caption: "Fine chains, bare wrists", groups: [
    { title: "By style", links: [["Tennis", "/shop/bracelets?q=tennis"], ["Cuffs", "/shop/bracelets?q=cuff"], ["Charm", "/shop/bracelets?q=charm"], ["Pearl", "/shop/bracelets?stone=Pearl"]] },
    price("/shop/bracelets", [["Under ₹10,000", "max=10000"], ["Over ₹10,000", "min=10000"]])] },
  { label: "Bangles", to: "/shop/bangles", image: "/photos/bangles-yellow-s.webp", caption: "Stacked without rules", groups: [
    { title: "By style", links: [["Kadas", "/shop/bangles?q=kada"], ["Sets", "/shop/bangles?q=set"], ["Twists", "/shop/bangles?q=twist"], ["Plain gold", "/shop/bangles?stone=None&material=gold"]] },
    { title: "By moment", links: [["Wedding", "/shop/bangles?occasion=wedding"], ["Every day", "/shop/bangles?occasion=everyday"]] }] },
  { label: "Diamond Jewellery", to: "/shop/diamond-jewellery", image: "/photos/halo-dark-s.webp", caption: "Bright in low light", groups: [
    { title: "In diamonds", links: [["Rings", "/shop/diamond-jewellery?category=rings"], ["Earrings", "/shop/diamond-jewellery?category=earrings"], ["Necklaces", "/shop/diamond-jewellery?category=necklaces"], ["Bracelets", "/shop/diamond-jewellery?category=bracelets"]] },
    price("/shop/diamond-jewellery", [["Under ₹50,000", "max=50000"], ["₹50,000 to ₹1,00,000", "min=50000&max=100000"], ["Over ₹1,00,000", "min=100000"]])] },
  { label: "Gold Jewellery", to: "/shop/gold-jewellery", image: "/photos/temple-gold-s.webp", caption: "Shapes from temple gold", groups: [
    { title: "In gold", links: [["Rings", "/shop/gold-jewellery?category=rings"], ["Earrings", "/shop/gold-jewellery?category=earrings"], ["Necklaces", "/shop/gold-jewellery?category=necklaces"], ["Bangles", "/shop/gold-jewellery?category=bangles"]] },
    { title: "By purity", links: [["22K", "/shop/gold-jewellery?q=22K"], ["18K", "/shop/gold-jewellery?q=18K"], ["14K", "/shop/gold-jewellery?q=14K"]] }] },
  { label: "Silver Jewellery", to: "/shop/silver-jewellery", image: "/photos/layers-s.webp", caption: "For every ordinary day", groups: [
    { title: "In silver", links: [["Earrings", "/shop/silver-jewellery?category=earrings"], ["Pendants", "/shop/silver-jewellery?category=pendants"], ["Bracelets", "/shop/silver-jewellery?category=bracelets"], ["Bangles", "/shop/silver-jewellery?category=bangles"]] },
    price("/shop/silver-jewellery", [["Under ₹5,000", "max=5000"], ["Over ₹5,000", "min=5000"]])] },
  { label: "Collections", to: "/collections", image: "/photos/medallion-s.webp", caption: "Chatoyance, the house signature", groups: [
    { title: "The collections", links: [["Chatoyance", "/collections/chatoyance"], ["First Light", "/collections/first-light"], ["Velvet Hour", "/collections/velvet-hour"]] },
    { title: "More to see", links: [["Monsoon Pearl", "/collections/monsoon-pearl"], ["Utsav", "/collections/utsav"], ["Jaipur Garden", "/collections/jaipur-garden"]] }] },
  { label: "Gifting", to: "/shop/gifting", image: "/photos/ring-box-s.webp", caption: "With a handwritten note", groups: [
    { title: "By moment", links: [["Wedding", "/shop?occasion=wedding"], ["Anniversary", "/shop?occasion=anniversary"], ["Engagement", "/shop?occasion=engagement"], ["Festive", "/shop?occasion=festive"]] },
    price("/shop/gifting", [["Under ₹5,000", "max=5000"], ["₹5,000 to ₹15,000", "min=5000&max=15000"], ["Over ₹15,000", "min=15000"]])] },
];

/** Special listing pages that are filters rather than categories. */
export const EDITS: Record<string, { title: string; intro: string; params: Record<string, string>; locked: string[]; image: string }> = {
  "new-arrivals": { title: "New Arrivals", intro: "The latest pieces from the Rajani Jewels atelier.", params: { new: "1", sort: "newest" }, locked: [], image: "tray" },
  bestsellers: { title: "Bestsellers", intro: "What our customers come back for.", params: { best: "1" }, locked: [], image: "stones" },
  "diamond-jewellery": { title: "Diamond Jewellery", intro: "Lab-grown brilliants, set so light can reach them.", params: { stone: "Diamond" }, locked: ["stone"], image: "halo-dark" },
  "gold-jewellery": { title: "Gold Jewellery", intro: "Fourteen, eighteen and twenty-two karat.", params: { material: "gold" }, locked: ["material"], image: "bands" },
  "silver-jewellery": { title: "Silver Jewellery", intro: "Sterling silver, plain or plated, for wearing often.", params: { material: "silver" }, locked: ["material"], image: "layers" },
  gifting: { title: "Gifting", intro: "Pieces that need no explanation when the box opens.", params: { occasion: "gifting" }, locked: ["occasion"], image: "ring-box" },
};

export const STATES = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];
