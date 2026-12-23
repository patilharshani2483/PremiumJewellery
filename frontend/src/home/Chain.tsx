import { useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import type { Card } from "../lib/api";
import { askFor } from "../lib/enquire";
import { Icon } from "../ui/kit";
import "../styles/chain.css";

/** New pieces photographed on light satin, so the chain reads as one display. Other photographs stay in the shop. */
export const LIGHT = new Set("29933,29963,29979,29982,29992,29995,29998,30001,30010,30014,30020,30023,30032,30067,30103,30130,30142,30145,30148,30154,30170,30209,30254,30293,30326,30335,30377,30434,30437,30449,30452,30461,31027,31062,31065,31073,31077,31079,31080,31085,31089,31092".split(","));

/**
 * New pieces hung on a gold chain. Each is a small pendulum: scrolling the page, sliding the chain or brushing past with the mouse
 * sets it swinging, and it settles by itself. The numbers are only worked out while the chain is on screen.
 */
export function Chain({ items }: { items: Card[] }) {
  const calm = useReducedMotion();
  const rail = useRef<HTMLDivElement>(null);
  const push = useRef<Record<number, number>>({});
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const go = (d: number) => rail.current?.scrollBy({ left: d * rail.current.clientWidth * (rail.current.clientWidth < 700 ? 1 : 0.7), behavior: "smooth" }); // phones: one whole pair at a time

  useEffect(() => {
    const el = rail.current!;
    if (calm) return;
    const bobs = [...el.querySelectorAll<HTMLElement>(".bob")].map((node, i) => ({ node, a: 0, v: 0, k: 15 - (i % 3) * 3.2 })); // longer threads swing slower
    let frame = 0, last = 0, left = el.scrollLeft, top = scrollY, slide = 0;
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      const dx = el.scrollLeft - left, dy = scrollY - top;
      left = el.scrollLeft; top = scrollY;
      const speed = dx / dt, jolt = speed - slide;
      slide = speed;
      bobs.forEach((b, i) => {
        const hand = push.current[i] ?? 0;
        push.current[i] = 0;
        b.v += (-b.k * b.a - 1.15 * b.v + Math.sin(now / 1700 + i * 1.3) * 5) * dt - jolt * 0.014 + Math.max(-60, Math.min(60, dy)) * 0.05 * (i % 2 ? 1 : -1) + hand;
        b.v = Math.max(-90, Math.min(90, b.v));
        b.a = Math.max(-17, Math.min(17, b.a + b.v * dt));
        b.node.style.transform = `rotate(${b.a.toFixed(2)}deg)`;
      });
      frame = requestAnimationFrame(step);
    };
    const o = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) { last = performance.now(); left = el.scrollLeft; top = scrollY; frame = requestAnimationFrame(step); } });
    o.observe(el);
    return () => { o.disconnect(); cancelAnimationFrame(frame); };
  }, [calm, items.length]);

  return (
    <div className="chain">
      <div className="chain-rail" ref={rail} tabIndex={0} role="region" aria-label="New arrivals"
        onPointerDown={(e) => { if (e.pointerType === "mouse" && e.button === 0) drag.current = { x: e.clientX, left: rail.current!.scrollLeft, moved: false }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; if (Math.abs(e.clientX - d.x) > 5) d.moved = true; if (d.moved) rail.current!.scrollLeft = d.left - (e.clientX - d.x); }}
        onPointerUp={() => setTimeout(() => { drag.current = null; }, 0)} onPointerLeave={() => { drag.current = null; }}
        onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }} onDragStart={(e) => e.preventDefault()}>
        <ol>
          {items.map((p, i) => (
            <li key={p.id} style={{ "--drop": `${[2.2, 5.6, 3.6][i % 3]}rem` } as React.CSSProperties}>
              <svg viewBox="0 0 240 44" preserveAspectRatio="none" aria-hidden><path d="M0 3Q120 77 240 3" /><path d="M0 3Q120 77 240 3" /></svg>
              <div className="bob" onPointerEnter={(e) => { if (e.pointerType === "mouse") push.current[i] = Math.max(-26, Math.min(26, (e.movementX || 6) * 1.6)); }}>
                <i className="bob-thread" aria-hidden />
                <Link to={`/product/${p.slug}`} className="bob-gem" tabIndex={-1} aria-hidden draggable={false}><img src={p.images[0]?.small || p.images[0]?.src} alt="" width={360} height={450} loading="lazy" decoding="async" draggable={false} /></Link>
                <h3><Link to={`/product/${p.slug}`} draggable={false}>{p.name}</Link></h3>
                <p>{p.purity || p.typeName}</p>
                {!p.price && <a className="link" href={askFor(p)} target="_blank" rel="noreferrer" draggable={false}>Enquire<span className="sr"> about {p.name}, {p.sku}, on WhatsApp</span></a>}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="chain-keys"><button type="button" className="icon-btn ring" aria-label="Slide back" onClick={() => go(-1)}><Icon name="left" /></button><button type="button" className="icon-btn ring" aria-label="Slide forward" onClick={() => go(1)}><Icon name="right" /></button></div>
    </div>
  );
}
