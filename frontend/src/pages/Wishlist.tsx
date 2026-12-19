import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, type Card } from "../lib/api";
import { useStore } from "../lib/store";
import { CardSkeletons, Empty, Failed, Meta, ProductCard } from "../ui/kit";

export default function Wishlist() {
  const { wished, user } = useStore();
  const { data, error, refetch } = useQuery({ queryKey: ["wish-cards", wished], queryFn: () => api<{ items: Card[] }>("/wishlist/cards", { body: { ids: wished } }), enabled: wished.length > 0, placeholderData: keepPreviousData });
  const items = wished.flatMap((id) => data?.items.find((p) => p.id === id) ?? []);
  return (
    <div className="wrap page-end">
      <Meta title="Wishlist" noindex />
      <header className="page-head"><h1>Your wishlist</h1>{!user && wished.length > 0 && <p className="muted"><Link className="link" to="/login">Sign in</Link> to keep these on every device.</p>}</header>
      {!wished.length ? <Empty title="Nothing saved yet" text="Tap the heart on any piece and it will be kept here for you." to="/shop" cta="Browse jewellery" />
        : error ? <Failed error={error} retry={() => void refetch()} />
        : <div className="grid-products">{data ? items.map((p) => <ProductCard key={p.id} p={p} />) : <CardSkeletons n={wished.length} />}</div>}
    </div>
  );
}
