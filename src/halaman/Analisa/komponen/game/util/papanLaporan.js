import { maxSisiPapan, minSisiPapan } from "../../../konstanta.js";

/** Ukuran Report dibulatkan ke kelipatan delapan agar tiap petak sama besar. */
export function roundBoardSize(ukuran) {
  return Math.max(0, Math.min(maxSisiPapan, Math.round(ukuran / 8) * 8));
}

/** Geometri papan dan baris pemain yang dipakai Report dan Main Catur. */
export function hitungUkuranPapan({ lebar, tinggi, componentHeight = tinggi, statusBarHeight = 0, sejajar = false, navDiAtas = false }) {
  const gap = sejajar ? 10 : 6;
  const evalWidth = 36;
  const menuWidth = 480;
  const boardMenuWidth = 17;
  const gapWidth = 8;
  const paddingWidth = 16;

  if (navDiAtas) {
    const padding = 8;
    const gameButtonsHeight = 40;
    const boardHeight = tinggi - (padding + evalWidth + gapWidth + statusBarHeight + gapWidth + gapWidth + statusBarHeight + gap + gameButtonsHeight + gap + boardMenuWidth + padding);
    const size = roundBoardSize(Math.min(lebar - padding * 2, Math.max(minSisiPapan, boardHeight)));
    return { boardSize: size, gameHeight: size, gap };
  }

  if (!sejajar) {
    const padding = 8;
    const evalLebar = 28;
    const gameButtonsHeight = 69;
    const boardHeight = tinggi - (statusBarHeight * 2 + gap * 3 + padding * 2 + gameButtonsHeight);
    const maxWidth = lebar - (padding + evalLebar + gap + gapWidth + boardMenuWidth + padding);
    const size = roundBoardSize(Math.min(maxWidth, Math.max(minSisiPapan, boardHeight)));
    return { boardSize: size, gameHeight: size + statusBarHeight * 2 + gap * 2, gap };
  }

  const boardHeight = Math.min(tinggi, componentHeight) - (statusBarHeight * 2 + gap * 2);
  const maxWidth = lebar - (paddingWidth + evalWidth + gap + gapWidth + boardMenuWidth + gapWidth + menuWidth + paddingWidth);
  const size = roundBoardSize(Math.min(maxWidth, Math.max(minSisiPapan, boardHeight)));
  return { boardSize: size, gameHeight: size + statusBarHeight * 2 + gap * 2, gap };
}

/** Jam Report; Main mempertahankan persepuluh detik saat waktu kritis. */
export function formatTime(seconds, t = () => "", { tenths = false } = {}) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds))) return "--:--";
  const raw = Math.max(0, Number(seconds));
  const persepuluh = Math.floor(raw * 10 + 1e-7);
  const sec = tenths ? Math.floor(persepuluh / 10) : Math.max(0, Math.round(raw));
  const toTwoDigits = (num) => String(num).padStart(2, "0");
  const totalMinutes = Math.floor(sec / 60);
  const restSeconds = sec % 60;

  if (totalMinutes >= 60) {
    const hours = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return t("analisa.waktu.hari", { n: days });
    }
    return `${hours}:${toTwoDigits(mins)}:${toTwoDigits(restSeconds)}`;
  }

  const utama = `${toTwoDigits(totalMinutes)}:${toTwoDigits(restSeconds)}`;
  return tenths ? `${utama}.${persepuluh % 10}` : utama;
}
