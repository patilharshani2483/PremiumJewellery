import { useLayoutEffect, useRef, useState } from "react";
import { inr } from "../lib/api";

/** Single-hue charts: one series each, so the heading names what is plotted and no legend is needed. */
const compact = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(1)}L` : n >= 1e3 ? `₹${+(n / 1e3).toFixed(1)}K` : `₹${n}`);
const short = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

function ceiling(max: number) {
  if (max <= 0) return 4000;
  const unit = 10 ** Math.floor(Math.log10(max / 4));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * unit).find((s) => s * 4 >= max)!;
  return step * 4;
}

export function SalesLine({ data }: { data: { date: string; revenue: number; orders: number }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(700);
  const [at, setAt] = useState<number | null>(null);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const H = 270, L = 58, R = 14, T = 14, B = 30;
  const top = ceiling(Math.max(...data.map((d) => d.revenue)));
  const x = (i: number) => L + (i / Math.max(1, data.length - 1)) * (w - L - R);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const path = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.revenue).toFixed(1)}`).join("");
  const every = Math.max(1, Math.ceil(data.length / Math.floor((w - L) / 78)));
  const d = at === null ? null : data[at];
  return (
    <div className="chart" ref={box}>
      <svg width={w} height={H} role="group" tabIndex={0} aria-label="Daily sales. Use the left and right arrow keys to read each day."
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(data.length - 1, Math.max(0, Math.round(((e.clientX - r.left - L) / (w - L - R)) * (data.length - 1))))); }}
        onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onFocus={() => setAt((a) => a ?? data.length - 1)}
        onKeyDown={(e) => { const s = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (s) { e.preventDefault(); setAt((a) => Math.min(data.length - 1, Math.max(0, (a ?? data.length - 1) + s))); } }}>
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1={L} x2={w - R} y1={y((top / 4) * i)} y2={y((top / 4) * i)} className={i ? "grid" : "axis"} /><text x={L - 9} y={y((top / 4) * i) + 4} textAnchor="end">{compact((top / 4) * i)}</text></g>)}
        {data.map((p, i) => i % every === 0 && x(i) < w - 24 && <text key={p.date} x={x(i)} y={H - 8} textAnchor={i ? "middle" : "start"}>{short(p.date)}</text>)}
        <path d={`${path}L${x(data.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} className="area" />
        <path d={path} className="line" />
        {d && at !== null && <><line x1={x(at)} x2={x(at)} y1={T} y2={y(0)} className="cross" /><circle cx={x(at)} cy={y(d.revenue)} r={5} className="dot" /></>}
      </svg>
      {d && at !== null && <div className="tip" role="status" style={{ left: Math.min(Math.max(x(at), 80), w - 80), top: Math.max(0, y(d.revenue) - 84) }}><b>{inr(d.revenue)}</b><span>{d.orders} {d.orders === 1 ? "order" : "orders"}, {short(d.date)}</span></div>}
      <details className="table-view"><summary>Show as a table</summary><div className="scroll"><table><thead><tr><th scope="col">Day</th><th scope="col">Sales</th><th scope="col">Orders</th></tr></thead><tbody>{data.map((p) => <tr key={p.date}><td>{short(p.date)}</td><td>{inr(p.revenue)}</td><td>{p.orders}</td></tr>)}</tbody></table></div></details>
    </div>
  );
}

export function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((a, r) => a + r.value, 0);
  return (
    <ul className="hbars">
      {rows.map((r) => <li key={r.label} tabIndex={0}><span>{r.label}</span><i><b style={{ width: `${(r.value / max) * 100}%` }} /></i><span className="num">{inr(r.value)}</span><em>{Math.round((r.value / total) * 100)}% of sales</em></li>)}
    </ul>
  );
}
