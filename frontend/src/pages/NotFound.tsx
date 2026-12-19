import { useRouteError } from "react-router-dom";
import { Empty, Meta } from "../ui/kit";
import { Crest } from "../ui/Logo";

export function NotFound() {
  return <div className="wrap"><Meta title="Page not found" noindex /><Empty as="h1" title="This page has slipped away" text="The link may be old, or the piece may have found its owner." to="/shop" cta="Browse all jewellery" /></div>;
}
export function Crash() {
  const e = useRouteError();
  console.error(e);
  return <div className="empty" role="alert" style={{ minHeight: "100vh", alignContent: "center" }}><Crest /><h2>Something went wrong</h2><p>Reload the page to carry on. Your bag is safe.</p><button type="button" className="btn" onClick={() => location.reload()}>Reload</button></div>;
}
