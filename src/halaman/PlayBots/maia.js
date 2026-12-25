import { RATING_MAKS } from "../../modul/maia/index.js";

export const MAIA_BOT_ID = "maia";
// The native board reserves "maia" for "Maia 3"; Play Bots keeps its own name and rating.
export const MAIA_BOARD_ENGINE_ID = "maia-play-bots";
export const MAIA_ELO_AWAL = 250;
export const MAIA_ELO_STEP = 150;
// 2600 is the model cap, but 2500 is the last value aligned to the requested 150-point step.
export const MAIA_ELO_MAKS = MAIA_ELO_AWAL + Math.floor((RATING_MAKS - MAIA_ELO_AWAL) / MAIA_ELO_STEP) * MAIA_ELO_STEP;
export const MAIA_ELO_VALUES = Object.freeze(Array.from({ length: (MAIA_ELO_MAKS - MAIA_ELO_AWAL) / MAIA_ELO_STEP + 1 }, (_, index) => MAIA_ELO_AWAL + index * MAIA_ELO_STEP));
// Six visible marks; the slider itself still exposes all sixteen Elo steps.
export const MAIA_ELO_TANDA = Object.freeze([0, 3, 5, 8, 11, 15].map((index) => MAIA_ELO_VALUES[index]));

export function normalisasiEloMaia(value) {
  const angka = Number(value);
  if (!Number.isFinite(angka)) return MAIA_ELO_AWAL;
  return MAIA_ELO_VALUES.reduce((terdekat, elo) => Math.abs(elo - angka) < Math.abs(terdekat - angka) ? elo : terdekat, MAIA_ELO_AWAL);
}

export function botMaia(elo = MAIA_ELO_AWAL) {
  return {
    id: MAIA_BOT_ID, name: "Maia", elo: normalisasiEloMaia(elo), group: "engine", hue: 160, style: "friendly",
    bio: { es: "Un motor de estilo humano. Elige su Elo para ajustar la dificultad.", en: "A human-like chess engine. Choose its Elo to set the difficulty." },
  };
}

export const idMesinPapan = (bot) => bot.id === MAIA_BOT_ID ? MAIA_BOARD_ENGINE_ID : bot.id;
