import { useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BRAND } from "../config";
import { api, day, type OrderT } from "../lib/api";
import { useStore } from "../lib/store";
import { Err, Field, Icon, Meta, Tracker, useForm } from "../ui/kit";
import { Crest } from "../ui/Logo";

const Doc = ({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) => (
  <div className="wrap doc page-end"><Meta title={title} description={intro} /><header className="page-head"><h1>{title}</h1>{intro && <p className="lead">{intro}</p>}</header>{children}</div>
);

export function About() {
  return (
    <>
      <Meta title="Our story" description="Why a jewellery house is named after a line of light." />
      <section className="about-top"><img src="/photos/dark-portrait.webp" alt="A woman wearing a gold flower pendant and ring" /><div className="wrap"><Crest /><h1>We look at the light first</h1></div></section>
      <div className="wrap about page-end">
        <div className="about-row"><h2>The line in the stone</h2><p>Chatoyance is the narrow band of light that glides across certain stones when they move. In French it means, roughly, shining like a cat's eye. Our crest is built from that idea: a cut gem that happens to have ears, with a single slit of light at its centre.</p></div>
        <figure className="about-wide"><img src="/photos/stones.webp" alt="Cabochon rings resting on river stones" loading="lazy" /></figure>
        <div className="about-row"><h2>How we draw</h2><p>Every design begins as a precise three-dimensional model. We study how light enters a stone and where it leaves, how high a setting stands, and whether an earring hangs the way it should. That same model is what you turn on the product page. Nothing is hidden from you, because it is the thing we worked from.</p></div>
        <div className="about-row"><h2>What we tell you</h2><p>The metal and its purity. The stone, and whether it is natural, lab-grown or simulated. The weight and the measurements. If a piece is silver with gold plating, the page says so.</p></div>
        <div className="row" style={{ justifyContent: "center" }}><Link className="btn" to="/collections/chatoyance">SEE THE SIGNATURE COLLECTION</Link></div>
      </div>
    </>
  );
}

const SIZES = [["10", "15.9", "49.9"], ["12", "16.5", "51.8"], ["14", "17.2", "54.0"], ["16", "17.8", "55.9"], ["18", "18.5", "58.1"]];
export function Help() {
  const faq: [string, ReactNode][] = [
    ["Can I change or cancel an order?", <>Open the order in <Link className="link" to="/account/orders">your account</Link>. You can cancel until it ships.</>],
    ["Is it a real diamond?", "Where a page says lab-grown diamond, the stone is a diamond that was grown rather than mined. Zirconia and simulated stones are always named as such."],
    ["Can you make something different?", <>Often, yes. Design it on the <Link className="link" to="/">homepage viewer</Link> and use “Ask us to make this one”, or <Link className="link" to="/contact">write to us</Link>.</>],
    ["Will the price be in the box?", "No. Parcels never include prices, and you can add a handwritten note at checkout."],
  ];
  return (
    <Doc title="How can we help?" intro="Delivery, returns, sizes and care.">
      <nav className="doc-jump" aria-label="On this page">{[["delivery", "Delivery"], ["returns", "Returns"], ["sizes", "Size guide"], ["care", "Jewellery care"], ["questions", "Questions"]].map(([id, l]) => <a key={id} className="chip" href={`#${id}`}>{l}</a>)}</nav>
      <section id="delivery"><h2>Delivery</h2><p>Delivery is free on orders over ₹2,000 and ₹99 below that. Parcels are insured and need a signature. Enter your pincode on any product page for a date. Most cities take three to five working days; the North East, Jammu, Kashmir and Ladakh take about eight.</p><p>You can follow a parcel on the <Link className="link" to="/track">tracking page</Link> with your order number and email.</p></section>
      <section id="returns"><h2>Returns</h2><p>Return an unworn piece within {BRAND.returnDays} days of delivery for a full refund. <Link className="link" to="/contact?subject=Return">Write to us</Link> with your order number and we will arrange an insured pickup. Refunds go back to the way you paid. Engraved and made-to-order pieces cannot be returned unless something is wrong with them.</p></section>
      <section id="sizes"><h2>Size guide</h2><p>Wrap a strip of paper around your finger, mark where it meets, and measure the length in millimetres. Measure in the evening, when fingers are at their largest. Between two sizes, choose the larger.</p>
        <div className="scroll"><table><caption className="sr">Indian ring sizes</caption><thead><tr><th scope="col">Ring size</th><th scope="col">Inside diameter (mm)</th><th scope="col">Circumference (mm)</th></tr></thead><tbody>{SIZES.map((r) => <tr key={r[0]}>{r.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody></table></div>
        <p>For bangles, press your thumb to your little finger and measure around the widest part of your hand. 17.8 to 19.2 cm is a 2.4, up to 20.6 cm a 2.6, and up to 22.2 cm a 2.8.</p></section>
      <section id="care"><h2>Jewellery care</h2><p>Put jewellery on last and take it off first. Keep it away from perfume, chlorine and the gym.</p><p><b>Gold and diamonds</b> clean well in warm water with a drop of mild soap and a soft brush. <b>Silver</b> likes to be worn; use a polishing cloth when it dulls. <b>Plated pieces</b> need only a soft dry cloth. <b>Pearls</b> should be wiped after wearing and stored flat.</p></section>
      <section id="questions"><h2>Questions</h2>{faq.map(([q, a]) => <details key={q}><summary>{q}<Icon name="plus" /></summary><p>{a}</p></details>)}</section>
    </Doc>
  );
}

export function Contact() {
  const [q] = useSearchParams();
  const user = useStore((s) => s.user);
  const [done, setDone] = useState("");
  const f = useForm((d) => api<{ message: string }>("/contact", { body: d }), (r) => setDone(r.message));
  return (
    <Doc title="Write to us" intro="Questions about a piece, an order or something you would like made.">
      <div className="two contact">
        {done ? <div className="panel stack" role="status"><Crest className="small-crest" /><p className="lead">{done}</p><Link className="btn" to="/shop">BACK TO THE SHOP</Link></div> : (
          <form className="panel stack" {...f.formProps}>
            <div className="grid2"><Field label="Your name" name="name" defaultValue={user?.name} autoComplete="name" error={f.errors.name} /><Field label="Email" type="email" name="email" defaultValue={user?.email} autoComplete="email" error={f.errors.email} /></div>
            <Field label="Subject" name="subject" defaultValue={q.get("subject")?.slice(0, 120) ?? ""} error={f.errors.subject} maxLength={120} />
            <Field label="Message" as="textarea" name="body" error={f.errors.body} maxLength={3000} />
            <Err>{f.message}</Err><button className="btn" disabled={f.busy}>SEND MESSAGE</button>
          </form>
        )}
        <div className="stack"><img src="/photos/magazine-s.webp" alt="" style={{ aspectRatio: "4/3", objectFit: "cover", width: "100%" }} /><p>{BRAND.hours}</p>{BRAND.phone && <p>{BRAND.phone}</p>}{BRAND.email && <p>{BRAND.email}</p>}{BRAND.address && <p>{BRAND.address}</p>}</div>
      </div>
    </Doc>
  );
}

export function Track() {
  const [order, setOrder] = useState<(Pick<OrderT, "number" | "status" | "history" | "carrier" | "trackingNumber" | "expectedBy"> & { items: { name: string; image: string; qty: number }[] }) | null>(null);
  const user = useStore((s) => s.user);
  const f = useForm((d) => api("/orders/track", { body: d }), (r) => setOrder(r.order));
  return (
    <Doc title="Track an order" intro="Your order number is in the confirmation email. It starts with PC.">
      <form className="panel track-form" {...f.formProps}><Field label="Order number" name="number" placeholder="PC261218-A1B2C3" error={f.errors.number} autoCapitalize="characters" /><Field label="Email used for the order" name="email" type="email" defaultValue={user?.email} autoComplete="email" error={f.errors.email} /><button className="btn" disabled={f.busy}>FIND MY ORDER</button>{!Object.keys(f.errors).length && <Err>{f.message}</Err>}</form>
      {order && <div className="stack" style={{ paddingTop: "2.5rem" }} role="status"><h2 className="h2" style={{ margin: 0 }}>Order <span className="ono">{order.number}</span></h2>{order.expectedBy && !["delivered", "cancelled", "returned"].includes(order.status) && <p>Expected by {day(order.expectedBy, false)}</p>}<Tracker order={order} /><ul className="mini">{order.items.map((i) => <li key={i.name}><img src={i.image} alt="" /><span>{i.name}</span><span>Quantity {i.qty}</span></li>)}</ul></div>}
    </Doc>
  );
}

export function Privacy() {
  return (
    <Doc title="Privacy policy" intro="What we keep, why we keep it and how to have it removed.">
      <section><h2>What we collect</h2><p>When you create an account or order, we store your name, email, phone number, delivery addresses and order history. Your password is stored only as a one-way hash. If you join our letters or write to us, we keep your email and message.</p></section>
      <section><h2>Payments</h2><p>Online payments are handled by Razorpay. Card and bank details go directly to them and never reach our servers. We keep the payment reference so we can match it to your order and issue refunds.</p></section>
      <section><h2>Cookies and storage</h2><p>We set one essential cookie to keep you signed in. Your bag, wishlist and recently viewed pieces are kept in your browser. We do not use advertising trackers.</p></section>
      <section><h2>Who sees it</h2><p>Couriers receive the name, address and phone number needed to deliver your parcel. We do not sell personal information.</p></section>
      <section><h2>Your choices</h2><p>You can edit your details and addresses in your account at any time. To receive a copy of your data or have your account deleted, <Link className="link" to="/contact?subject=Privacy">write to us</Link>. We may need to keep invoices for as long as tax law requires.</p></section>
    </Doc>
  );
}
export function Terms() {
  return (
    <Doc title="Terms and conditions" intro="The agreement between you and Rajani Jewels when you use this site or place an order.">
      <section><h2>Orders</h2><p>An order is confirmed when payment is received or, for cash on delivery, when we send a confirmation. If a piece turns out to be unavailable, we will tell you and refund you in full.</p></section>
      <section><h2>Prices</h2><p>Prices are in Indian rupees and include GST. Metal prices move, so the price on the page may change, but never after your order is confirmed.</p></section>
      <section><h2>Product information</h2><p>Photographs and 3D views are made from our design models. Handwork means that weight and measurements may vary slightly from the figures shown.</p></section>
      <section><h2>Delivery and returns</h2><p>Our <Link className="link" to="/help#delivery">delivery</Link> and <Link className="link" to="/help#returns">returns</Link> pages form part of these terms.</p></section>
      <section><h2>Offers</h2><p>Codes cannot be combined, exchanged for cash or used after they expire. Some can be used only once per customer.</p></section>
      <section><h2>Law</h2><p>These terms are governed by the laws of India. Nothing here limits your rights as a consumer.</p></section>
    </Doc>
  );
}
