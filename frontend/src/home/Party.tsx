import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useState } from "react";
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

/** Editorial photographs for the evening look, sharp at any size (1800 px, with a lighter copy for phones). */
const LOOKS: { name: string; alt: string; glints: [number, number][] }[] = [
  { name: "saree", alt: "A woman in a black and gold saree with gold jewellery", glints: [[50, 20], [46, 24], [55, 30], [52, 46]] },
  { name: "sapphire-drops", alt: "Sapphire and diamond drop earrings on a dark leaf", glints: [[37, 33], [44, 40], [62, 56], [70, 63]] },
  { name: "chain-black", alt: "A gold chain necklace and bracelet worn with black", glints: [[42, 30], [58, 33], [50, 38], [62, 82]] },
];
const shot = (id: string) => (/^\d+$/.test(id) ? `/catalogue/${id}-1.jpeg` : `/photos/${id}.webp`);
const set = (id: string) => (/^\d+$/.test(id) ? undefined : `/photos/${id}-s.webp 800w, /photos/${id}.webp 1800w`);
/** The other kinds of party wear: label, type, and the piece whose photograph stands for it */
const KINDS_BELOW: [string, string, string][] = [["Diamond necklaces", "necklace", "30221"], ["Pendant sets", "pendant-set", "30353"], ["Statement earrings", "earrings", "30088"], ["Bangles", "bangle", "29954"], ["Polki", "polki-set", "30395"], ["Men's rings", "mens-ring", "30191"]];

/** The party wear chapter of the homepage: models wearing the look, four pieces turning beside them, and the other six styles under them. */
export function Party() {
  const { data: found } = useParty();
  const data = found?.items.filter((p) => !LOOKS.some((l) => p.slug.endsWith(l.name)) && !KINDS_BELOW.some(([, , id]) => p.slug.endsWith(id)));
  const look = LOOKS[2]; // a gold chain worn with black: the owner turned down the saree and the sapphire drops here
  const src = shot(look.name);
  if (data && data.length < 4) return null; // a shop that has not added these pieces yet
  return (
    <section className="party" id="party" aria-label="Party wear">
      <div className="wrap party-in">
        <div className="party-lead">
            <div className="party-look">
              <motion.img src={src} srcSet={set(look.name)} sizes="(max-width: 1000px) 100vw, 52vw" alt={look.alt} loading="lazy" decoding="async" style={{ objectPosition: "50% 30%" }} initial={{ scale: 1.08 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ duration: 2.4, ease: "easeOut" }} />
            </div>
          <Glints at={look.glints} />
          <div className="party-words">
            <Lines lines={[<>Party <em className="gold">wear</em></>]} />
            <p>Made to sparkle: necklaces, sets, earrings, bangles and bracelets for the evenings you dress up for.</p>
            <div className="row"><Link className="btn" to="/collections/party-wear">Shop party wear</Link></div>
          </div>
        </div>
        <div className="party-four">{data ? data.slice(0, 4).map((p, k) => <Rise key={p.id} delay={k * 0.08}><ProductCard p={p} label={p.typeName} /></Rise>) : <CardSkeletons n={4} />}</div>
      </div>
      <ul className="wrap party-styles">
        {KINDS_BELOW.map(([label, type, id], k) => (
          <motion.li key={id} initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: k * 0.07, ease: EASE }}>
            <Link to={type === "polki-set" ? "/collections/polki-jewellery" : `/shop?occasion=party&type=${type}`}><span className="party-arch"><i className="facets" aria-hidden><b /><b /><b /><b /></i><img src={`/catalogue/${id}-1-card.webp`} alt="" loading="lazy" decoding="async" /></span><b>{label}</b></Link>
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
            <img src={shot(l.name)} srcSet={set(l.name)} sizes="(max-width: 700px) 50vw, 36vw" alt={l.alt} style={{ objectPosition: focusOf(shot(l.name)) }} /><Glints at={l.glints} />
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
