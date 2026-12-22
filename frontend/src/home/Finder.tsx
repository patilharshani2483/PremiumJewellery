import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, titled, type Listing } from "../lib/api";
import { CardSkeletons, ProductCard } from "../ui/kit";
import { EASE, Lines, Rise } from "../ui/reveal";

type Choice = [value: string, words: string];
const MOMENTS: Choice[] = [["party", "a party"], ["bridal", "a wedding"], ["traditional", "a festival"], ["daily", "every day"]];
/** The colours of the stones, with the gem that stands for each */
const STONES: Choice[] = [["", "any stone"], ["white", "white stones"], ["red", "red stones"], ["green", "green stones"], ["blue", "blue stones"], ["pink", "pink stones"], ["pearl", "pearls"]];
const GEM: Record<string, string> = { white: "diamond", red: "ruby", green: "emerald", blue: "sapphire", pink: "morganite", pearl: "pearl" };
const KINDS: Choice[] = [["", "any kind"], ["necklace-set", "a necklace or set"], ["earrings", "earrings"], ["rings-nose", "a ring or nath"], ["bangle-bracelet", "a bangle or bracelet"], ["traditional-bridal", "a traditional piece"], ["mens", "men's jewellery"]];
const wordsFor = (list: Choice[], v: string) => list.find(([x]) => x === v)![1];

/** One blank in the sentence: a native list, drawn as part of the line. The hidden copy of the words sets its width. */
function Blank({ label, value, options, onChange }: { label: string; value: string; options: Choice[]; onChange: (v: string) => void }) {
  return (
    <span className="blank">
      <span aria-hidden>{wordsFor(options, value)}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([v, words]) => <option key={v} value={v}>{words}</option>)}</select>
    </span>
  );
}

/** A jewellery finder written as a sentence. Every change asks the catalogue, so the answers are always pieces we have. */
export function Finder({ shown, ready }: { shown: string[]; ready: boolean }) {
  const [moment, setMoment] = useState("party");
  const [stone, setStone] = useState("");
  const [kind, setKind] = useState("");
  const query = new URLSearchParams({ occasion: moment, ...(stone && { tone: stone }), ...(kind && { category: kind }) }).toString();
  const { data, isError, refetch } = useQuery({ queryKey: ["finder", query], queryFn: () => api<Listing>(`/products?${query}&limit=24`), placeholderData: (old) => old });
  // The colours that have pieces for this occasion and kind, whatever stone is chosen now
  const { data: colours } = useQuery({ queryKey: ["finder-tones", moment, kind], queryFn: () => api<Listing>(`/products?${new URLSearchParams({ occasion: moment, ...(kind && { category: kind }) })}&limit=1`), select: (d) => new Set((d.facets.tone ?? []).map((t) => t.value)) });
  const has = (v: string) => !v || !colours || colours.has(v);
  useEffect(() => { if (stone && !has(stone)) setStone(""); }); // a colour with nothing left for the new choice falls back to any stone
  const all = data?.items ?? [];
  const picks = [...all.filter((p) => !shown.includes(p.slug)), ...all.filter((p) => shown.includes(p.slug))].slice(0, 3); // pieces not yet seen on this page come first
  const count = data?.total ?? 0;
  return (
    <section className="finder" id="find" aria-label="Jewellery finder">
      <div className="wrap finder-in">
        <div className="finder-ask">
          <Lines lines={["Tell us,", <>we will <em className="gold">find it</em></>]} />
          <Rise>
            <p className="finder-line">
              I am looking for something for <Blank label="Occasion" value={moment} options={MOMENTS} onChange={setMoment} />,{" "}
              with <Blank label="Stone" value={stone} options={STONES.filter(([v]) => has(v) || v === stone)} onChange={setStone} />,{" "}
              and it should be <Blank label="Kind" value={kind} options={KINDS} onChange={setKind} />.
            </p>
          </Rise>
          <div className="finder-gems" role="group" aria-label="Choose a stone">
            {STONES.slice(1).filter(([name]) => has(name)).map(([name]) => ( // only colours we have for this occasion and kind
              <button key={name} type="button" aria-pressed={stone === name} onClick={() => setStone(stone === name ? "" : name)}>
                <img src={`/gems/${GEM[name]}.webp`} alt="" width={560} height={560} loading="lazy" decoding="async" /><span>{titled(name)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="finder-found">
          <div className="row between">
            <p aria-live="polite">{isError ? "The catalogue did not answer" : !data ? "Looking" : count ? `${count} ${count === 1 ? "piece" : "pieces"} for you` : "Nothing fits all three yet"}</p>
            {isError ? <button type="button" className="link" onClick={() => void refetch()}>Try again</button> : count > 0 && <Link className="link" to={`/shop?${query}`}>See {count === 1 ? "it" : "them all"}</Link>}
          </div>
          {data && !count ? (
            <div className="finder-none">
              <p>We have nothing with {wordsFor(STONES, stone)} for {wordsFor(MOMENTS, moment)} in {wordsFor(KINDS, kind)}. Loosen one part and look again.</p>
              <div className="row">{kind && <button type="button" className="btn line slim" onClick={() => setKind("")}>Any kind</button>}{stone && <button type="button" className="btn line slim" onClick={() => setStone("")}>Any stone</button>}</div>
            </div>
          ) : (
            <div className="finder-three">
              {data && ready ? (
                <AnimatePresence mode="popLayout" initial={false}>
                  {picks.map((p, i) => <motion.div key={p.id} layout="position" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.55, delay: i * 0.07, ease: EASE }}><ProductCard p={p} /></motion.div>)}
                </AnimatePresence>
              ) : <CardSkeletons n={3} />}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
