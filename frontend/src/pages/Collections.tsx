import { useSite } from "../lib/store";
import { Decks } from "../ui/Decks";
import { Failed, Meta } from "../ui/kit";
import { Lines } from "../ui/reveal";

const PARTY = { slug: "party-wear", name: "Party Wear", tagline: "Made to sparkle", description: "Made to sparkle: necklaces, sets, earrings, bangles and bracelets.", image: "/catalogue/30383-1.jpeg", tone: "" };

export default function Collections() {
  const { data, error, refetch } = useSite();
  return (
    <>
      <Meta title="Collections" description="Polki, diamond, gemstone and gold jewellery by Rajani Jewels, and party wear made to sparkle." />
      <header className="wrap page-head"><Lines as="h1" now lines={[<>The <em className="gold">collections</em></>]} /></header>
      {error ? <div className="wrap"><Failed error={error} retry={() => void refetch()} /></div> : <Decks shown={data ? [...data.collections, PARTY] : []} />}
    </>
  );
}
