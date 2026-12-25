import { useId, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BotAvatar } from "../../components/chess/BotAvatar.tsx";
import { MAIA_ELO_AWAL, MAIA_ELO_MAKS, MAIA_ELO_VALUES, MAIA_ELO_TANDA, botMaia, normalisasiEloMaia } from "./maia.js";

export default function MaiaAccordion({ selected, elo, onSelect }) {
  const { t } = useTranslation();
  const id = useId();
  const section = useRef(null);
  const [open, setOpen] = useState(selected);
  const rating = normalisasiEloMaia(elo);
  const index = MAIA_ELO_VALUES.indexOf(rating);
  const progress = (rating - MAIA_ELO_AWAL) / (MAIA_ELO_MAKS - MAIA_ELO_AWAL) * 100;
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

  return <section ref={section} className="play-bots__maia" data-uji="play-bots-maia" data-selected={selected}>
    <button type="button" className="play-bots__maia-trigger" aria-label="Maia" aria-expanded={open} aria-controls={`${id}-content`} onClick={toggle}>
      <BotAvatar bot={bot} size={32} className="play-bots__maia-avatar" />
      <span className="play-bots__maia-name">{bot.name}</span>
      <span className="play-bots__maia-count">1 bot</span>
    </button>
    <div id={`${id}-content`} className="play-bots__maia-content" hidden={!open}>
      <div className="play-bots__maia-heading">
        <label htmlFor={`${id}-elo`}>Elo</label>
        <output htmlFor={`${id}-elo`} data-uji="play-bots-maia-value">{rating}</output>
      </div>
      <div className="play-bots__maia-scale" style={{ "--maia-progress": `${progress}%` }}>
        <div className="play-bots__maia-slider">
          <div className="play-bots__maia-track" aria-hidden="true">
            <span className="play-bots__maia-track-base" />
            <span className="play-bots__maia-track-fill" />
            {MAIA_ELO_TANDA.map((value) => <span key={value} className="play-bots__maia-tick" data-edge={value === MAIA_ELO_AWAL ? "start" : value === MAIA_ELO_MAKS ? "end" : undefined} style={{ "--maia-tick": `${(value - MAIA_ELO_AWAL) / (MAIA_ELO_MAKS - MAIA_ELO_AWAL) * 100}%` }} />)}
          </div>
          <input id={`${id}-elo`} type="range" min={0} max={MAIA_ELO_VALUES.length - 1} step={1} value={index} aria-label={t("play.maiaElo")} aria-valuetext={`${rating} Elo`} data-uji="play-bots-maia-elo" onChange={(event) => onSelect(botMaia(MAIA_ELO_VALUES[Number(event.currentTarget.value)]))} />
        </div>
        <div className="play-bots__maia-labels" aria-hidden="true">
          {MAIA_ELO_TANDA.map((value) => <span key={value} data-edge={value === MAIA_ELO_AWAL ? "start" : value === MAIA_ELO_MAKS ? "end" : undefined} style={{ "--maia-tick": `${(value - MAIA_ELO_AWAL) / (MAIA_ELO_MAKS - MAIA_ELO_AWAL) * 100}%` }}>{value}</span>)}
        </div>
      </div>
    </div>
  </section>;
}
