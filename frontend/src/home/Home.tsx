import { useEffect, type ReactNode } from "react";
import { Meta } from "../ui/kit";
import "../styles/home.css";
import { Budget, Campaign, Gallery, Instagram, Letter, Occasion, Story, Voices, Why } from "./lower";
import { ScrollTrigger } from "./parts";
import { Arrivals, Atelier, Best, Categories, Collections, Hero, Showcase } from "./top";

export default function Home() {
  // Products, reviews and pictures change the page height as they arrive. Re-measure each time, or reveals further down would fire late and leave gaps.
  useEffect(() => {
    let t = 0, h = document.body.scrollHeight;
    const ro = new ResizeObserver(() => {
      if (document.body.scrollHeight === h) return;
      h = document.body.scrollHeight;
      clearTimeout(t);
      t = window.setTimeout(() => ScrollTrigger.refresh(), 180);
    });
    ro.observe(document.body);
    return () => { clearTimeout(t); ro.disconnect(); };
  }, []);
  const parts: ReactNode[] = [<Hero />, <Categories />, <Arrivals />, <Atelier />, <Best />, <Collections />, <Campaign />, <Occasion />, <Showcase />, <Budget />, <Story />, <Why />, <Voices />, <Gallery />, <Instagram />, <Letter />];
  return (
    <>
      <Meta title="Rajani Jewels | Fine jewellery, designed around light" description="Rings, earrings, necklaces, pendants, bracelets and bangles in gold, silver, diamonds and pearls. Turn every piece in 3D before you choose it." image="/og.jpg" />
      {parts.map((p, i) => <div key={i} className="part">{p}</div>)}
    </>
  );
}
