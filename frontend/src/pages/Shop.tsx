import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { banner, EDITS, focusOf } from "../config";
import { api, inr, titled, type Facet, type Listing } from "../lib/api";
import { useSite } from "../lib/store";
import { CardSkeletons, Drawer, Empty, Failed, Icon, Meta, ProductCard } from "../ui/kit";
import { NotFound } from "./NotFound";

const FILTERS = ["category", "type", "collection", "material", "stone", "occasion"] as const;
type Key = (typeof FILTERS)[number];
const TITLES: Record<Key, string> = { category: "Category", type: "Type", collection: "Collection", material: "Metal", stone: "Stone", occasion: "Occasion" };
const MOMENTS: Record<string, string> = { bridal: "Wedding & Bridal", party: "Party Wear", traditional: "Traditional & Festive", daily: "Daily & Office Wear" };
const SORTS = [["featured", "Featured"], ["newest", "Newest"], ["price-asc", "Price, low to high"], ["price-desc", "Price, high to low"], ["rating", "Best rated"]] as const;

/** 26 pieces with two of them four times the size fill eight even rows of four. */
const PAGE = 26;
const leads = (n: number) => (n >= 6 ? [0, ...(n >= 14 ? [9] : [])] : []);

export default function Shop() {
  const { slug, collection } = useParams();
  const [q, setQ] = useSearchParams();
  const { data: site } = useSite();
  const [open, setOpen] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const latest = useRef(q); // quick successive changes build on each other, not on the last render
  useEffect(() => { latest.current = q; }, [q]);

  const edit = slug ? EDITS[slug] : undefined;
  const cat = site?.categories.find((c) => c.slug === slug);
  const col = site?.collections.find((c) => c.slug === collection);
  const unknown = site && ((slug && !edit && !cat) || (collection && !col));
  const locked = [...(edit?.locked ?? []), ...(slug && !edit ? ["category"] : []), ...(collection ? ["collection"] : [])];
  const params = new URLSearchParams({ ...(edit?.params ?? {}), ...(slug && !edit ? { category: slug } : {}), ...(collection ? { collection } : {}) });
  q.forEach((v, k) => { if (!locked.includes(k)) params.set(k, v); });
  if (!params.has("limit")) params.set("limit", String(PAGE));
  const query = params.toString();
  const { data, error, refetch, isPlaceholderData } = useQuery({ queryKey: ["shop", query], queryFn: ({ signal }) => api<Listing>(`/products?${query}`, { signal }), placeholderData: keepPreviousData, enabled: !unknown });

  const text = q.get("q") ?? "";
  const title = edit?.title ?? cat?.name ?? col?.name ?? (text ? `Results for “${text}”` : q.get("occasion") ? MOMENTS[q.get("occasion")!] ?? `${titled(q.get("occasion")!)} jewellery` : q.get("sale") ? "On offer" : "All jewellery");
  const intro = edit?.intro ?? cat?.tagline ?? col?.description ?? "";
  const image: string | undefined = edit ? `/photos/${edit.image}.webp` : banner(slug ?? "", cat?.image) ?? banner(collection ?? "", col?.image) ?? (slug || collection ? undefined : "/photos/dark-portrait.webp");
  const names: Record<string, string> = Object.fromEntries([...(site?.categories ?? []), ...(site?.collections ?? [])].map((c) => [c.slug, c.name]));
  const name = (k: Key, v: string) => k === "type" ? data?.facets.type.find((t) => t.value === v)?.label ?? titled(v) : names[v] ?? (k === "material" ? { gold: "Gold", silver: "Silver", platinum: "Platinum", other: "Gold tone" }[v] ?? v : v === "None" ? "No stone" : titled(v));

  const change = (fn: (p: URLSearchParams) => void, keepPage = false) => {
    const p = new URLSearchParams(latest.current);
    fn(p);
    if (!keepPage) p.delete("page");
    latest.current = p;
    setQ(p, { preventScrollReset: true });
  };
  const values = (k: string) => (q.get(k) ?? "").split(",").filter(Boolean);
  const toggle = (k: Key, v: string) => change((p) => {
    const now = (p.get(k) ?? "").split(",").filter(Boolean);
    const next = now.includes(v) ? now.filter((x) => x !== v) : [...now, v];
    if (next.length) p.set(k, next.join(","));
    else p.delete(k);
  });
  const clear = () => change((p) => ["min", "max", "sale", ...FILTERS].forEach((k) => p.delete(k)));
  const min = q.get("min");
  const max = q.get("max");
  const chips: [string, () => void][] = [
    ...FILTERS.filter((k) => !locked.includes(k)).flatMap((k) => values(k).map((v): [string, () => void] => [name(k, v), () => toggle(k, v)])),
    ...(min || max ? [[min && max ? `${inr(+min)} to ${inr(+max)}` : max ? `Under ${inr(+max)}` : `Over ${inr(+min!)}`, () => change((p) => { p.delete("min"); p.delete("max"); })] as [string, () => void]] : []),
    ...(q.get("sale") ? [["On offer", () => change((p) => p.delete("sale"))] as [string, () => void]] : []),
    ...(text ? [[`“${text}”`, () => change((p) => p.delete("q"))] as [string, () => void]] : []),
  ];
  const turn = (n: number) => {
    change((p) => (n > 1 ? p.set("page", String(n)) : p.delete("page")), true);
    top.current?.scrollIntoView({ behavior: "smooth" });
  };
  const setPrice = (lo: string, hi: string) => change((p) => { lo ? p.set("min", lo) : p.delete("min"); hi ? p.set("max", hi) : p.delete("max"); });

  if (unknown) return <NotFound />;
  const filters = data && (
    <div className="filters">
      {FILTERS.filter((k) => !locked.includes(k) && data.facets[k].length > 1).map((k) => <Group key={k} title={TITLES[k]} items={data.facets[k]} chosen={values(k)} label={(v) => name(k, v)} onPick={(v) => toggle(k, v)} />)}
      {data.facets.price.max > 0 && <><PriceFilter key={`${min}-${max}`} min={min ?? ""} max={max ?? ""} range={data.facets.price} onSet={setPrice} />
      <label className="check"><input type="checkbox" checked={q.get("sale") === "1"} onChange={(e) => change((p) => (e.target.checked ? p.set("sale", "1") : p.delete("sale")))} />Show only pieces on offer</label></>}
    </div>
  );
  return (
    <>
      <Meta title={title} description={intro || `${title} from Rajani Jewels.`} image={image} noindex={Boolean(text)} />
      <header className="shop-head">
        {image && <motion.img key={image} src={image} alt="" style={{ objectPosition: focusOf(image) }} initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.8, ease: [0.22, 0.8, 0.24, 1] }} />}
        <div className="wrap"><h1>{title}</h1>{intro && <p>{intro}</p>}</div>
      </header>
      <div className="wrap shop page-end" ref={top}>
        {!edit && !collection && <nav className="shop-cats" aria-label="Categories"><Link to="/shop" className={slug ? "" : "on"}>All</Link>{site?.categories.map((c) => <Link key={c.slug} to={`/shop/${c.slug}`} className={slug === c.slug ? "on" : ""} aria-current={slug === c.slug ? "page" : undefined}>{c.name}</Link>)}</nav>}
        <div>
          <div className="shop-bar">
            <button type="button" className="chip" onClick={() => setOpen(true)}><Icon name="filter" />Filter{chips.length ? ` (${chips.length})` : ""}</button>
            <p aria-live="polite" className="num muted">{data ? `${data.total} ${data.total === 1 ? "piece" : "pieces"}` : "Loading"}</p>
            <label className="sort"><span>Sort by</span><select aria-label="Sort by" value={q.get("sort") ?? edit?.params.sort ?? "featured"} onChange={(e) => change((p) => p.set("sort", e.target.value))}>{SORTS.filter(([v]) => !v.startsWith("price") || (data?.facets.price.max ?? 0) > 0).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          </div>
          {chips.length > 0 && <ul className="row chosen">{chips.map(([l, off]) => <li key={l}><button type="button" className="chip on" onClick={off} aria-label={`Remove filter ${l}`}>{l}<Icon name="close" /></button></li>)}</ul>}
          {error ? <Failed error={error} retry={() => void refetch()} /> : data && !data.items.length ? (
            <div className="stack"><Empty title="Nothing fits all of that" text="Remove a filter or two, or try a different word." /><button type="button" className="btn" style={{ justifySelf: "center" }} onClick={() => setQ({})}>Clear everything</button></div>
          ) : (
            <div className={`grid-products ${data && leads(data.items.length).length ? "spread" : ""}`} style={{ opacity: isPlaceholderData ? 0.5 : 1, transition: "opacity .25s" }}>
              {data ? data.items.map((p, i) => (
                <motion.div key={p.id} className={leads(data.items.length).includes(i) ? `feature ${i ? "right" : ""}` : ""} style={{ minWidth: 0 }} initial={{ opacity: 0.3, y: 34, rotateX: 8, transformPerspective: 1100 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: true, margin: "0px 0px 12% 0px" }} transition={{ duration: 0.7, delay: (i % 4) * 0.05, ease: [0.22, 0.8, 0.24, 1] }}><ProductCard p={p} eager={i < 4} lead={leads(data.items.length).includes(i)} /></motion.div>
              )) : <CardSkeletons n={8} />}
            </div>
          )}
          {data && data.pages > 1 && (
            <nav className="pager" aria-label="Pages">
              <button type="button" className="icon-btn ring" aria-label="Previous page" disabled={data.page === 1} onClick={() => turn(data.page - 1)}><Icon name="left" /></button>
              {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => <button type="button" key={n} aria-current={n === data.page ? "page" : undefined} aria-label={`Page ${n}`} onClick={() => turn(n)}>{n}</button>)}
              <button type="button" className="icon-btn ring" aria-label="Next page" disabled={data.page === data.pages} onClick={() => turn(data.page + 1)}><Icon name="right" /></button>
            </nav>
          )}
        </div>
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title="Filters" side="left" foot={<div className="row" style={{ flexWrap: "nowrap" }}><button type="button" className="btn line wide" onClick={clear}>Clear</button><button type="button" className="btn wide" onClick={() => setOpen(false)}>Show {data?.total ?? ""}</button></div>}>{filters}</Drawer>
    </>
  );
}

function Group({ title, items, chosen, label, onPick }: { title: string; items: Facet[]; chosen: string[]; label: (v: string) => string; onPick: (v: string) => void }) {
  return (
    <details open><summary>{title}<Icon name="down" /></summary>
      <ul>{items.map((f) => <li key={f.value}><label className="check"><input type="checkbox" checked={chosen.includes(f.value)} onChange={() => onPick(f.value)} /><span>{label(f.value)}</span><span className="muted num">{f.count}</span></label></li>)}</ul>
    </details>
  );
}
function PriceFilter({ min, max, range, onSet }: { min: string; max: string; range: { min: number; max: number }; onSet: (a: string, b: string) => void }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [min, max]);
  const go = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const [a, b] = ["lo", "hi"].map((k) => String(f.get(k)).replace(/\D/g, ""));
    if (a && b && +a > +b) return setBad(true);
    onSet(a, b);
  };
  return (
    <details open><summary>Price<Icon name="down" /></summary>
      <form className="price-form" onSubmit={go}>
        <input className="input" name="lo" inputMode="numeric" defaultValue={min} placeholder={inr(range.min)} aria-label="Lowest price" /><span>to</span><input className="input" name="hi" inputMode="numeric" defaultValue={max} placeholder={inr(range.max)} aria-label="Highest price" />
        <button className="btn slim line">Set</button>
      </form>
      {bad && <p className="err">The lowest price is above the highest.</p>}
    </details>
  );
}

