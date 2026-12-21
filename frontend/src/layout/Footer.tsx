import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { BRAND } from "../config";
import { api } from "../lib/api";
import { chat } from "../lib/enquire";
import { useSite } from "../lib/store";
import { Err, Icon, useForm } from "../ui/kit";
import { Lines } from "../ui/reveal";
import { FootPiece } from "../home/Party";
import "../styles/footer.css";

function Newsletter() {
  const [ok, setOk] = useState("");
  const f = useForm((d) => api<{ message: string }>("/newsletter", { body: { email: d.email, source: "footer" } }), (r, form) => { setOk(r.message); form.reset(); });
  return (
    <form className="news-form" {...f.formProps}>
      <div className="news-row">
        <input type="email" name="email" placeholder="Your email address" aria-label="Email address" autoComplete="email" required />
        <button className="btn" disabled={f.busy}>{f.busy ? "Sending" : "Subscribe"}</button>
      </div>
      <Err>{f.message}</Err>
      {ok && <p role="status" className="ok">{ok}</p>}
    </form>
  );
}

const PAY: [string, ReactNode][] = [
  ["UPI", <text key="t" x="24" y="20" textAnchor="middle" fontSize="13" fontWeight="600" fontStyle="italic" fill="currentColor">UPI</text>],
  ["Visa", <text key="t" x="24" y="20.500" textAnchor="middle" fontSize="13.500" fontWeight="700" fontStyle="italic" fill="currentColor">VISA</text>],
  ["Mastercard", <g key="t" fill="none" stroke="currentColor" strokeWidth="1.400"><circle cx="20" cy="15.500" r="7" /><circle cx="28" cy="15.500" r="7" /></g>],
  ["RuPay", <text key="t" x="24" y="20" textAnchor="middle" fontSize="11.500" fontWeight="600" fill="currentColor">RuPay</text>],
  ["Net banking", <path key="t" d="M14 13h20L24 8ZM16 15v6M21.300 15v6M26.600 15v6M32 15v6M14 23h20" fill="none" stroke="currentColor" strokeWidth="1.400" strokeLinejoin="round" />],
  ["Cash on delivery", <g key="t" fill="none" stroke="currentColor" strokeWidth="1.400"><rect x="12" y="9" width="24" height="13" /><circle cx="24" cy="15.500" r="3.200" /></g>],
];

const SOCIAL: Record<string, ReactNode> = {
  Instagram: <><rect x="4" y="4" width="16" height="16" rx="4.500" /><circle cx="12" cy="12" r="3.700" /><path d="M16.600 7.400h.01" strokeWidth="2.200" /></>,
  Facebook: <path d="M14.500 20.500v-7h2.800l.5-3.200h-3.300V8.400c0-1.200.5-1.900 1.900-1.900h1.500V3.700c-.7-.1-1.500-.2-2.300-.2-2.600 0-4.200 1.500-4.200 4.300v2.500H8.500v3.200h2.900v7" />,
  YouTube: <><rect x="3" y="6" width="18" height="12.500" rx="3.500" /><path d="M10.300 9.600v5.200l4.500-2.600Z" /></>,
};

const COLUMNS: [string, [string, string][]][] = [
  ["Rajani Jewels", [["Our story", "/about"], ["Collections", "/collections"], ["Designs in motion", "/gallery"], ["New arrivals", "/shop/new-arrivals"], ["Custom design", "/contact?subject=Custom%20design"]]],
  ["Customer care", [["Contact us", "/contact"], ["Track an order", "/track"], ["Size guide", "/help#sizes"], ["Jewellery care", "/help#care"], ["Questions", "/help#questions"]]],
  ["Policies", [["Shipping", "/help#delivery"], ["Refunds and returns", "/help#returns"], ["Privacy", "/privacy"], ["Terms", "/terms"]]],
];

export function Footer() {
  const { data } = useSite();
  return (
    <footer className="footer">
      <div className="footer-line" />
      <div className="wrap footer-top">
        <div className="foot-brand">
          <FootPiece />
          <Link to="/" className="foot-name gold" aria-label="Rajani Jewels home">Rajani Jewels</Link>
          <p>{BRAND.tagline}</p>
        </div>
        <div className="footer-letter">
          <Lines lines={["Ten per cent off", <>your <em className="gold">first piece</em></>]} />
          <p>Leave your email and use WELCOME10 at checkout. We write about twice a month, when there is something new to see.</p>
          <Newsletter />
        </div>
      </div>
      <div className="footer-line" />
      <div className="wrap footer-cols">
        {([["Shop", [...(data?.categories ?? []).map((c) => [c.name, `/shop/${c.slug}`]), ["Party wear", "/collections/party-wear"]] as [string, string][]], ...COLUMNS] as typeof COLUMNS).map(([title, links]) => (
          <nav key={title} className="foot-col" aria-label={title}><h3>{title}</h3><ul>{links.map(([l, to]) => <li key={l}><Link to={to}>{l}</Link></li>)}</ul></nav>
        ))}
        <address className="foot-contact">
          <h3>Contact</h3>
          {BRAND.phone && <a href={`tel:${BRAND.phone.replace(/\s/g, "")}`}>{BRAND.phone}</a>}
          {BRAND.email && <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>}
          <a href={chat()} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
          {BRAND.hours && <p>{BRAND.hours}</p>}
          <a className="foot-address" href={BRAND.map} target="_blank" rel="noreferrer">{BRAND.address}</a>
          <ul className="social">{Object.entries(BRAND.social).map(([n, href]) => <li key={n}><a href={href} target="_blank" rel="noreferrer" aria-label={`Rajani Jewels on ${n}`}><svg viewBox="0 0 24 24" aria-hidden>{SOCIAL[n]}</svg></a></li>)}</ul>
        </address>
      </div>
      <div className="footer-line" />
      <div className="wrap footer-end">
        <p>© {new Date().getFullYear()} {BRAND.legalName}</p>
        <div className="footer-pay">
          <p><Icon name="lock" />Secure checkout</p>
          <ul className="pay" aria-label="Payment methods">{PAY.map(([n, art]) => <li key={n}><svg viewBox="0 0 48 31" role="img" aria-label={n}><rect x=".5" y=".5" width="47" height="30" rx="3" fill="none" stroke="currentColor" opacity=".45" />{art}</svg></li>)}</ul>
        </div>
      </div>
    </footer>
  );
}
