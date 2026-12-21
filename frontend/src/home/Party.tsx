import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { focusOf } from "../config";
import { api, type Card, type Listing } from "../lib/api";
import { CardSkeletons, ProductCard } from "../ui/kit";
import { EASE, Lines, Rise } from "../ui/reveal";
import { Turning } from "../ui/Turning";
import "../styles/party.css";

const PIECES = "/products?occasion=party&limit=48";
/** One piece of each kind in turn, so a short selection shows the whole range. New arrivals have their own section and come last. */
const mixed = (items: Card[]) => {
  const old = items.filter((p) => !p.isNew), out: Card[] = [];
  for (let round = 0; out.length < old.length; round++) {
    const seen = new Set<string>();
    const left = old.filter((p) => !out.includes(p));
    for (const p of left) if (!seen.has(p.type)) { seen.add(p.type); out.push(p); }
    if (!left.length || round > 48) break;
  }
  return [...out, ...items.filter((p) => p.isNew)];
};
export const useParty = (category = "") => useQuery({ queryKey: ["party", category], queryFn: () => api<Listing>(`${PIECES}&type=necklace,earrings,pendant-set,bangle,bracelet,brooch,pearl-jewellery,polki-set,jhumka,mens-ring,nath,anklet,gemstone-jewellery,womens-ring${category && `&category=${category}`}`), select: (d) => ({ total: d.total, items: mixed(d.items) }) });

/** Small points of light on the jewellery in a photograph: x and y in per cent. */
export const Glints = ({ at }: { at: [number, number][] }) => <span className="glints" aria-hidden>{at.map(([x, y], i) => <i key={i} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 1.37) % 5}s` }} />)}</span>;

const LOOKS: { name: string; alt: string; glints: [number, number][] }[] = [
  { name: "30386", alt: "A polki choker with a band of pink stones and pale green drops, worn close to the neck", glints: [[57, 50], [40, 58], [70, 60], [50, 72]] },
  { name: "30392", alt: "A polki choker with red and green stones, worn close to the neck", glints: [[52, 58], [36, 50], [68, 52], [50, 72]] },
  { name: "30389", alt: "A tiered polki necklace with green drops on a dark stand", glints: [[53, 40], [34, 38], [70, 38], [52, 58]] },
];
const shot = (id: string) => `/catalogue/${id}-1.jpeg`;
/** The other kinds of party wear: label, type, and the piece whose photograph stands for it */
const KINDS_BELOW: [string, string, string][] = [["Diamond necklaces", "necklace", "30221"], ["Pendant sets", "pendant-set", "30353"], ["Statement earrings", "earrings", "30088"], ["Bangles", "bangle", "29954"], ["Polki", "polki-set", "30374"], ["Men's rings", "mens-ring", "30191"]];

/** The party wear chapter of the homepage: models wearing the look, four pieces turning beside them, and the other six styles under them. */
export function Party() {
  const { data: found } = useParty();
  const data = found?.items.filter((p) => !LOOKS.some((l) => p.slug.endsWith(l.name)) && !KINDS_BELOW.some(([, , id]) => p.slug.endsWith(id)));
  const ref = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const inView = useInView(ref, { amount: 0.3 });
  const [i, setI] = useState(0);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!inView || calm || touched) return;
    const t = setInterval(() => setI((v) => (v + 1) % LOOKS.length), 5200);
    return () => clearInterval(t);
  }, [inView, calm, touched]);
  const look = LOOKS[i];
  const src = shot(look.name);
  if (data && data.length < 4) return null; // a shop that has not added these pieces yet
  return (
    <section className="party" id="party" aria-label="Party wear">
      <div className="wrap party-in">
        <div className="party-lead" ref={ref}>
          <AnimatePresence initial={false}>
            <motion.div key={look.name} className="party-look" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.3 }}>
              <motion.img src={src} alt={look.alt} loading="lazy" decoding="async" style={{ objectPosition: focusOf(src) }} initial={{ scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: 6.5, ease: "easeOut" }} />
            </motion.div>
          </AnimatePresence>
          <Glints key={i} at={look.glints} />
          <div className="party-words">
            <Lines lines={[<>Party <em className="gold">wear</em></>]} />
            <p>Made to sparkle: necklaces, sets, earrings, bangles and bracelets for the evenings you dress up for.</p>
            <div className="row between">
              <Link className="btn" to="/collections/party-wear">Shop party wear</Link>
              <div className="party-dots" role="group" aria-label="Choose a look">{LOOKS.map((l, k) => <button key={l.name} type="button" aria-label={`Look ${k + 1}`} aria-pressed={k === i} onClick={() => { setI(k); setTouched(true); }} />)}</div>
            </div>
          </div>
        </div>
        <div className="party-four">{data ? data.slice(0, 4).map((p, k) => <Rise key={p.id} delay={k * 0.08}><ProductCard p={p} turning label={p.typeName} /></Rise>) : <CardSkeletons n={4} />}</div>
      </div>
      <ul className="wrap party-styles">
        {KINDS_BELOW.map(([label, type, id], k) => (
          <motion.li key={id} initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: k * 0.07, ease: EASE }}>
            <Link to={type === "polki-set" ? "/collections/polki-jewellery" : `/shop?occasion=party&type=${type}`}><span className="party-arch"><img src={`/catalogue/${id}-1-card.webp`} alt="" loading="lazy" decoding="async" /></span><b>{label}</b></Link>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

const TALL: Record<number, (typeof LOOKS)[number]> = {
  3: { name: "30383", alt: "A polki set with a long pendant on a dark stand", glints: [[50, 48], [50, 68], [36, 44], [62, 44]] },
  7: { name: "30398", alt: "A polki set with round pink pendants and matching earrings", glints: [[40, 60], [56, 66], [62, 40], [30, 40]] },
};
const KINDS = [["", "Everything"], ["necklace-set", "Necklaces"], ["earrings", "Earrings"], ["rings-nose", "Rings"], ["bangle-bracelet", "Bangles and bracelets"], ["mens", "Men's"]] as const;

/** The collection page: party pieces of every kind among larger photographs, laid out as a lookbook. */
export function PartyBook() {
  const [kind, setKind] = useState("");
  const { data } = useParty(kind);
  const shown = data?.items.filter((p) => !LOOKS.some((l) => p.slug.endsWith(l.name))).slice(0, kind ? 24 : 18);
  return (
    <>
      <header className="book-head">
        {LOOKS.map((l, k) => (
          <motion.div key={l.name} className="book-photo" initial={{ clipPath: "inset(100% 0 0 0)" }} animate={{ clipPath: "inset(0% 0 0 0)" }} transition={{ duration: 1.2, delay: k * 0.14, ease: [0.65, 0, 0.15, 1] }}>
            <img src={shot(l.name)} alt={l.alt} style={{ objectPosition: focusOf(shot(l.name)) }} /><Glints at={l.glints} />
          </motion.div>
        ))}
        <div className="wrap book-words"><Lines as="h1" now delay={0.5} lines={[<>Party <em className="gold">wear</em></>]} /><p>Made to sparkle: necklaces, sets, earrings, bangles and bracelets for the evenings you dress up for.</p></div>
      </header>
      <div className="wrap page-end book">
        <div className="book-kinds" role="group" aria-label="Show">{KINDS.map(([v, l]) => <button key={v} type="button" className={`chip ${kind === v ? "on" : ""}`} aria-pressed={kind === v} onClick={() => setKind(v)}>{l}</button>)}</div>
        <div className={`book-grid ${kind ? "plain" : ""}`}>
          {shown ? shown.flatMap((p, k) => {
            const photo = !kind ? TALL[k] : undefined;
            return [
              photo && <Rise key={photo.name} className="book-tall"><img src={shot(photo.name)} alt={photo.alt} loading="lazy" style={{ objectPosition: focusOf(shot(photo.name)) }} /><Glints at={photo.glints} /></Rise>,
              <Rise key={p.id} className={!kind && (k === 0 || k === 5) ? "book-big" : ""} delay={(k % 3) * 0.07}><ProductCard p={p} turning lead={!kind && (k === 0 || k === 5)} label={p.typeName} /></Rise>,
            ];
          }) : <CardSkeletons n={8} />}
        </div>
        {data && <p className="book-end"><Link className="btn" to={`/shop?occasion=party${kind && `&category=${kind}`}`}>See all party wear</Link><Link className="link" to="/contact?subject=Party%20wear">Not sure what goes with the dress? Ask us</Link></p>}
      </div>
    </>
  );
}

/** A gold necklace set turning slowly over the name of the house, at the foot of every page. */
export const FootPiece = () => <span className="foot-piece" aria-hidden><img src="/turning/12.webp" alt="" loading="lazy" decoding="async" /><Turning src="/turning/12.mp4" /></span>;
