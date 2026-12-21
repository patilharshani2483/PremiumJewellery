import { Link } from "react-router-dom";
import { face, focusOf, frameOf, small } from "../config";
import type { Site } from "../lib/api";
import { Lines, Rise } from "./reveal";
import "../styles/decks.css";

/** Collections, each a full screen that the next one slides over. */
export function Decks({ shown, more = false }: { shown: Site["collections"]; more?: boolean }) {
  return (
    <section className="decks" aria-label="Collections">
      {shown.map((c, i) => {
        const src = face(c.slug, c.image);
        return (
          <article className={`deck ${i % 2 ? "flip" : ""} ${frameOf(src)}`} key={c.slug}>
            <div className="deck-photo"><img src={src} srcSet={src !== small(src) ? `${small(src)} 800w, ${src} 1800w` : undefined} sizes="(max-width: 800px) 100vw, 64vw" alt="" style={{ objectPosition: focusOf(src) }} loading="lazy" decoding="async" /></div>
            <div className="wrap"><div className="deck-words">
              <Lines lines={c.name.split(" ").map((w, k, a) => (k === a.length - 1 ? <em className="gold">{w}</em> : w))} />
              <Rise><p>{c.description || c.tagline}</p></Rise>
              <div className="row"><Link className="btn" to={`/collections/${c.slug}`}>See the collection</Link>{more && i === shown.length - 1 && <Link className="link" to="/collections">All collections</Link>}</div>
            </div></div>
          </article>
        );
      })}
    </section>
  );
}
