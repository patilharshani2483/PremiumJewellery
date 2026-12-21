/** Launch catalogue. Every piece has a `design`: the parametric 3D model its photographs, film and viewer are made from. */

export interface SeedDesign {
  form: string;
  metal: "yellow" | "rose" | "white";
  stone: string;
  cut?: string;
  accent?: string;
}
export interface SeedProduct {
  slug: string;
  name: string;
  category: string;
  collection: string;
  material: "gold" | "silver" | "platinum";
  purity: string;
  price: number;
  mrp?: number;
  stone: string;
  stoneDetail: string;
  weight: number;
  dims: string;
  sizes: string[];
  occasions: string[];
  blurb: string;
  story: string;
  design: SeedDesign;
  backdrop: "ivory" | "pearl" | "blush" | "champagne" | "burgundy";
  stock: number;
  isNew?: boolean;
  best?: boolean;
}

const RING = ["10", "12", "14", "16", "18"];
const BANGLE = ["2.4", "2.6", "2.8"];
const ONE: string[] = [];

type Row = [
  slug: string, name: string, category: string, collection: string,
  metal: [SeedProduct["material"], string, number], price: [number, number?],
  stone: [string, string], dims: string, sizes: string[], occasions: string[],
  design: [string, SeedDesign["metal"], string, string?, string?],
  backdrop: SeedProduct["backdrop"], flags: string, stock: number, blurb: string, story: string,
];

const rows: Row[] = [
  // ── Rings
  ["aria-solitaire-ring", "Aria Solitaire Ring", "rings", "first-light", ["gold", "18K yellow gold", 3.2], [68500, 74900], ["Diamond", "0.70 ct lab-grown round brilliant"], "Head 6.8 mm, band 1.9 mm", RING, ["engagement", "anniversary"], ["solitaire", "yellow", "diamond", "round"], "ivory", "best", 14,
    "One round brilliant, six fine claws, nothing else.", "The basket is lifted just high enough for light to enter from below, so the stone stays bright even in a dim room. The band narrows toward the top to let it lead."],
  ["soleil-halo-ring", "Soleil Halo Ring", "rings", "first-light", ["gold", "18K rose gold", 3.6], [54900], ["Morganite", "1.10 ct cushion morganite, 0.28 ct diamonds"], "Head 9.6 mm, band 1.8 mm", RING, ["engagement", "everyday"], ["halo", "rose", "morganite", "cushion", "diamond"], "blush", "new", 9,
    "A blush cushion held in a frame of diamonds.", "Morganite is at its softest next to rose gold. The halo sits level with the girdle, so the two read as a single, larger flower of light."],
  ["trinity-emerald-ring", "Trinity Emerald Ring", "rings", "velvet-hour", ["gold", "18K white gold", 4.1], [82000, 89500], ["Emerald", "1.20 ct step-cut emerald, 0.30 ct diamonds"], "Head 8.2 mm, band 1.9 mm", RING, ["anniversary", "evening"], ["trilogy", "white", "emerald", "emerald", "diamond"], "pearl", "", 6,
    "A step-cut emerald between two diamonds.", "Long, mirror-like facets ask for a calm stone and a steady setting. Two smaller diamonds lean inward and lend the green their light."],
  ["cats-eye-signet-ring", "Cat's Eye Signet Ring", "rings", "chatoyance", ["gold", "18K yellow gold", 4.8], [61500], ["Ruby", "0.40 ct marquise ruby, 0.32 ct diamonds"], "Crest 11 mm, band 1.8 mm", RING, ["evening", "gifting"], ["cat-ring", "yellow", "ruby", "marquise", "diamond"], "burgundy", "new", 8,
    "Our crest, worn upright, with a ruby for an eye.", "The crest is a cut stone that happens to have ears. Here it stands clear of the finger with a single marquise ruby suspended in the frame."],
  ["duet-toi-et-moi-ring", "Duet Toi et Moi Ring", "rings", "velvet-hour", ["gold", "18K yellow gold", 3.9], [73900], ["Emerald", "0.80 ct pear emerald, 0.70 ct oval diamond"], "Stones 7 mm and 6.5 mm", RING, ["engagement", "anniversary"], ["toi-et-moi", "yellow", "emerald", "oval", "diamond"], "champagne", "", 5,
    "Two stones, two shapes, side by side.", "The open shank crosses over itself so each stone keeps its own direction. A ring about two people rather than one."],
  ["lumen-eternity-band", "Lumen Eternity Band", "rings", "first-light", ["platinum", "Platinum 950", 4.4], [94500], ["Diamond", "1.35 ct lab-grown diamonds, full circle"], "Band 2.6 mm", RING, ["anniversary", "wedding"], ["eternity", "white", "diamond", "round"], "burgundy", "best", 11,
    "Diamonds all the way round, with no beginning.", "Each stone shares its claws with the next, which keeps the metal almost out of sight. It stacks quietly and stands up well alone."],
  ["braid-twist-band", "Braid Twist Band", "rings", "first-light", ["gold", "14K yellow gold", 2.9], [24900, 27900], ["Diamond", "0.18 ct pavé diamonds"], "Band 3.4 mm", RING, ["everyday", "gifting"], ["twist-band", "yellow", "diamond", "round", "diamond"], "ivory", "", 18,
    "One polished strand, one set with diamonds.", "Two wires are turned around each other by hand and closed without a visible join."],
  ["anemone-cocktail-ring", "Anemone Cocktail Ring", "rings", "jaipur-garden", ["silver", "925 silver, rose gold plated", 3.4], [6490, 7990], ["Morganite", "Simulated morganite petals, zirconia centre"], "Flower 12 mm", RING, ["evening", "gifting"], ["flower-ring", "rose", "morganite", "marquise", "diamond"], "ivory", "new", 24,
    "Six marquise petals, opened fully.", "The petals are set at a slight angle so they catch light in turn as your hand moves."],
  // ── Earrings
  ["noor-jhumka", "Noor Jhumka", "earrings", "utsav", ["gold", "22K yellow gold", 14.6], [126500], ["Ruby", "Rubies, with freshwater pearl drops"], "Length 42 mm", ONE, ["wedding", "festive"], ["jhumka", "yellow", "ruby", "round", "diamond"], "champagne", "best", 7,
    "A domed bell, a ruby belt and a fringe of pearls.", "The bell is spun in one piece, then edged with granules placed one at a time. Twenty pearls move at the hem and you will hear them before you see them."],
  ["panna-jhumka", "Panna Silver Jhumka", "earrings", "utsav", ["silver", "925 silver, gold plated", 12.2], [8990, 10500], ["Emerald", "Simulated emeralds, shell pearl drops"], "Length 42 mm", ONE, ["festive", "gifting"], ["jhumka", "yellow", "emerald", "round", "diamond"], "blush", "new", 20,
    "The festive bell in a lighter weight.", "The same silhouette as our 22K jhumka, made in plated silver with green stones for long evenings."],
  ["oriel-sapphire-studs", "Oriel Sapphire Studs", "earrings", "velvet-hour", ["gold", "18K white gold", 3.1], [58900], ["Sapphire", "1.60 ct oval sapphires, 0.36 ct diamonds"], "11 x 9 mm", ONE, ["evening", "anniversary"], ["halo-stud", "white", "sapphire", "oval", "diamond"], "pearl", "best", 10,
    "Deep blue ovals in a bright diamond frame.", "Cut for depth of colour rather than size. Worn with hair up, they do all the work an evening asks for."],
  ["first-light-studs", "First Light Studs", "earrings", "first-light", ["gold", "14K yellow gold", 1.6], [32500], ["Diamond", "0.50 ct total, lab-grown"], "4 mm", ONE, ["everyday", "gifting"], ["stud", "yellow", "diamond", "round"], "blush", "best", 26,
    "The pair you will stop taking off.", "Six claws, screw backs, and a low setting that sits flat against the ear."],
  ["torsade-hoops", "Torsade Hoops", "earrings", "first-light", ["gold", "18K yellow gold", 6.2], [47500], ["None", "Solid gold, no stones"], "Diameter 22 mm", ONE, ["everyday"], ["hoop", "yellow", "none"], "burgundy", "", 15,
    "Three strands of gold, thicker where it matters.", "The twist swells at the front of the hoop and thins toward the ear, so it looks generous and feels light."],
  ["inside-out-hoops", "Inside Out Hoops", "earrings", "first-light", ["silver", "925 silver, rhodium plated", 4.4], [4990, 5990], ["Zirconia", "Brilliant-cut zirconia"], "Diameter 24 mm", ONE, ["everyday", "gifting"], ["pave-hoop", "white", "diamond", "round"], "blush", "best", 40,
    "Set outside at the front, inside at the back.", "You see stones from every side because they change sides halfway round."],
  ["scarlet-drop-earrings", "Scarlet Drop Earrings", "earrings", "velvet-hour", ["gold", "18K yellow gold", 7.8], [138000, 149000], ["Ruby", "3.10 ct pear rubies, 1.05 ct diamonds"], "Length 38 mm", ONE, ["evening", "wedding"], ["drop", "yellow", "ruby", "pear", "diamond"], "champagne", "new", 4,
    "A line of diamonds that ends in red.", "Each link is free to move, so the pear-shaped rubies never quite settle."],
  ["monsoon-pearl-drops", "Monsoon Pearl Drops", "earrings", "monsoon-pearl", ["silver", "925 silver, gold plated", 5.9], [5750], ["Pearl", "10 mm freshwater pearls, zirconia flowers"], "Length 30 mm", ONE, ["wedding", "gifting"], ["pearl-drop", "yellow", "pearl", "round", "diamond"], "pearl", "", 22,
    "A round pearl under a small star of petals.", "Pearls are matched in pairs by eye, for tone first and size second."],
  ["whisker-crest-studs", "Crest Studs", "earrings", "chatoyance", ["gold", "14K yellow gold", 3.3], [39900], ["Sapphire", "Marquise sapphires, 0.30 ct diamonds"], "12 mm", ONE, ["everyday", "gifting"], ["cat-stud", "yellow", "sapphire", "marquise", "diamond"], "ivory", "new", 12,
    "The crest in pavé, with a blue eye.", "Small enough for daily wear. Friends will see a shield first, then the ears."],
  ["dahlia-studs", "Dahlia Studs", "earrings", "jaipur-garden", ["silver", "925 silver, rose gold plated", 3.0], [3490, 4290], ["Morganite", "Simulated morganite, zirconia centre"], "13 mm", ONE, ["everyday", "gifting"], ["flower-stud", "rose", "morganite", "marquise", "diamond"], "champagne", "", 34,
    "Eight petals around one bright point.", "A small bloom in the pink of old Jaipur walls."],
  // ── Necklaces
  ["rani-emerald-necklace", "Rani Emerald Necklace", "necklaces", "utsav", ["gold", "22K yellow gold", 38.5], [385000], ["Emerald", "Nineteen pear emeralds, diamonds, pearls"], "Length 420 mm", ONE, ["wedding", "festive"], ["bridal-necklace", "yellow", "emerald", "pear", "diamond"], "burgundy", "new", 2,
    "Nineteen emeralds, graded toward the centre.", "Every drop hangs from its own link and finishes in a pearl. Made to order for the day itself, and for the daughters who will borrow it."],
  ["starlit-riviere", "Starlit Rivière", "necklaces", "first-light", ["gold", "18K white gold", 21.0], [265000, 289000], ["Diamond", "9.40 ct lab-grown diamonds, graduated"], "Length 410 mm", ONE, ["wedding", "evening"], ["tennis-necklace", "white", "diamond", "round"], "burgundy", "best", 3,
    "A single graduated line of diamonds.", "The stones grow almost imperceptibly toward the front. Each is hinged to the next, so it drapes like fabric."],
  ["monsoon-pearl-strand", "Monsoon Pearl Strand", "necklaces", "monsoon-pearl", ["gold", "14K yellow gold clasp", 34.0], [28900], ["Pearl", "6 to 9 mm freshwater pearls"], "Length 430 mm", ONE, ["wedding", "everyday"], ["pearl-strand", "yellow", "pearl", "round", "diamond"], "blush", "best", 13,
    "Graduated pearls, hand-knotted on silk.", "A knot between each pearl protects the strand and gives it the soft fall that machine stringing loses."],
  ["verdant-station-necklace", "Verdant Station Necklace", "necklaces", "velvet-hour", ["gold", "18K yellow gold", 5.4], [48900], ["Emerald", "Nine cushion emeralds, 1.80 ct"], "Length 450 mm", ONE, ["everyday", "evening"], ["station-necklace", "yellow", "emerald", "cushion"], "ivory", "", 10,
    "Nine small greens along a fine chain.", "Bezel-set so there is nothing to catch. It layers well with a longer pendant."],
  ["crest-medallion-necklace", "Crest Medallion Necklace", "necklaces", "chatoyance", ["silver", "925 silver, gold plated", 18.5], [9800], ["Ruby", "Simulated ruby marquise"], "Length 440 mm, medallion 16 mm", ONE, ["everyday", "gifting"], ["link-necklace", "yellow", "ruby", "marquise"], "burgundy", "new", 21,
    "Open links and a coin with a secret.", "Turn the medallion over and there is room on the back for an engraving of up to twelve letters."],
  ["raindrop-pearl-chain", "Raindrop Pearl Chain", "necklaces", "monsoon-pearl", ["silver", "925 silver", 6.1], [3990], ["Pearl", "Nine freshwater pearls"], "Length 450 mm", ONE, ["everyday", "gifting"], ["station-necklace", "white", "pearl"], "champagne", "", 28,
    "Nine pearls, spaced like rain on a wire.", "Light enough to forget, until someone asks about it."],
  // ── Pendants
  ["chatoyant-crest-pendant", "Chatoyant Crest Pendant", "pendants", "chatoyance", ["gold", "18K yellow gold", 4.2], [52900], ["Emerald", "0.55 ct marquise emerald, 0.40 ct diamonds"], "Crest 16 mm, chain 450 mm", ONE, ["everyday", "gifting", "evening"], ["cat-pendant", "yellow", "emerald", "marquise", "diamond"], "burgundy", "best new", 16,
    "The crest, with one emerald at its heart.", "A faceted outline, two ears and one narrow green eye. Look straight at it and the slit of light down the centre looks back."],
  ["solis-solitaire-pendant", "Solis Solitaire Pendant", "pendants", "first-light", ["gold", "14K rose gold", 2.1], [29900, 33500], ["Diamond", "0.40 ct lab-grown round brilliant"], "Stone 4.8 mm, chain 450 mm", ONE, ["everyday", "anniversary"], ["solitaire-pendant", "rose", "diamond", "round"], "blush", "", 19,
    "A single brilliant that rests at the collarbone.", "The bail is hidden behind the stone, so it seems to float on the chain."],
  ["midnight-heart-pendant", "Midnight Heart Pendant", "pendants", "velvet-hour", ["silver", "925 silver, rhodium plated", 3.8], [5490, 6490], ["Sapphire", "Simulated sapphire heart, zirconia halo"], "15 mm, chain 450 mm", ONE, ["gifting", "anniversary"], ["halo-pendant", "white", "sapphire", "heart", "diamond"], "champagne", "best", 30,
    "A heart in the darkest blue.", "Hearts can be sweet. This one is cut deep and framed in white so it reads as a jewel first."],
  ["nazar-eye-pendant", "Nazar Eye Pendant", "pendants", "chatoyance", ["gold", "14K yellow gold", 2.6], [26500], ["Sapphire", "Round sapphire, 0.24 ct diamonds"], "18 mm, chain 450 mm", ONE, ["everyday", "gifting"], ["eye-pendant", "yellow", "sapphire", "round", "diamond"], "pearl", "", 17,
    "A watchful eye, drawn in diamonds.", "An old charm for protection, reduced to one line and one blue stone."],
  ["jasmine-pendant", "Jasmine Pendant", "pendants", "jaipur-garden", ["silver", "925 silver, gold plated", 2.8], [2790], ["Zirconia", "Marquise zirconia petals"], "14 mm, chain 450 mm", ONE, ["everyday", "gifting"], ["flower-pendant", "yellow", "diamond", "marquise", "ruby"], "burgundy", "new", 36,
    "Six white petals and a red centre.", "Modelled on mogra, the flower sold by the string outside every temple gate."],
  ["full-moon-pearl-pendant", "Full Moon Pearl Pendant", "pendants", "monsoon-pearl", ["gold", "14K rose gold", 3.0], [18900], ["Pearl", "11 mm freshwater pearl, 0.08 ct diamond"], "Length 20 mm, chain 450 mm", ONE, ["wedding", "gifting"], ["pearl-pendant", "rose", "pearl", "round", "diamond"], "champagne", "", 14,
    "One large pearl beneath one small diamond.", "Chosen for lustre. Hold it near a window and you can make out the frame."],
  // ── Bracelets
  ["meridian-tennis-bracelet", "Meridian Tennis Bracelet", "bracelets", "first-light", ["gold", "18K white gold", 10.8], [148000, 162000], ["Diamond", "4.20 ct lab-grown diamonds"], "Length 175 mm", ["16 cm", "17.5 cm", "19 cm"], ["anniversary", "evening"], ["tennis-bracelet", "white", "diamond", "round"], "blush", "best", 6,
    "Thirty-odd diamonds in one unbroken circle.", "A double safety clasp closes flush with the line, so there is no obvious front or back."],
  ["crest-charm-bracelet", "Crest Charm Bracelet", "bracelets", "chatoyance", ["silver", "925 silver, gold plated", 11.5], [7250], ["Emerald", "Simulated emerald marquise"], "Length 180 mm", ["16 cm", "17.5 cm", "19 cm"], ["everyday", "gifting"], ["chain-bracelet", "yellow", "emerald", "marquise"], "ivory", "new", 25,
    "Solid links with the crest at the wrist.", "Every link opens wide enough for another charm. Begin with one."],
  ["tideline-pearl-bracelet", "Tideline Pearl Bracelet", "bracelets", "monsoon-pearl", ["silver", "925 silver clasp", 14.0], [4590], ["Pearl", "7 mm freshwater pearls"], "Length 175 mm", ["16 cm", "17.5 cm", "19 cm"], ["everyday", "wedding"], ["pearl-bracelet", "white", "pearl", "round", "diamond"], "burgundy", "", 27,
    "A full circle of pearls with a flower clasp.", "The clasp is pretty enough to wear on top."],
  ["twin-pearl-cuff", "Twin Pearl Cuff", "bracelets", "monsoon-pearl", ["gold", "14K rose gold", 8.6], [56500], ["Pearl", "Two 11 mm freshwater pearls"], "Inner width 58 mm", ONE, ["evening", "everyday"], ["cuff", "rose", "pearl"], "blush", "", 8,
    "An open line of gold that ends in pearls.", "Springy enough to slip on sideways, firm enough to stay where you put it."],
  ["champa-bracelet", "Champa Bracelet", "bracelets", "jaipur-garden", ["silver", "925 silver, rose gold plated", 5.2], [3990, 4790], ["Morganite", "Simulated morganite, zirconia centres"], "Length 175 mm", ["16 cm", "17.5 cm", "19 cm"], ["everyday", "gifting"], ["flower-bracelet", "rose", "morganite", "marquise", "diamond"], "pearl", "new", 31,
    "Seven flowers, large and small, on a fine chain.", "The spacing is slightly irregular, the way flowers actually grow."],
  // ── Bangles
  ["mehfil-ruby-kada", "Mehfil Ruby Kada", "bangles", "utsav", ["gold", "22K yellow gold", 28.4], [246000], ["Ruby", "Marquise rubies and diamonds"], "Width 12 mm", BANGLE, ["wedding", "festive"], ["kada", "yellow", "ruby", "marquise", "diamond"], "champagne", "best", 4,
    "A broad band of rubies between two beaded edges.", "Worn singly, as a kada should be. The inner wall is polished as carefully as the outside."],
  ["sona-plain-bangle", "Sona Bangle", "bangles", "utsav", ["gold", "22K yellow gold", 12.0], [92500], ["None", "Solid gold, no stones"], "Width 4 mm", BANGLE, ["everyday", "festive"], ["bangle", "yellow", "none"], "blush", "", 12,
    "Plain gold, perfectly round.", "The simplest object we make and the hardest to finish. There is nowhere for a flaw to hide."],
  ["equinox-diamond-bangle", "Equinox Diamond Bangle", "bangles", "first-light", ["gold", "18K rose gold", 14.2], [168000], ["Diamond", "3.60 ct lab-grown diamonds"], "Width 5 mm", BANGLE, ["anniversary", "evening"], ["pave-bangle", "rose", "diamond", "round"], "burgundy", "", 5,
    "A full round of diamonds in rose gold.", "The edges are softened so it can sit against a watch or a stack without marking either."],
  ["rassi-twist-bangle", "Rassi Twist Bangle", "bangles", "utsav", ["silver", "925 silver", 16.0], [4290], ["None", "Solid silver, no stones"], "Width 5 mm", BANGLE, ["everyday", "gifting"], ["twist-bangle", "white", "none"], "champagne", "", 29,
    "Two silver cords, tightly twisted.", "Rassi means rope. It gathers a softer shine the more you wear it."],
  ["shagun-bangle-set", "Shagun Bangle Set", "bangles", "utsav", ["silver", "925 silver, gold plated", 42.0], [14900, 17500], ["Zirconia", "One pavé band, three plain"], "Set of four", BANGLE, ["wedding", "festive", "gifting"], ["bangle-set", "yellow", "diamond", "round"], "ivory", "best new", 18,
    "Four bangles that already know each other.", "Two ropes, one plain and one bright. Give them together, wear them however you like."],
  // ── Party wear
];

export const PRODUCTS: SeedProduct[] = rows.map(
  ([slug, name, category, collection, m, p, s, dims, sizes, occasions, d, backdrop, flags, stock, blurb, story]) => ({
    slug, name, category, collection, material: m[0], purity: m[1], weight: m[2], price: p[0], mrp: p[1], stone: s[0], stoneDetail: s[1], dims, sizes, occasions,
    design: { form: d[0], metal: d[1], stone: d[2], ...(d[3] && { cut: d[3] }), ...(d[4] && { accent: d[4] }) },
    backdrop, stock, blurb, story, isNew: flags.includes("new"), best: flags.includes("best"),
  }),
);

export const CATEGORIES = [
  ["earrings", "Earrings", "Studs, hoops, drops and jhumkas", "aa-ear"],
  ["rings", "Rings", "Solitaires, bands and cocktail rings", "rings-tray"],
  ["necklaces", "Necklaces", "Strands, rivières and bridal pieces", "layered-chains"],
  ["pendants", "Pendants", "One small thing, close to the heart", "pendant-linen"],
  ["bracelets", "Bracelets", "Tennis lines, chains and cuffs", "hands"],
  ["bangles", "Bangles", "Kadas, stacks and single rounds", "bangles-yellow"],
] as const;

export const COLLECTIONS = [
  ["chatoyance", "Chatoyance", "The cat's-eye signature", "Named for the slit of light that moves across a cat's-eye stone. Every piece carries the crest.", "medallion", "#4a0d1c"],
  ["first-light", "First Light", "Diamonds for every day", "Clean settings and bright stones, made to be put on in the morning and forgotten about until someone mentions them.", "neck-diamond", "#e9dcc4"],
  ["velvet-hour", "Velvet Hour", "Colour after dark", "Rubies, sapphires and emeralds cut for depth, for rooms lit by lamps.", "sapphire-drops", "#2b2226"],
  ["monsoon-pearl", "Monsoon Pearl", "Freshwater lustre", "Round, matched and softly warm. Pearls for June weddings and ordinary Tuesdays.", "pearl-box", "#efe6de"],
  ["utsav", "Utsav", "Heirlooms for celebration", "Jhumkas, kadas and bridal necklaces that take their shapes from temple gold.", "temple-gold", "#8a5a1c"],
  ["jaipur-garden", "Jaipur Garden", "Flowers that keep", "Marquise petals in pink and white, drawn from mogra, champa and dahlia.", "rose-bracelet", "#e7bdb2"],
] as const;
