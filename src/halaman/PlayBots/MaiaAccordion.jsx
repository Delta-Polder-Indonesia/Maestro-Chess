import { useId, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { MAIA_ELO_VALUES, botMaia, normalisasiEloMaia } from "./maia.js";

// Keep six Engine-like marks without changing Maia's 16 Elo steps.
const TANDA = Object.freeze([0, 3, 5, 8, 11, 15].map((index) => MAIA_ELO_VALUES[index]));
const posisi = (value) => MAIA_ELO_VALUES.indexOf(value) / (MAIA_ELO_VALUES.length - 1) * 100;

export default function MaiaAccordion({ selected, elo, onSelect }) {
  const { t } = useTranslation();
  const id = useId();
  const section = useRef(null);
  const [open, setOpen] = useState(selected);
  const rating = normalisasiEloMaia(elo);
  const index = MAIA_ELO_VALUES.indexOf(rating);
  const bot = botMaia(rating);

  useLayoutEffect(() => {
    if (!open) return;
    const element = section.current, list = element?.closest(".setup-list");
    if (!element || !list || !list.clientHeight) return;
    const bounds = list.getBoundingClientRect(), item = element.getBoundingClientRect();
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [open]);

  function toggle() {
    if (!selected) { onSelect(bot); setOpen(true); }
    else setOpen((value) => !value);
  }

  return <section ref={section} className={`play-bots__maia${open ? " is-open" : ""}`} data-uji="play-bots-maia" data-selected={selected}>
    <button type="button" className="play-bots__maia-trigger" aria-label="Maia" aria-expanded={open} aria-controls={`${id}-content`} onClick={toggle}>
      <span className="play-bots__maia-left">
        <span className="play-bots__maia-chip" aria-hidden="true" data-uji="play-bots-maia-level">{index + 1}</span>
        <span className="play-bots__maia-name">{bot.name}</span>
      </span>
      <span className="play-bots__maia-count">1 bot</span>
    </button>
    <div id={`${id}-content`} className="play-bots__maia-content" hidden={!open}>
      <div className="play-bots__maia-heading">
        <label htmlFor={`${id}-elo`}>Elo</label>
        <output htmlFor={`${id}-elo`} data-uji="play-bots-maia-value">{rating}</output>
      </div>
      <div className="play-bots__maia-scale">
        <div className="play-bots__maia-slider">
          <div className="play-bots__maia-ticks" aria-hidden="true">
            {TANDA.map((value) => <span key={value} style={{ "--maia-tick": `${posisi(value)}%` }} />)}
          </div>
          <input id={`${id}-elo`} type="range" min={0} max={MAIA_ELO_VALUES.length - 1} step={1} value={index} aria-label={t("play.maiaElo")} aria-valuetext={`${rating} Elo`} data-elo={rating} data-uji="play-bots-maia-elo" onChange={(event) => onSelect(botMaia(MAIA_ELO_VALUES[Number(event.currentTarget.value)]))} />
        </div>
        <div className="play-bots__maia-labels" aria-hidden="true">
          {TANDA.map((value, markIndex) => <span key={value} data-edge={markIndex === 0 ? "start" : markIndex === TANDA.length - 1 ? "end" : undefined} style={{ "--maia-tick": `${posisi(value)}%` }}>{value}</span>)}
        </div>
      </div>
    </div>
  </section>;
}
