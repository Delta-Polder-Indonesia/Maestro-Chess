/** Canvas renderer untuk pratinjau dan perekaman video Papan Analisis. */
import { urlBidak } from "../../../components/chess/setBidak.js";
import { urlBendera } from "../../../modul/profil/index.js";
import {
  normalisasiOpsiVideo,
  parseResolusiVideo,
  petaBidakVideo,
  petakKeKotakVideo,
} from "./videoData.js";

const cacheGambar = new Map();

function muatGambar(url, { timeoutMs = 4000 } = {}) {
  if (!url || typeof Image === "undefined") return Promise.resolve(null);
  if (cacheGambar.has(url)) return cacheGambar.get(url);
  const janji = new Promise((resolve) => {
    let gambar;
    let timer = null;
    let selesai = false;
    const tutup = async (nilai) => {
      if (selesai) return;
      selesai = true;
      if (timer) clearTimeout(timer);
      let hasil = nilai;
      // SVG yang sama dapat dirasterisasi ulang pada setiap drawImage ketika
      // kanvas sedang direkam. ImageBitmap memindahkan pekerjaan itu ke saat
      // aset dimuat; browser tanpa dukungan tetap memakai HTMLImageElement.
      if (nilai && typeof globalThis.createImageBitmap === "function") {
        try { hasil = await globalThis.createImageBitmap(nilai); } catch { /* fallback image */ }
      }
      resolve(hasil);
    };
    try {
      gambar = new Image();
      timer = setTimeout(() => tutup(null), timeoutMs);
      gambar.onload = () => tutup(gambar);
      gambar.onerror = () => tutup(null);
      // Avatar memakai origin resmi yang sudah divalidasi modul profil. Aset lokal
      // tetap dimuat tanpa crossOrigin agar ekspor statis/base path tetap bekerja.
      if (/^https?:\/\//i.test(url)) gambar.crossOrigin = "anonymous";
      gambar.src = url;
    } catch {
      tutup(null);
    }
  });
  cacheGambar.set(url, janji);
  // Jangan menyimpan kegagalan/timeout selamanya: frame berikutnya boleh
  // mencoba lagi. Periksa identitas agar cleanup tidak menghapus retry baru.
  janji.then((gambar) => {
    if (!gambar && cacheGambar.get(url) === janji) cacheGambar.delete(url);
  }).catch(() => {
    if (cacheGambar.get(url) === janji) cacheGambar.delete(url);
  });
  return janji;
}

/** Bersihkan cache bila aplikasi perlu memuat ulang aset setelah error transient. */
export function bersihkanCacheAsetVideo() {
  cacheGambar.clear();
}

function bacaToken(akar, nama, fallback) {
  try {
    const gaya = globalThis.getComputedStyle?.(akar) ?? akar?.ownerDocument?.defaultView?.getComputedStyle?.(akar);
    return gaya?.getPropertyValue(nama)?.trim() || fallback;
  } catch {
    return fallback;
  }
}

/**
 * Palet canvas selalu dibaca dari token `.analisa-root`. Elemen sementara hanya
 * digunakan untuk memilih blok tema terang/gelap yang sudah ada di aplikasi;
 * tidak menyalin palet prototype atau mengubah tema papan aktif.
 */
export function paletVideo({ tema = "dark", temaPapan = 0, daftarTemaPapan = [], document: doc = globalThis.document } = {}) {
  const daftar = Array.isArray(daftarTemaPapan) ? daftarTemaPapan : [];
  const papan = daftar[temaPapan] ?? daftar[0] ?? {};
  let akar = doc?.querySelector?.(".analisa-root") ?? doc?.documentElement ?? null;
  let sementara = null;
  try {
    if (doc?.body && tema !== "auto" && typeof doc.createElement === "function") {
      sementara = doc.createElement("div");
      sementara.className = "analisa-root";
      sementara.setAttribute("aria-hidden", "true");
      sementara.style.setProperty("position", "absolute");
      sementara.style.setProperty("left", "-10000px");
      sementara.style.setProperty("top", "0");
      sementara.style.setProperty("visibility", "hidden");
      sementara.style.setProperty("pointer-events", "none");
      if (tema === "light") sementara.setAttribute("data-tema", "terang");
      doc.body.appendChild(sementara);
      akar = sementara;
    }
    const token = (nama, fallback) => bacaToken(akar, nama, fallback);
    return {
      background: token("--background", token("--analisa-background", "Canvas")),
      foreground: token("--foreground", token("--analisa-foreground", "CanvasText")),
      grey: token("--foregroundGrey", token("--analisa-foregroundGrey", "GrayText")),
      surface: token("--backgroundBoxDarker", token("--analisa-backgroundBoxDarker", "Canvas")),
      surfaceBox: token("--backgroundBoxBox", token("--analisa-backgroundBoxBox", "Canvas")),
      border: token("--border", token("--analisa-border", "GrayText")),
      accent: token("--backgroundBoxBoxHighlighted", token("--analisa-backgroundBoxBoxHighlighted", "Highlight")),
      whiteBoard: papan.white ?? "Canvas",
      blackBoard: papan.black ?? "CanvasText",
      highlight: papan.highlight ?? "Highlight",
      arrow: token("--bestArrow", token("--analisa-bestArrow", "Highlight")),
      replyArrow: token("--normalArrow", token("--analisa-normalArrow", "Highlight")),
      evaluationWhite: token("--evaluationBarWhite", token("--analisa-evaluationBarWhite", "Canvas")),
      evaluationBlack: token("--evaluationBarBlack", token("--analisa-evaluationBarBlack", "CanvasText")),
      profileWhite: token("--backgroundProfileWhite", token("--analisa-backgroundProfileWhite", "Canvas")),
      profileBlack: token("--backgroundProfileBlack", token("--analisa-backgroundProfileBlack", "CanvasText")),
      font: "Geist Variable, Archivo, sans-serif",
      mono: "IBM Plex Mono, monospace",
    };
  } finally {
    sementara?.remove?.();
  }
}

/** Geometri proporsional; tidak ada lebar panel/prototype yang disalin. */
export function geometriVideo(lebarMasukan, tinggiMasukan, opsiMasukan = {}) {
  const opsi = normalisasiOpsiVideo(opsiMasukan);
  const fallback = parseResolusiVideo();
  const lebar = Number.isFinite(Number(lebarMasukan)) && Number(lebarMasukan) > 0 ? Number(lebarMasukan) : fallback.lebar;
  const tinggi = Number.isFinite(Number(tinggiMasukan)) && Number(tinggiMasukan) > 0 ? Number(tinggiMasukan) : fallback.tinggi;
  const kecil = Math.min(lebar, tinggi);
  const pad = Math.max(8, Math.round(kecil * 0.03));
  const gap = Math.max(4, Math.round(kecil * 0.012));
  const informasiPemain = opsi.nama || opsi.avatar || opsi.gelar || opsi.bendera || opsi.bidakDimakan;
  const playerH = informasiPemain ? Math.round(kecil * 0.085) : 0;
  const side = lebar > tinggi * 1.15;
  const sideW = side ? Math.round(lebar * 0.24) : 0;
  const evalW = opsi.evaluationBar ? Math.max(12, Math.round(kecil * 0.045)) : 0;
  const notationH = side ? 0 : Math.round(kecil * 0.085);
  const areaX = pad + evalW + (evalW ? gap : 0);
  const areaW = Math.max(8, lebar - pad * 2 - evalW - (evalW ? gap : 0) - sideW - (sideW ? gap : 0));
  const areaH = Math.max(8, tinggi - pad * 2 - playerH * 2 - notationH - gap * (playerH ? 3 : 1));
  const size = Math.max(8, Math.floor(Math.min(areaW, areaH) / 8) * 8);
  const boardX = side ? pad + (areaW - size) / 2 : areaX + (areaW - size) / 2;
  const boardY = pad + playerH + (playerH ? gap : 0) + Math.max(0, (areaH - size) / 2);
  const board = { x: boardX, y: boardY, size, square: size / 8 };
  const playerW = size;
  const playerTop = { x: boardX, y: pad, w: playerW, h: playerH };
  const playerBottom = { x: boardX, y: boardY + size + gap, w: playerW, h: playerH };
  const whitePlayer = opsi.hitamDiBawah ? playerTop : playerBottom;
  const blackPlayer = opsi.hitamDiBawah ? playerBottom : playerTop;
  const notation = side
    ? { x: lebar - pad - sideW, y: pad, w: sideW, h: tinggi - pad * 2 }
    : { x: boardX, y: playerBottom.y + playerH + gap, w: playerW, h: notationH };
  return {
    lebar, tinggi, pad, gap, side, board,
    evaluation: { x: pad, y: boardY, w: evalW, h: size },
    players: { putih: whitePlayer, hitam: blackPlayer },
    notation,
  };
}

function persegi(ctx, x, y, w, h, warna, border = null) {
  ctx.fillStyle = warna;
  ctx.fillRect(x, y, w, h);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, w - 1), Math.max(0, h - 1));
  }
}

function teks(ctx, nilai, x, y, { size = 14, color = "CanvasText", align = "left", baseline = "middle", font = "sans-serif", maxWidth } = {}) {
  ctx.fillStyle = color;
  ctx.font = `600 ${Math.max(8, Math.round(size))}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  const isi = String(nilai ?? "");
  if (maxWidth && isi.length > maxWidth) ctx.fillText(`${isi.slice(0, Math.max(1, maxWidth - 1))}…`, x, y, maxWidth * size * 0.65);
  else ctx.fillText(isi, x, y);
}

function gambarBidak(ctx, gambar, kode, x, y, size, palet) {
  if (gambar) {
    ctx.drawImage(gambar, x, y, size, size);
    return;
  }
  // Fallback tetap terlihat bila satu aset gagal dimuat; aset normal tetap
  // selalu dipakai dari registri aplikasi.
  teks(ctx, kode, x + size / 2, y + size / 2, { size: size * 0.62, color: palet.foreground, align: "center" });
}

function posisiPetak(petak, orientasi, geometri) {
  const kotak = petakKeKotakVideo(petak, orientasi);
  if (!kotak) return null;
  return {
    x: geometri.board.x + kotak.kolom * geometri.board.square,
    y: geometri.board.y + kotak.baris * geometri.board.square,
  };
}

function gambarPanah(ctx, dari, ke, geometri, orientasi, warna) {
  const a = posisiPetak(dari, orientasi, geometri);
  const b = posisiPetak(ke, orientasi, geometri);
  if (!a || !b) return;
  const sq = geometri.board.square;
  const start = { x: a.x + sq / 2, y: a.y + sq / 2 };
  const end = { x: b.x + sq / 2, y: b.y + sq / 2 };
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const head = sq * 0.3;
  ctx.save();
  ctx.globalAlpha = 0.86;
  ctx.strokeStyle = warna;
  ctx.fillStyle = warna;
  ctx.lineWidth = Math.max(2, sq * 0.12);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(end.x, end.y);
  ctx.lineTo(end.x - Math.cos(angle - 0.5) * head, end.y - Math.sin(angle - 0.5) * head);
  ctx.lineTo(end.x - Math.cos(angle + 0.5) * head, end.y - Math.sin(angle + 0.5) * head);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const LENCANA = {
  brilliant: "!!", great: "!", best: "✓", excellent: "✓", good: "✓", book: "B",
  forced: "F", inaccuracy: "?!", mistake: "?", miss: "??", blunder: "??",
};

function gambarLencana(ctx, frame, geometri, orientasi, palet, labelPenilaian) {
  const penilaian = typeof frame.penilaian === "object" && frame.penilaian !== null
    ? frame.penilaian.moveRating ?? frame.penilaian.rating ?? null
    : frame.penilaian;
  if (!penilaian || !frame.to) return;
  const posisi = posisiPetak(frame.to, orientasi, geometri);
  if (!posisi) return;
  const sq = geometri.board.square;
  const radius = Math.max(8, sq * 0.16);
  const x = posisi.x + sq * 0.78;
  const y = posisi.y + sq * 0.22;
  ctx.save();
  ctx.fillStyle = palet.accent;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  const label = labelPenilaian?.(penilaian) || penilaian;
  ctx.title = label;
  teks(ctx, LENCANA[penilaian] ?? String(label).slice(0, 2), x, y, {
    size: radius * 0.85, color: palet.background, align: "center", font: palet.font,
  });
  ctx.restore();
}

function gambarPapan(ctx, frame, opsi, geometri, palet, aset) {
  const orientasi = opsi.hitamDiBawah ? "b" : "w";
  const { board } = geometri;
  const sq = board.square;
  for (let baris = 0; baris < 8; baris += 1) {
    for (let kolom = 0; kolom < 8; kolom += 1) {
      persegi(ctx, board.x + kolom * sq, board.y + baris * sq, sq, sq,
        (baris + kolom) % 2 === 0 ? palet.whiteBoard : palet.blackBoard);
    }
  }
  if (opsi.highlightLangkah && frame.from && frame.to) {
    ctx.save();
    ctx.globalAlpha = 0.48;
    for (const petak of [frame.from, frame.to]) {
      const posisi = posisiPetak(petak, orientasi, geometri);
      if (posisi) {
        ctx.fillStyle = palet.highlight;
        ctx.fillRect(posisi.x, posisi.y, sq, sq);
      }
    }
    ctx.restore();
  }

  const sebelum = petaBidakVideo(frame.sebelumnya ?? frame.fen);
  const sesudah = petaBidakVideo(frame.fen);
  const animasi = opsi.animasiBidak && frame.indeks > 0 && frame.from && frame.to && frame.progres < 1;
  const berubah = new Set();
  if (animasi) {
    for (const petak of new Set([...Object.keys(sebelum), ...Object.keys(sesudah)])) {
      if (sebelum[petak] !== sesudah[petak]) berubah.add(petak);
    }
  }
  const gambarPetak = (petak, kode, alpha = 1) => {
    const posisi = posisiPetak(petak, orientasi, geometri);
    if (!posisi) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    gambarBidak(ctx, aset.bidak.get(urlBidak(opsi.setBidak, kode)), kode, posisi.x + sq * 0.06, posisi.y + sq * 0.06, sq * 0.88, palet);
    ctx.restore();
  };

  if (!animasi) {
    for (const [petak, kode] of Object.entries(sesudah)) gambarPetak(petak, kode);
  } else {
    for (const [petak, kode] of Object.entries(sebelum)) {
      if (!berubah.has(petak)) gambarPetak(petak, kode);
    }
    const dari = posisiPetak(frame.from, orientasi, geometri);
    const ke = posisiPetak(frame.to, orientasi, geometri);
    // Selama interpolasi promosi pion bergerak dahulu; bidak promosi baru
    // menggantikannya pada posisi akhir (frame progres = 1 ditangani di atas).
    const kode = frame.promotion && frame.progres < 1
      ? sebelum[frame.from]
      : sesudah[frame.to] ?? sebelum[frame.from];
    if (dari && ke && kode) {
      const p = Math.max(0, Math.min(1, frame.progres));
      const eased = p * p * (3 - 2 * p);
      const x = dari.x + (ke.x - dari.x) * eased;
      const y = dari.y + (ke.y - dari.y) * eased;
      ctx.save();
      gambarBidak(ctx, aset.bidak.get(urlBidak(opsi.setBidak, kode)), kode, x + sq * 0.06, y + sq * 0.06, sq * 0.88, palet);
      ctx.restore();
    }
    // Rokade/promosi dan capture en-passant tetap direkonstruksi dari FEN.
    for (const [petak, kode] of Object.entries(sesudah)) {
      if (berubah.has(petak) && petak !== frame.to) gambarPetak(petak, kode, frame.progres);
    }
  }

  if (opsi.saranPanah) for (const panah of frame.panahSaran ?? []) gambarPanah(ctx, panah.from, panah.to, geometri, orientasi, palet.arrow);
  if (opsi.panahBalasan) for (const panah of frame.panahBalasan ?? []) gambarPanah(ctx, panah.from, panah.to, geometri, orientasi, palet.replyArrow);
  if (opsi.lencanaLangkah) gambarLencana(ctx, frame, geometri, orientasi, palet, opsi.labelPenilaian);
}

function persenEvaluasi(evaluasi) {
  if (!evaluasi) return null;
  if (evaluasi.jenis === "mate") {
    if (evaluasi.terminal) return evaluasi.matePutih > 0 ? 100 : 0;
    return evaluasi.matePutih >= 0 ? 100 : 0;
  }
  if (!Number.isFinite(evaluasi.cpPutih)) return null;
  return Math.min(95, Math.max(5, ((evaluasi.cpPutih + 400) * 90 / 800) + 5));
}

function gambarEvaluasi(ctx, frame, opsi, geometri, palet) {
  if (!opsi.evaluationBar) return;
  const percent = persenEvaluasi(frame.evaluasi);
  const bar = geometri.evaluation;
  if (!percent && percent !== 0 || bar.w <= 0) return;
  persegi(ctx, bar.x, bar.y, bar.w, bar.h, palet.evaluationBlack, palet.border);
  const tinggi = bar.h * percent / 100;
  const putihDariBawah = !opsi.hitamDiBawah;
  persegi(ctx, bar.x, putihDariBawah ? bar.y + bar.h - tinggi : bar.y, bar.w, tinggi, palet.evaluationWhite);
  if (frame.evaluasi?.teks) {
    teks(ctx, frame.evaluasi.teks, bar.x + bar.w / 2, bar.y + bar.h / 2, {
      size: Math.max(9, bar.w * 0.32), color: palet.foreground, align: "center", font: palet.mono,
    });
  }
}

function gambarPemain(ctx, pemain, sisi, frame, opsi, geometri, palet, aset) {
  const box = geometri.players[sisi];
  if (!box.h) return;
  const adalahPutih = sisi === "putih";
  persegi(ctx, box.x, box.y, box.w, box.h, adalahPutih ? palet.profileWhite : palet.profileBlack, palet.border);
  const pad = Math.max(4, box.h * 0.1);
  const avatarSize = Math.max(12, box.h - pad * 2);
  let textX = box.x + pad;
  if (opsi.avatar) {
    const avatar = aset.avatar[sisi];
    if (avatar) ctx.drawImage(avatar, box.x + pad, box.y + pad, avatarSize, avatarSize);
    else {
      persegi(ctx, box.x + pad, box.y + pad, avatarSize, avatarSize, adalahPutih ? palet.surfaceBox : palet.surface, palet.border);
      teks(ctx, String(pemain.nama ?? "?").trim().charAt(0).toUpperCase() || "?", box.x + pad + avatarSize / 2, box.y + pad + avatarSize / 2, { size: avatarSize * 0.45, color: palet.foreground, align: "center" });
    }
    textX += avatarSize + pad;
  }
  const right = box.x + box.w - pad;
  if (opsi.bendera && aset.bendera[sisi]) {
    const flagW = Math.max(14, box.h * 0.32);
    const flagH = flagW * 0.66;
    ctx.drawImage(aset.bendera[sisi], right - flagW, box.y + pad, flagW, flagH);
  }
  const available = Math.max(20, right - textX - (opsi.bendera ? box.h * 0.42 : 0));
  if (opsi.gelar && pemain.gelar) {
    teks(ctx, pemain.gelar, textX, box.y + box.h * 0.32, { size: box.h * 0.22, color: palet.accent, maxWidth: 8 });
    textX += Math.min(available * 0.2, box.h * 0.65);
  }
  if (opsi.nama) teks(ctx, pemain.nama || (adalahPutih ? "Putih" : "Hitam"), textX, box.y + box.h * 0.32, { size: box.h * 0.25, color: palet.foreground, maxWidth: Math.max(5, Math.floor(available / (box.h * 0.14))) });
  if (opsi.bidakDimakan) {
    const dimakan = adalahPutih ? frame.dimakan?.hitam ?? [] : frame.dimakan?.putih ?? [];
    const size = Math.max(8, box.h * 0.22);
    let x = box.x + pad;
    const y = box.y + box.h - size - 2;
    for (const kode of dimakan.slice(0, Math.max(1, Math.floor((box.w - pad * 2) / (size * 0.65))))) {
      gambarBidak(ctx, aset.bidak.get(urlBidak(opsi.setBidak, kode)), kode, x, y, size, palet);
      x += size * 0.65;
    }
    const material = frame.material?.selisih ?? 0;
    if (material !== 0 && (adalahPutih ? material > 0 : material < 0)) {
      teks(ctx, `+${Math.abs(material)}`, right, y + size / 2, { size: box.h * 0.2, color: palet.grey, align: "right", font: palet.mono });
    }
  }
}

function nomorLangkah(frame, snapshot) {
  if (!frame || !frame.indeks) return "";
  const indeks = Math.max(1, Math.trunc(frame.indeks) || 1);
  const awal = String(snapshot?.riwayat?.[0]?.fen ?? frame.fen ?? "").split(" ");
  const nomorAwal = Number(awal[5]);
  const dasar = Number.isFinite(nomorAwal) && nomorAwal > 0 ? Math.trunc(nomorAwal) : 1;
  const hitamPertama = awal[1] === "b";
  const nomor = dasar + (hitamPertama ? Math.floor(indeks / 2) : Math.floor((indeks - 1) / 2));
  const suffix = hitamPertama ? (indeks % 2 === 1 ? "..." : ".") : (indeks % 2 === 1 ? "." : "...");
  return `${nomor}${suffix}`;
}

function gambarNotasi(ctx, snapshot, frame, opsi, geometri, palet) {
  const box = geometri.notation;
  if (!box.h || box.w <= 0) return;
  persegi(ctx, box.x, box.y, box.w, box.h, palet.surfaceBox, palet.border);
  const pad = Math.max(6, Math.min(box.w, box.h) * 0.09);
  const judul = frame.indeks === 0 ? "Posisi awal" : `${nomorLangkah(frame, snapshot)} ${frame.san ?? ""}${frame.nag ?? ""}`.trim();
  teks(ctx, judul || "—", box.x + pad, box.y + box.h * 0.32, { size: Math.max(11, Math.min(box.h * 0.28, box.w * 0.055)), color: palet.foreground, maxWidth: Math.max(8, Math.floor(box.w / 12)) });
  const detail = [frame.evaluasi?.teks, snapshot?.hasil && snapshot.hasil !== "*" ? snapshot.hasil : ""].filter(Boolean).join("  ·  ");
  if (detail) teks(ctx, detail, box.x + pad, box.y + box.h * 0.7, { size: Math.max(9, box.h * 0.2), color: palet.grey, font: palet.mono, maxWidth: Math.max(8, Math.floor(box.w / 12)) });
}

/** Muat aset sekali per snapshot; kegagalan aset tidak membatalkan ekspor. */
export async function siapkanAsetVideo(snapshot, opsiMasukan = {}) {
  const opsi = normalisasiOpsiVideo(opsiMasukan);
  const urls = new Set();
  for (const frame of snapshot?.langkah ?? []) {
    for (const fen of [frame.fen, frame.sebelumnya]) {
      for (const kode of Object.values(petaBidakVideo(fen))) urls.add(urlBidak(opsi.setBidak, kode));
    }
    for (const kode of [...(frame.dimakan?.putih ?? []), ...(frame.dimakan?.hitam ?? [])]) urls.add(urlBidak(opsi.setBidak, kode));
  }
  const entries = await Promise.all([...urls].filter(Boolean).map(async (url) => [url, await muatGambar(url)]));
  const avatar = {};
  const bendera = {};
  if (opsi.avatar || opsi.gelar || opsi.bendera || opsi.nama) {
    await Promise.all(["putih", "hitam"].map(async (sisi) => {
      const pemain = snapshot?.pemain?.[sisi] ?? {};
      if (opsi.avatar && pemain.avatar) avatar[sisi] = await muatGambar(pemain.avatar);
      if (opsi.bendera && pemain.bendera) bendera[sisi] = await muatGambar(urlBendera(pemain.bendera));
    }));
  }
  return { bidak: new Map(entries), avatar, bendera };
}

/** Gambar satu frame ke kanvas. Dipanggil juga oleh pratinjau React. */
export async function gambarVideoFrame({ kanvas, snapshot, opsi: opsiMasukan = {}, frame = null, labelPenilaian, daftarTemaPapan = [], palet: paletMasukan = null, aset: asetMasukan = null }) {
  if (!kanvas || typeof kanvas.getContext !== "function") throw new Error("Kanvas video tidak tersedia.");
  const opsi = { ...normalisasiOpsiVideo(opsiMasukan), labelPenilaian };
  const { lebar, tinggi } = parseResolusiVideo(opsi.resolusi);
  if (kanvas.width !== lebar) kanvas.width = lebar;
  if (kanvas.height !== tinggi) kanvas.height = tinggi;
  const ctx = kanvas.getContext("2d");
  if (!ctx) throw new Error("Context kanvas video tidak tersedia.");
  const daftar = snapshot?.langkah ?? [];
  const aktif = frame ?? daftar.find((entri) => entri.indeks === snapshot?.indeksAktif) ?? daftar.at(-1) ?? {
    indeks: 0, fen: snapshot?.riwayat?.[0]?.fen ?? "", sebelumnya: snapshot?.riwayat?.[0]?.fen ?? "",
    from: null, to: null, panahSaran: [], panahBalasan: [], dimakan: { putih: [], hitam: [] }, material: { selisih: 0 },
  };
  const aset = asetMasukan ?? await siapkanAsetVideo(snapshot, opsi);
  const palet = paletMasukan ?? paletVideo({ tema: opsi.tema, temaPapan: opsi.temaPapan, daftarTemaPapan, document: globalThis.document });
  const geometri = geometriVideo(lebar, tinggi, opsi);
  // Latar penuh menimpa seluruh kanvas; clearRect tambahan dapat memicu
  // readback/compositing yang mahal pada canvas yang sedang direkam.
  persegi(ctx, 0, 0, lebar, tinggi, palet.background);
  gambarPapan(ctx, aktif, opsi, geometri, palet, aset);
  gambarEvaluasi(ctx, aktif, opsi, geometri, palet);
  gambarPemain(ctx, snapshot?.pemain?.hitam ?? {}, "hitam", aktif, opsi, geometri, palet, aset);
  gambarPemain(ctx, snapshot?.pemain?.putih ?? {}, "putih", aktif, opsi, geometri, palet, aset);
  gambarNotasi(ctx, snapshot, aktif, opsi, geometri, palet);
  return { kanvas, geometri, palet, aset };
}
