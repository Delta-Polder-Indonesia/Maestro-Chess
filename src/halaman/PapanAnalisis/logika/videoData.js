/**
 * Data murni untuk ekspor video Papan Analisis.
 *
 * Modul ini sengaja tidak memakai ConfigContext, DOM, atau engine. Owner papan
 * menyerahkan snapshot aktif; ekspor kemudian bekerja pada salinan data tersebut
 * sehingga navigasi dan hasil engine yang datang belakangan tidak mengubah video.
 */
import { Chess } from "chess.js";

/** Bentuk UCI yang sama dengan konvensi evaluasi aplikasi, tanpa coupling modul. */
function normalisasiEvalVideo(nilai) {
  if (!Array.isArray(nilai)) return null;
  const [jenis, mentah] = nilai;
  if (jenis !== "cp" && jenis !== "mate") return null;
  if (mentah === undefined || mentah === null || mentah === "") return null;
  const angka = Number(mentah);
  return Number.isFinite(angka) ? [jenis, String(Math.trunc(angka))] : null;
}

export const RESOLUSI_VIDEO = Object.freeze(["720x720", "1080x1080", "720x1280", "1280x720"]);
export const FPS_VIDEO = Object.freeze([24, 30, 60]);
export const KECEPATAN_VIDEO = Object.freeze([0.75, 1, 1.5, 2]);
export const DURASI_LANGKAH_VIDEO = Object.freeze([0.7, 0.5, 0.3]);

export const OPSI_VIDEO_BAKU = Object.freeze({
  setBidak: "cburnett",
  temaPapan: 0,
  tema: "dark",
  hitamDiBawah: false,
  highlightLangkah: true,
  animasiBidak: true,
  evaluationBar: true,
  lencanaLangkah: true,
  saranPanah: true,
  panahBalasan: true,
  nama: true,
  avatar: true,
  gelar: true,
  bendera: true,
  bidakDimakan: true,
  audioLangkah: true,
  narration: false,
  musik: false,
  resolusi: "720x720",
  fps: 30,
  kecepatan: 1,
  durasiLangkah: 0.5,
});

const BOOLEAN_VIDEO = [
  "hitamDiBawah", "highlightLangkah", "animasiBidak", "evaluationBar",
  "lencanaLangkah", "saranPanah", "panahBalasan", "nama", "avatar", "gelar",
  "bendera", "bidakDimakan", "audioLangkah", "narration", "musik",
];

function booleanAtau(nilai, bawaan) {
  return typeof nilai === "boolean" ? nilai : bawaan;
}

function pilihanNilai(nilai, daftar, bawaan) {
  return daftar.includes(nilai) ? nilai : bawaan;
}

/** Validasi seluruh opsi agar state React dan pemanggil Node tidak dapat merusak renderer. */
export function normalisasiOpsiVideo(nilai = {}) {
  const masukan = nilai && typeof nilai === "object" ? nilai : {};
  const opsi = { ...OPSI_VIDEO_BAKU };
  for (const kunci of BOOLEAN_VIDEO) opsi[kunci] = booleanAtau(masukan[kunci], opsi[kunci]);
  opsi.setBidak = typeof masukan.setBidak === "string" && masukan.setBidak ? masukan.setBidak : opsi.setBidak;
  opsi.temaPapan = Number.isInteger(masukan.temaPapan) && masukan.temaPapan >= 0 ? masukan.temaPapan : opsi.temaPapan;
  opsi.tema = pilihanNilai(masukan.tema, ["auto", "light", "dark"], opsi.tema);
  opsi.resolusi = pilihanNilai(masukan.resolusi, RESOLUSI_VIDEO, opsi.resolusi);
  opsi.fps = pilihanNilai(Number(masukan.fps), FPS_VIDEO, opsi.fps);
  opsi.kecepatan = pilihanNilai(Number(masukan.kecepatan), KECEPATAN_VIDEO, opsi.kecepatan);
  opsi.durasiLangkah = pilihanNilai(Number(masukan.durasiLangkah), DURASI_LANGKAH_VIDEO, opsi.durasiLangkah);
  // Rentang sengaja dipertahankan di sini supaya pemanggil dapat meneruskan
  // hasil normalisasi langsung ke pembuat linimasa.
  if (masukan.mulai !== undefined) opsi.mulai = masukan.mulai;
  if (masukan.akhir !== undefined) opsi.akhir = masukan.akhir;
  return opsi;
}

export function parseResolusiVideo(resolusi = OPSI_VIDEO_BAKU.resolusi) {
  const kunci = pilihanNilai(String(resolusi).toLowerCase(), RESOLUSI_VIDEO, OPSI_VIDEO_BAKU.resolusi);
  const [lebar, tinggi] = kunci.split("x").map(Number);
  return { kunci, lebar, tinggi };
}

/** Rentang memakai indeks riwayat (ply): 0 adalah posisi awal, 1 langkah pertama. */
export function normalisasiRentangVideo(mulai, akhir, jumlahLangkah = 0) {
  const maksimum = Math.max(0, Math.trunc(Number(jumlahLangkah)) || 0);
  const batas = (nilai, fallback) => {
    const angka = Math.trunc(Number(nilai));
    return Number.isFinite(angka) ? Math.max(0, Math.min(maksimum, angka)) : fallback;
  };
  let awal = batas(mulai, maksimum > 0 ? 1 : 0);
  let akhirAngka = batas(akhir, maksimum);
  if (awal > akhirAngka) [awal, akhirAngka] = [akhirAngka, awal];
  return { mulai: awal, akhir: akhirAngka, maksimum };
}

export function petaBidakVideo(fen) {
  const peta = {};
  const baris = String(fen ?? "").split(" ")[0]?.split("/") ?? [];
  if (baris.length !== 8) return peta;
  const berkas = "abcdefgh";
  baris.forEach((teks, barisIndex) => {
    let kolom = 0;
    for (const karakter of teks) {
      if (/^[1-8]$/.test(karakter)) {
        kolom += Number(karakter);
      } else if (/^[KQRBNPkqrbnp]$/.test(karakter) && kolom < 8) {
        peta[berkas[kolom] + (8 - barisIndex)] = karakter;
        kolom += 1;
      } else {
        kolom += 1;
      }
    }
  });
  return peta;
}

export function petakKeKotakVideo(petak, orientasi = "w") {
  const berkas = "abcdefgh".indexOf(String(petak ?? "")[0]);
  const peringkat = Number(String(petak ?? "")[1]);
  if (berkas < 0 || !Number.isInteger(peringkat) || peringkat < 1 || peringkat > 8) return null;
  return {
    kolom: orientasi === "b" ? 7 - berkas : berkas,
    baris: orientasi === "b" ? peringkat - 1 : 8 - peringkat,
  };
}

function giliranDariFen(fen) {
  return String(fen ?? "").split(" ")[1] === "b" ? "b" : "w";
}

function angkaAtauNull(nilai) {
  if (nilai === null || nilai === undefined || nilai === "") return null;
  const angka = Number(nilai);
  return Number.isFinite(angka) ? angka : null;
}

/**
 * Normalisasi evaluasi ke perspektif Putih. `grafikLive`/`deret` sudah memakai
 * cp Putih; info engine mentah harus dibalik saat Hitam bergilir.
 */
export function evaluasiVideo(info, fen = "", { sudutPutih = false } = {}) {
  if (!info || info.adaBatas) return null;
  // `susunGrafik` menyimpan mate sebagai cp ±CP_CEILING dan evalTeks (# atau
  // ±M<n>), bukan field mate. evalTeks grafik sudah berperspektif Putih.
  if (typeof info === "object" && typeof info.evalTeks === "string") {
    const teksGrafik = info.evalTeks.trim();
    const terminal = teksGrafik === "#";
    const mateGrafik = teksGrafik.match(/^([+-])M(\d+)$/i);
    if (terminal || mateGrafik) {
      const giliranGrafik = giliranDariFen(fen);
      const cpGrafik = Number(info.cp);
      const matePutih = terminal
        ? (Number.isFinite(cpGrafik) && cpGrafik !== 0 ? Math.sign(cpGrafik) : giliranGrafik === "w" ? -1 : 1)
        : (mateGrafik[1] === "-" ? -1 : 1) * Number(mateGrafik[2]);
      return {
        jenis: "mate", nilai: String(matePutih), cpPutih: null, matePutih, terminal,
        teks: terminal ? (matePutih > 0 ? "1-0" : "0-1") : `${matePutih > 0 ? "" : "-"}M${Math.abs(matePutih)}`,
      };
    }
  }
  let mentah = null;
  if (Array.isArray(info)) mentah = normalisasiEvalVideo(info);
  else if (Array.isArray(info.advantage)) mentah = normalisasiEvalVideo(info.advantage);
  else if (Array.isArray(info.evaluasi)) mentah = normalisasiEvalVideo(info.evaluasi);
  else if (info.cp !== undefined || info.mate !== undefined) {
    mentah = normalisasiEvalVideo([info.mate !== null && info.mate !== undefined && info.mate !== "" ? "mate" : "cp", info.mate !== null && info.mate !== undefined && info.mate !== "" ? info.mate : info.cp]);
  }
  if (!mentah && sudutPutih && (angkaAtauNull(info.cp) !== null || angkaAtauNull(info.mate) !== null)) {
    const cp = angkaAtauNull(info.cp);
    const mate = angkaAtauNull(info.mate);
    if (mate !== null) mentah = ["mate", String(mate)];
    else if (cp !== null) mentah = ["cp", String(cp)];
  }
  if (!mentah) return null;
  const [jenis, mentahNilai] = mentah;
  const nilai = Number(mentahNilai);
  if (!Number.isFinite(nilai)) return null;
  const giliran = giliranDariFen(fen);
  const tanda = !sudutPutih && giliran === "b" ? -1 : 1;
  if (jenis === "cp") {
    const cpPutih = Math.trunc(nilai * tanda);
    return { jenis, nilai: String(cpPutih), cpPutih, matePutih: null, terminal: false, teks: `${cpPutih > 0 ? "+" : ""}${(cpPutih / 100).toFixed(2)}` };
  }
  // Mate 0 berarti pihak yang bergilir sudah terskakmat, bukan skor netral.
  const terminal = nilai === 0;
  const matePutih = terminal ? (giliran === "w" && !sudutPutih ? -1 : 1) : Math.trunc(nilai * tanda);
  return { jenis, nilai: String(matePutih), cpPutih: null, matePutih, terminal, teks: terminal ? (matePutih > 0 ? "1-0" : "0-1") : `${matePutih > 0 ? "" : "-"}M${Math.abs(matePutih)}` };
}

function deretReport(laporan) {
  return laporan?.keadaan?.data ?? laporan?.data ?? null;
}

/**
 * Report ekspor harus cocok dengan jalur yang sedang divisualkan. Report
 * parsial tanpa identitas tetap diterima untuk kompatibilitas pemanggil lama;
 * report yang membawa kunci atau FEN wajib lolos validasi menyeluruh.
 */
function reportVideoCocok(riwayat, dataReport, kunciPengaturan) {
  if (!dataReport || typeof dataReport !== "object") return null;
  const daftar = Array.isArray(riwayat) ? riwayat : [];
  const evaluasi = Array.isArray(dataReport.evaluasi) ? dataReport.evaluasi : [];
  const langkah = Array.isArray(dataReport.langkah) ? dataReport.langkah : [];
  const kunciJalur = daftar.map((entri) => `${entri?.fen ?? ""}:${Boolean(entri?.klaimDraw)}`).join("|");
  if (dataReport.kunciJalur !== undefined && dataReport.kunciJalur !== kunciJalur) return null;
  if (kunciPengaturan !== undefined || dataReport.kunciPengaturan !== undefined) {
    if (dataReport.kunciPengaturan !== kunciPengaturan) return null;
  }
  const punyaFen = evaluasi.some((entri) => entri?.fen !== undefined)
    || langkah.some((entri) => entri?.fen !== undefined);
  if (punyaFen) {
    const cocok = evaluasi.length === daftar.length
      && daftar.every((entri, i) => evaluasi[i]?.fen === entri?.fen);
    if (!cocok) return null;
  }
  return dataReport;
}

function panahDariUci(uci) {
  const teks = String(uci ?? "");
  if (teks.length < 4 || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(teks)) return null;
  return { from: teks.slice(0, 2), to: teks.slice(2, 4) };
}

function panahDariBaris(baris) {
  if (!baris) return null;
  if (Array.isArray(baris.bestMove)) return panahDariUci(baris.bestMove.join(""));
  if (typeof baris.bestMove === "string") return panahDariUci(baris.bestMove);
  const pv = baris.pv ?? baris.kandidat?.[0]?.pv;
  return panahDariUci(Array.isArray(pv) ? pv[0] : pv);
}

function panahBalasanDariBaris(baris) {
  const pv = baris?.pv ?? baris?.kandidat?.[0]?.pv;
  return panahDariUci(Array.isArray(pv) ? pv[1] : null);
}

/**
 * Rekonstruksi bidak tertangkap dari jalur legal. Kunci `putih`/`hitam` adalah
 * warna bidak yang hilang, bukan warna pemain yang melakukan capture.
 */
export function bidakDimakanVideo(riwayat, indeks) {
  const hasil = { putih: [], hitam: [] };
  if (!Array.isArray(riwayat) || !riwayat[0]?.fen) return hasil;
  try {
    const game = new Chess(riwayat[0].fen);
    const batas = Math.max(0, Math.min(indeks, riwayat.length - 1));
    for (let i = 1; i <= batas; i += 1) {
      const entri = riwayat[i];
      const gerak = game.move({ from: entri.from, to: entri.to, promotion: entri.promotion });
      if (!gerak) break;
      if (gerak.captured) hasil[gerak.color === "w" ? "hitam" : "putih"].push(gerak.captured);
    }
  } catch {
    // Snapshot tetap dapat merender papan bila jalur lama tidak konsisten.
  }
  return hasil;
}

const NILAI_BIDAK = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function materialVideo(fen) {
  const peta = petaBidakVideo(fen);
  let putih = 0;
  let hitam = 0;
  for (const bidak of Object.values(peta)) {
    if (bidak === bidak.toUpperCase()) putih += NILAI_BIDAK[bidak.toLowerCase()] ?? 0;
    else hitam += NILAI_BIDAK[bidak.toLowerCase()] ?? 0;
  }
  return { putih, hitam, selisih: putih - hitam };
}

function pemainDariHeaders(headers = {}, profil = {}) {
  const meta = headers && typeof headers === "object" ? headers : {};
  const kartuProfil = profil && typeof profil === "object" ? profil : {};
  const buat = (sisi, fallback) => {
    const atas = sisi === "putih" ? "White" : "Black";
    const kartu = kartuProfil[sisi] ?? {};
    return {
      nama: String(kartu.nama ?? kartu.name ?? meta[atas] ?? fallback),
      gelar: kartu.gelar ?? kartu.title ?? meta[`${atas}Title`] ?? null,
      avatar: kartu.avatar ?? null,
      bendera: kartu.bendera ?? kartu.flag ?? meta[`${atas}Country`] ?? null,
      elo: meta[`${atas}Elo`] ?? null,
    };
  };
  return { putih: buat("putih", "Putih"), hitam: buat("hitam", "Hitam") };
}

/**
 * Buat snapshot yang immutable secara logika untuk satu ekspor. Panah live hanya
 * diambil dari posisi aktif; untuk ply lain digunakan best move report bila ada.
 */
export function buatSnapshotVideo({
  riwayat = [], headers = {}, indeks = 0, grafikLive = [], laporan = null,
  analisa = null, panah = [], panahBalasan = [], peraturan = null, profil = {}, hasil: hasilMasukan,
  kunciPengaturan,
} = {}) {
  const daftar = Array.isArray(riwayat) ? riwayat.filter((entri) => entri && typeof entri.fen === "string") : [];
  const meta = headers && typeof headers === "object" ? headers : {};
  const dataReport = reportVideoCocok(daftar, deretReport(laporan), kunciPengaturan);
  const reportCocok = Boolean(dataReport);
  const deretLive = Array.isArray(grafikLive) ? grafikLive : [];
  const deretLaporan = Array.isArray(dataReport?.deret) ? dataReport.deret : [];
  const evaluasiReport = Array.isArray(dataReport?.evaluasi) ? dataReport.evaluasi : [];
  const penilaianReport = Array.isArray(dataReport?.penilaian) ? dataReport.penilaian : [];
  const langkahReport = Array.isArray(dataReport?.langkah) ? dataReport.langkah : [];
  const langkah = daftar.map((entri, i) => {
    const live = deretLive[i];
    const reportDeret = deretLaporan[i];
    const reportInfo = evaluasiReport[i]?.fen === entri.fen ? evaluasiReport[i] : null;
    let evaluasi = evaluasiVideo(live, entri.fen, { sudutPutih: true }) ?? evaluasiVideo(reportDeret, entri.fen, { sudutPutih: true });
    if (!evaluasi && reportInfo) evaluasi = evaluasiVideo(reportInfo, entri.fen);
    const fenAnalisa = analisa?.fen ?? analisa?.fenStatistik;
    const analisaCocok = !fenAnalisa || fenAnalisa === entri.fen;
    if (!evaluasi && i === indeks && analisa && analisaCocok) {
      evaluasi = evaluasiVideo(analisa.evaluasi, entri.fen) ?? evaluasiVideo(analisa.statistik, entri.fen);
      if (!evaluasi && Array.isArray(analisa.baris) && analisa.baris[0]) evaluasi = evaluasiVideo(analisa.baris[0], entri.fen);
    }
    const liveBest = i === indeks && analisaCocok ? analisa?.baris?.[0] : null;
    const reportLangkah = langkahReport[i - 1];
    const reportEvaluasi = evaluasiReport[i - 1];
    // Jangan biarkan entri langkah tanpa bestMove/PV menghalangi PV dari
    // evaluasi report yang sama-sama cocok dengan jalur.
    const saranReport = panahDariBaris(liveBest ?? reportLangkah) ?? panahDariBaris(liveBest ?? reportEvaluasi);
    const balasanReport = panahBalasanDariBaris(liveBest ?? reportLangkah) ?? panahBalasanDariBaris(liveBest ?? reportEvaluasi);
    const saran = i === indeks && Array.isArray(panah) && panah.length
      ? panah.map((p) => ({ from: p.from, to: p.to })).filter((p) => p.from && p.to)
      : saranReport ? [saranReport] : [];
    const balasan = i === indeks && Array.isArray(panahBalasan) && panahBalasan.length
      ? panahBalasan.map((p) => ({ from: p.from, to: p.to })).filter((p) => p.from && p.to)
      : balasanReport ? [balasanReport] : [];
    const penilaianDariReport = reportCocok
      ? entri.penilaianReport ?? penilaianReport[i - 1] ?? null
      : null;
    const penilaianLive = i === indeks && analisaCocok ? analisa?.ratingLangkah ?? null : null;
    return {
      indeks: i,
      fen: entri.fen,
      sebelumnya: i > 0 ? daftar[i - 1].fen : entri.fen,
      san: entri.san ?? null,
      from: entri.from ?? null,
      to: entri.to ?? null,
      promotion: entri.promotion ?? null,
      capture: i > 0 && Object.keys(petaBidakVideo(daftar[i - 1].fen)).length > Object.keys(petaBidakVideo(entri.fen)).length,
      nag: entri.nag ?? "",
      komentar: entri.komentar ?? "",
      evaluasi,
      penilaian: penilaianDariReport ?? penilaianLive,
      panahSaran: saran,
      panahBalasan: balasan,
      dimakan: bidakDimakanVideo(daftar, i),
      material: materialVideo(entri.fen),
    };
  });
  const hasilAturan = hasilMasukan ?? peraturan?.skor ?? meta.Result ?? "*";
  return {
    riwayat: daftar.map((entri) => ({ ...entri })),
    langkah,
    pemain: pemainDariHeaders(meta, profil),
    hasil: String(hasilAturan ?? "*"),
    headers: { ...meta },
    indeksAktif: Math.max(0, Math.min(indeks, Math.max(0, daftar.length - 1))),
  };
}

/** Linimasa frame: satu posisi awal (bila dipilih) dan satu segmen per langkah. */
export function buatLinimasaVideo(snapshot, opsiMasukan = {}) {
  const masukan = opsiMasukan && typeof opsiMasukan === "object" ? opsiMasukan : {};
  const opsi = normalisasiOpsiVideo(masukan);
  const daftar = Array.isArray(snapshot?.langkah) ? snapshot.langkah : [];
  const rentang = normalisasiRentangVideo(masukan.mulai, masukan.akhir, Math.max(0, daftar.length - 1));
  const dipilih = daftar.slice(rentang.mulai, rentang.akhir + 1);
  const frames = [];
  let nomorFrame = 0;
  const fps = opsi.fps;
  for (const entri of dipilih) {
    const awal = entri.indeks === 0;
    const jumlah = awal ? 1 : Math.max(1, Math.round((opsi.durasiLangkah / opsi.kecepatan) * fps));
    for (let frame = 0; frame < jumlah; frame += 1) {
      frames.push({
        ...entri,
        frame: nomorFrame++,
        frameDalamLangkah: frame,
        jumlahFrame: jumlah,
        progres: awal ? 1 : jumlah === 1 ? 1 : frame / (jumlah - 1),
        fps,
      });
    }
  }
  return { frames, rentang, opsi, durasiMs: Math.round((frames.length / fps) * 1000) };
}
