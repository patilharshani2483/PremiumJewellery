import { Fragment, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { BRAND } from "../config";
import { CRAFTS, FAQS, policy, RING_SIZES, WHY, type Section } from "../content";
import { chat } from "../lib/enquire";
import { api, day, type OrderT } from "../lib/api";
import { useStore } from "../lib/store";
import { Err, Field, Icon, Meta, Tracker, useForm } from "../ui/kit";
import { Crest } from "../ui/Logo";
import { Lines, Picture } from "../ui/reveal";

const Doc = ({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) => (
  <div className="wrap doc page-end"><Meta title={title} description={intro} /><header className="page-head"><h1>{title}</h1>{intro && <p className="lead">{intro}</p>}</header>{children}</div>
);

export function About() {
  return (
    <>
      <Meta title="Our story" description="Rajani Jewels manufactures fine gold, polki, diamond and gemstone jewellery in Surat." image="/site/about.jpeg" />
      <section className="about-top"><img src="/site/slide-1.webp" alt="A bride in a wine velvet saree wearing a diamond choker" style={{ objectPosition: "82% 30%" }} /><div className="wrap"><Lines as="h1" now lines={["Where every design", "tells a story"]} /></div></section>
      <div className="wrap about page-end">
        <div className="about-row pic"><Picture tilt src="/site/about.jpeg" small="/site/about.jpeg" position="50% 20%" alt="Rajani Jorwal of Rajani Jewels in a gold saree" sizes="(max-width: 760px) 92vw, 34rem" /><div className="stack"><h2>Welcome to Rajani Jewels</h2><p>At Rajani Jewels, we manufacture fine jewellery that celebrates tradition, artistry, and elegance. From the royal allure of Polki to the brilliance of certified diamonds and the beauty of natural gemstones, every piece is crafted to be cherished for generations.</p><p>Based in Surat, the heart of India's diamond and jewellery industry, our skilled karigars blend heritage craftsmanship with modern design to create timeless jewellery for today and tomorrow.</p></div></div>
        <div className="about-row"><h2>Our mission</h2><p>To provide beautiful, reliable, and affordable jewelry to our customers while ensuring a smooth and trustworthy shopping experience.</p><h2>Our vision</h2><p>To become a trusted name in online jewelry shopping by delivering quality products and excellent customer service.</p></div>
        <div className="about-row pic flip"><Picture tilt src="/site/about-home.webp" small="/site/about-home.webp" alt="A diamond feather ring worn on a hand" sizes="(max-width: 760px) 92vw, 34rem" /><div className="stack"><h2>What we craft</h2><ul className="about-crafts">{CRAFTS.map((c) => <li key={c.title}><Link to={c.to}><b>{c.title}</b><span className="muted">{c.text}</span></Link></li>)}</ul></div></div>
        <div className="about-row">{WHY.map((w) => <Fragment key={w.title}><h2>{w.title}</h2><p>{w.text}</p></Fragment>)}</div>
        <section className="stack" id="certifications"><h2 className="h2">Certifications and authenticity</h2><div className="certs"><img src="/site/certificate-1.jpg" alt="Indian Diamond Institute diploma: Rajani Jorwal, Graduate Jewellery Professional, October 2023" width={1600} height={2263} loading="lazy" /><img src="/site/certificate-2.jpg" alt="International School of Gems and Jewellery certificate: Rajani Jorwal, Jewellery Sales and Marketing Program, April 2024" width={1600} height={1131} loading="lazy" /></div></section>
        <Link className="btn about-end" to="/collections">See the collections</Link>
      </div>
    </>
  );
}

const Part = ({ x }: { x: Section }) => <section><h2>{x.h}</h2><div className="stack">{x.p && <p>{x.p}</p>}{x.list && <ul className="ticks">{x.list.map((l) => <li key={l}>{l}</li>)}</ul>}</div></section>;
export function Help() {
  return (
    <Doc title="How can we help?" intro="Delivery, returns, sizes and care.">
      <nav className="doc-jump" aria-label="On this page">{[["delivery", "Delivery"], ["returns", "Returns"], ["sizes", "Size guide"], ["care", "Jewellery care"], ["questions", "Questions"]].map(([id, l]) => <a key={id} className="chip" href={`#${id}`}>{l}</a>)}</nav>
      <section id="delivery"><h2>Delivery</h2><p>{FAQS[1].a} {FAQS[5].a}</p><p>You can follow a parcel on the <Link className="link" to="/track">tracking page</Link> with your order number and email.</p></section>
      <section id="returns"><h2>Refunds and returns</h2><div className="stack"><p>{policy("refund-returns").intro}</p>{policy("refund-returns").sections.map((x) => <details key={x.h}><summary>{x.h}<Icon name="plus" /></summary>{x.p && <p>{x.p}</p>}{x.list && <ul className="ticks">{x.list.map((l) => <li key={l}>{l}</li>)}</ul>}</details>)}</div></section>
      <section id="sizes"><h2>Size guide</h2><p>Wrap a strip of paper around your finger, mark where it meets, and measure the length in millimetres. Measure in the evening, when fingers are at their largest. Between two sizes, choose the larger.</p>
        <div className="scroll"><table><caption className="sr">Indian ring sizes</caption><thead><tr><th scope="col">Ring size</th><th scope="col">Inside diameter (mm)</th><th scope="col">US size</th></tr></thead><tbody>{RING_SIZES.map((r) => <tr key={r[0]}>{r.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody></table></div>
        <p>For bangles, press your thumb to your little finger and measure around the widest part of your hand. 17.8 to 19.2 cm is a 2.4, up to 20.6 cm a 2.6, and up to 22.2 cm a 2.8.</p></section>
      <section id="care"><h2>Jewellery care</h2><p>Put jewellery on last and take it off first. Keep it away from perfume, chlorine and the gym.</p><p><b>Gold and diamonds</b> clean well in warm water with a drop of mild soap and a soft brush. <b>Silver</b> likes to be worn; use a polishing cloth when it dulls. <b>Plated pieces</b> need only a soft dry cloth. <b>Pearls</b> should be wiped after wearing and stored flat.</p></section>
      <section id="questions"><h2>Questions</h2>{FAQS.map(({ q, a }) => <details key={q}><summary>{q}<Icon name="plus" /></summary><p>{a}</p></details>)}</section>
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
        {done ? <div className="panel stack" role="status"><Crest className="small-crest" /><p className="lead">{done}</p><Link className="btn" to="/shop">Back to the shop</Link></div> : (
          <form className="panel stack" {...f.formProps}>
            <div className="grid2"><Field label="Your name" name="name" defaultValue={user?.name} autoComplete="name" error={f.errors.name} /><Field label="Email" type="email" name="email" defaultValue={user?.email} autoComplete="email" error={f.errors.email} /></div>
            <Field label="Subject" name="subject" defaultValue={q.get("subject")?.slice(0, 120) ?? ""} error={f.errors.subject} maxLength={120} />
            <Field label="Message" as="textarea" name="body" error={f.errors.body} maxLength={3000} />
            <Err>{f.message}</Err><button className="btn" disabled={f.busy}>Send message</button>
          </form>
        )}
        <div className="stack contact-side"><img src="/photos/halo-dark-s.webp" alt="" />{BRAND.hours && <p>{BRAND.hours}</p>}<p><a className="link" href={`tel:${BRAND.phone.replace(/\s/g, "")}`}>{BRAND.phone}</a></p><p><a className="link" href={chat()} target="_blank" rel="noreferrer">Chat on WhatsApp</a></p><p><a className="link" href={`mailto:${BRAND.email}`}>{BRAND.email}</a></p><p>{BRAND.address}</p><p><a className="link" href={BRAND.map} target="_blank" rel="noreferrer">Get directions</a></p></div>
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
      <form className="panel track-form" {...f.formProps}><Field label="Order number" name="number" placeholder="RJ261218-A1B2C3" error={f.errors.number} autoCapitalize="characters" /><Field label="Email used for the order" name="email" type="email" defaultValue={user?.email} autoComplete="email" error={f.errors.email} /><button className="btn" disabled={f.busy}>Find my order</button>{!Object.keys(f.errors).length && <Err>{f.message}</Err>}</form>
      {order && <div className="stack" style={{ paddingTop: "2.5rem" }} role="status"><h2 className="h2" style={{ margin: 0 }}>Order <span className="ono">{order.number}</span></h2>{order.expectedBy && !["delivered", "cancelled", "returned"].includes(order.status) && <p>Expected by {day(order.expectedBy, false)}</p>}<Tracker order={order} /><ul className="mini">{order.items.map((i) => <li key={i.name}><img src={i.image} alt="" /><span>{i.name}</span><span>Quantity {i.qty}</span></li>)}</ul></div>}
    </Doc>
  );
}

const Policy = ({ slug, id }: { slug: string; id?: string }) => { const p = policy(slug); return <Doc title={p.title} intro={p.intro}>{p.sections.map((x) => <Part key={(id ?? "") + x.h} x={x} />)}</Doc>; };
export const Privacy = () => <Policy slug="privacy" />;
export const Terms = () => <Policy slug="terms" />;
