import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

/** An open jewel box. The lid lifts when it scrolls into view, then pieces rise out of it one after another. */
export function JewelBox({ pieces, to, label, className = "" }: { pieces: [string, string, string]; to: string; label: string; className?: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setOpen(e.isIntersecting), { threshold: 0.35 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return (
    <Link ref={ref} to={to} aria-label={label} className={`jbox ${open ? "open" : ""} ${className}`}>
      <svg className="jbox-lid" viewBox="0 0 200 70" aria-hidden><path d="M22 70L34 4H166L178 70Z" fill="#740b26" stroke="url(#pc-gold)" strokeWidth="2.5" strokeLinejoin="round" /><path d="M34 64L43 12H157L166 64Z" fill="#b31f4d" stroke="url(#pc-gold)" strokeWidth=".8" /></svg>
      <svg className="jbox-in" viewBox="0 0 200 24" aria-hidden><path d="M22 1H178L190 23H10Z" fill="#2e020d" stroke="url(#pc-gold)" strokeWidth="1.5" /></svg>
      <i className="jbox-glow" />
      <span className="jbox-stage">{pieces.map((s) => <img key={s} src={`/products/${s}/cut.webp`} alt="" loading="lazy" decoding="async" />)}</span>
      <span className="jbox-front"><img src="/logo-mark.webp" alt="" /></span>
      {[0, 1, 2, 3, 4].map((k) => <b key={k} className="jbox-spark" />)}
    </Link>
  );
}
