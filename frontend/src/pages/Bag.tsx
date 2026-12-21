import { Link, useNavigate } from "react-router-dom";
import { inr, type Quote } from "../lib/api";
import { useQuote, useStore } from "../lib/store";
import { BagLines } from "../layout/Shell";
import { Empty, Err, Meta } from "../ui/kit";

export function Sums({ q }: { q: Quote }) {
  return (
    <div className="sums">
      <div><span>Subtotal</span><span>{inr(q.subtotal)}</span></div>
      {q.discount > 0 && <div className="good"><span>Code {q.coupon!.code}</span><span>−{inr(q.discount)}</span></div>}
      <div><span>Delivery</span><span>{q.shipping ? inr(q.shipping) : "Free"}</span></div>
      <div className="total"><span>Total</span><span>{inr(q.total)}</span></div>
      <p className="small muted">All prices include GST.{q.savings > 0 && ` You are saving ${inr(q.savings)} on offers.`}</p>
    </div>
  );
}
export function CouponBox({ q }: { q?: Quote }) {
  const { coupon, set } = useStore();
  return (
    <form className="stack" style={{ gap: ".5rem" }} onSubmit={(e) => { e.preventDefault(); set({ coupon: String(new FormData(e.currentTarget).get("code")).trim().toUpperCase() }); }}>
      <div className="news-row"><input key={coupon} name="code" className="input" defaultValue={coupon} placeholder="Offer code" aria-label="Offer code" maxLength={30} style={{ textTransform: "uppercase" }} /><button className="btn slim">Apply</button></div>
      {coupon && q?.coupon && (q.coupon.ok ? <p className="small" style={{ color: "var(--color-gold-light)" }}>{q.coupon.message}</p> : <Err>{q.coupon.message}</Err>)}
      {coupon && <button type="button" className="link small" style={{ justifySelf: "start" }} onClick={() => set({ coupon: "" })}>Remove code</button>}
    </form>
  );
}
export default function Bag() {
  const { lines } = useStore();
  const { data } = useQuote();
  const nav = useNavigate();
  const blocked = data?.items.some((i) => !i.available);
  return (
    <div className="wrap page-end">
      <Meta title="Your bag" noindex />
      <header className="page-head"><h1>Your bag</h1></header>
      {!lines.length ? <Empty title="Nothing here yet" text="Pieces you choose will wait for you in this bag." to="/shop" cta="Browse jewellery" /> : (
        <div className="split">
          <BagLines />
          <aside className="panel stack">
            <h2>Summary</h2>
            <CouponBox q={data} />
            {data && <Sums q={data} />}
            {blocked && <Err>Some pieces are not available in that quantity. Adjust them to continue.</Err>}
            <button type="button" className="btn wide" disabled={!data || blocked} onClick={() => nav("/checkout")}>Check out</button>
            <Link className="link" to="/shop" style={{ justifySelf: "center" }}>Keep browsing</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
