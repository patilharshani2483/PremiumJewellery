import { useState } from "react";
import { Link } from "react-router-dom";
import { BRAND } from "../config";
import { askForFilm } from "../lib/enquire";
import { Icon, Meta, Modal } from "../ui/kit";
import { Lines, Rise } from "../ui/reveal";
import { Turning } from "../ui/Turning";

const FILMS = Array.from({ length: 24 }, (_, i) => String(i + 1).padStart(2, "0"));
/** Films that show a piece from the catalogue */
const PIECE: Record<string, string> = { "01": "bracelet-29988", "09": "bracelet-29979" };

/** Every film of the house. A light silent copy plays while it is on screen; the original opens with a tap. */
export default function Gallery() {
  const [at, setAt] = useState<string | null>(null);
  return (
    <>
      <Meta title="Gallery" description="Rajani Jewels designs in motion: rings, earrings, necklaces and bangles filmed as they turn." image="/films/video-21.webp" />
      <header className="wrap page-head"><Lines as="h1" now lines={[<>Designs in <em className="gold">motion</em></>]} /><p className="lead">Jewellery is a reflection of your style, emotions and memories. See our designs in motion.</p></header>
      <div className="wrap page-end">
        <ul className="films">
          {FILMS.map((id, i) => (
            <li key={id}><Rise delay={(i % 4) * 0.05}>
              <button type="button" onClick={() => setAt(id)} aria-label={`Open film ${i + 1}`}>
                <img src={`/films/video-${id}.webp`} alt="" loading="lazy" decoding="async" /><Turning src={`/films/video-${id}-s.mp4`} play={!at} /><span aria-hidden><Icon name="play" /></span>
              </button>
            </Rise></li>
          ))}
        </ul>
        <p className="films-more"><a className="btn line" href={BRAND.film} target="_blank" rel="noreferrer">Watch on YouTube</a></p>
      </div>
      <Modal open={Boolean(at)} onClose={() => setAt(null)} label="Film" width="44rem">
        {at && <div className="film-big"><video src={`/films/video-${at}.mp4`} poster={`/films/video-${at}.webp`} controls autoPlay loop playsInline />
          <div className="row">{PIECE[at] && <Link className="btn slim" to={`/product/${PIECE[at]}`}>See this piece</Link>}<a className="btn line slim" href={askForFilm(at, "piece")} target="_blank" rel="noreferrer">Ask about this piece</a></div></div>}
      </Modal>
    </>
  );
}
