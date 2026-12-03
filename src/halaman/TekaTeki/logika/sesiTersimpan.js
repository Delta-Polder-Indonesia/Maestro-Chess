/**
 * Penyimpanan sesi teka-teki yang sedang dikerjakan — satu kunci kecil berisi
 * soal aktif, indeks langkah, dan jalur yang sudah dimainkan.
 *
 * KENAPA DISIMPAN
 * Setiap kali tab Teka-Teki dibuka ulang (tab baru atau aplikasi dimuat ulang)
 * `useState` memulai sesi kosong, padahal riwayat rating sudah bertahan lintas
 * sesi. Tanpa ini, pemain kehilangan soal yang sedang ia kerjakan hanya karena
 * berpindah tab.
 *
 * YANG DISIMPAN hanya SATU sesi (sumber + mode + soal + jalur). Satu sumber
 * dapat dipakai beberapa mode, jadi pemulihan mensyaratkan sumber dan mode sama; sesi yang
 * sudah dijawab (status bukan "belum") tidak dipulihkan supaya soal selesai
 * tidak muncul lagi sebagai soal berjalan.
 *
 * Modul ini murni terhadap React/DOM; penyimpanan lewat fasad sesi yang aman
 * bila localStorage diblokir (gagal menyimpan hanya berarti sesi tidak diingat).
 */
import { bacaTeks, tulis } from "../../../modul/sesi/preferensi.js";

const KUNCI = "puzzleSesiAktif";
const MODE_TANPA_SESI_AKTIF = new Set(["kilat", "bertahan", "rentetan", "kesalahan"]);

/** Bentuk langkah yang layak dipulihkan (from/to wajib, promosi opsional). */
function langkahSah(langkah) {
  if (!langkah || typeof langkah.from !== "string" || typeof langkah.to !== "string") return null;
  const bersih = { from: langkah.from, to: langkah.to };
  if (typeof langkah.promotion === "string" && langkah.promotion) bersih.promotion = langkah.promotion;
  return bersih;
}

/** Baca sesi tersimpan untuk satu sumber; `null` bila tidak ada/tidak cocok. */
export function bacaSesiTersimpan(sumber, mode = "review") {
  if (MODE_TANPA_SESI_AKTIF.has(mode)) return null;
  const mentah = bacaTeks(KUNCI, "");
  if (!mentah) return null;
  try {
    const data = JSON.parse(mentah);
    if (!data || data.sumber !== sumber || (data.mode ?? "review") !== mode || !data.soalId) return null;
    // Soal yang sudah dijawab bukan sesi berjalan.
    if (data.status !== "belum") return null;
    const mentahLangkah = Array.isArray(data.langkahNyata) ? data.langkahNyata : [];
    const nyata = mentahLangkah.map(langkahSah);
    if (nyata.some((langkah) => !langkah)) return null;
    const indeks = Number(data.indeks);
    return {
      soalId: String(data.soalId),
      mode,
      indeks: Number.isFinite(indeks) && indeks >= 0 ? Math.round(indeks) : 0,
      langkahNyata: nyata,
    };
  } catch {
    return null;
  }
}

/** Simpan sesi berjalan. Dipanggil setiap soal/indeks/jalur berubah. */
export function tulisSesiTersimpan({ sumber, mode = "review", soalId, indeks, langkahNyata, status }) {
  if (!sumber || !soalId || MODE_TANPA_SESI_AKTIF.has(mode)) return;
  tulis(KUNCI, JSON.stringify({
    sumber,
    mode,
    soalId,
    indeks: Number.isFinite(Number(indeks)) ? Math.max(0, Math.round(Number(indeks))) : 0,
    langkahNyata: Array.isArray(langkahNyata) ? langkahNyata.map(langkahSah).filter(Boolean) : [],
    status: status === "belum" ? "belum" : String(status),
  }));
}

/** Lupakan sesi tersimpan (dipakai saat sesi dibersihkan pemain). */
export function hapusSesiTersimpan() {
  tulis(KUNCI, "");
}


/** Temukan ID soal yang tersimpan di dalam kolam yang baru dimuat. */
export function cariSoalTersimpan(daftar, sesi) {
  if (!Array.isArray(daftar) || !sesi?.soalId) return null;
  return daftar.find((soal) => soal?.id === sesi.soalId) ?? null;
}
