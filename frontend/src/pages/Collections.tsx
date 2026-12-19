import { Link } from "react-router-dom";
import { useSite } from "../lib/store";
import { Failed, Meta } from "../ui/kit";

export default function Collections() {
  const { data, error, refetch } = useSite();
  return (
    <div className="wrap">
      <Meta title="Collections" description="Six Rajani Jewels collections, from the cat's-eye signature to heirlooms for celebration." />
      <header className="page-head"><h1>The collections</h1></header>
      {error ? <Failed error={error} retry={() => void refetch()} /> : (
        <div className="colls">
          {(data?.collections ?? []).map((c) => (
            <Link key={c.slug} to={`/collections/${c.slug}`} className="coll"><span className="coll-img"><img src={c.image} alt="" loading="lazy" /></span><h2>{c.name}</h2><p>{c.description}</p></Link>
          ))}
        </div>
      )}
    </div>
  );
}
