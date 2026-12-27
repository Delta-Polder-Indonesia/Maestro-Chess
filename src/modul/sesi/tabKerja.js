import { KUNCI_FITUR, MODE_TEKA_TEKI_BAWAAN, modeTekaTekiSah } from "../pekerjaan/index.js";
import { normalisasiRuteVarian } from "./ruteVarian.js";

export const KUNCI_SESI_TAB = "maestro-analisa-tab-v1";

export function idTabBaru() {
  const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `tab:${id}`;
}

/** Pilihan akun milik tab; daftar akun dan koleksinya tetap data bersama. */
export function normalisasiAkunTab(akun) {
  return {
    platform: akun?.platform === "lichessOrg" ? "lichessOrg" : "chessCom",
    username: typeof akun?.username === "string" && akun.username.length <= 200 ? akun.username.trim() : "",
  };
}

// `modeTekaTeki` adalah identitas tab, bukan preferensi global: dua tab boleh
// membuka mode berbeda dan judul masing-masing mengikuti mode itu (§7 skill).
export function tabBaru(id = idTabBaru(), akun = null) {
  return {
    id, tampilan: "papan", tampilanPapan: "papan", laporanId: null, drafId: null,
    modeTekaTeki: MODE_TEKA_TEKI_BAWAAN, akun: normalisasiAkunTab(akun),
    // Layar nav samping yang sedang dilihat (bukan identitas tab).
    layarSamping: null,
  };
}

export function sesiBaru() {
  const tab = tabBaru();
  return { daftar: [tab], aktifId: tab.id };
}

function idAman(id) {
  return typeof id === "string" && id.length > 0 && id.length <= 200;
}

/**
 * Layar nav samping (Akun, File, Database, Engine, Pengaturan). Layar itu tampil
 * di luar sistem tab, jadi tidak pernah menjadi identitas tab.
 */
const LAYAR_NAV_SAMPING = new Set(["akun", "file", "database", "engine", "pengaturan", "bantuan"]);

/** Beranda dan seluruh fitur Papan: satu-satunya isi sah ruang kerja tab. */
const LAYAR_PAPAN = new Set(["papan", ...Object.keys(KUNCI_FITUR).filter((fitur) => !LAYAR_NAV_SAMPING.has(fitur))]);

function layarPapan(tampilan) {
  return LAYAR_PAPAN.has(tampilan);
}

/** Tujuan terakhir tiap tab di area Papan, terpisah dari layar fitur aktif. */
function tujuanPapan(tab) {
  if (layarPapan(tab.tampilan)) return tab.tampilan;
  if (layarPapan(tab.tampilanPapan)) return tab.tampilanPapan;
  // Sesi versi lama belum menyimpan tujuan papan. Jika pengguna sedang di
  // fitur lain dan ada laporan, pulihkan laporan itu alih-alih menghilangkan
  // tabnya; sesi yang jelas berada di beranda tetap berada di beranda.
  return idAman(tab.laporanId) ? "bermain" : "papan";
}

/** Hanya simpan penunjuk; isi laporan dan draf tetap di penyimpanan pekerjaan. */
export function bacaSesiTab(storage) {
  try {
    const nilai = JSON.parse(storage?.getItem(KUNCI_SESI_TAB) ?? "null");
    if (nilai?.versi !== 1 || !Array.isArray(nilai.daftar) || !idAman(nilai.aktifId)) return null;
    const daftar = [];
    const idTerlihat = new Set();
    for (const tab of nilai.daftar) {
      if (!idAman(tab?.id) || idTerlihat.has(tab.id)) continue;
      idTerlihat.add(tab.id);
      // Layar yang tidak dikenal tidak membuang tab: satu entri rusak tidak
      // boleh mengurangi ruang kerja pengguna. Tab itu dikembalikan ke Papan,
      // sedangkan penunjuk laporan/draf yang masih sah tetap dipertahankan.
      // Layar nav samping bukan identitas tab: sesi lama yang menyimpannya
      // dikembalikan ke tujuan Papan terakhirnya, sementara layar sampingnya
      // tetap diingat supaya muat ulang tidak memindahkan pengguna dari sana.
      // Layar yang sama sekali tidak dikenal tetap menjadi tab Papan biasa.
      let tujuan;
      if (layarPapan(tab.tampilan)) tujuan = tab.tampilan;
      else if (LAYAR_NAV_SAMPING.has(tab.tampilan)) tujuan = tujuanPapan(tab);
      else tujuan = "papan";
      // `layarSamping` hanya layar yang terlihat; sesi lama menyimpannya di
      // `tampilan`, yang sekarang dipakai untuk identitas tab.
      const layarSamping = LAYAR_NAV_SAMPING.has(tab.layarSamping) ? tab.layarSamping
        : LAYAR_NAV_SAMPING.has(tab.tampilan) ? tab.tampilan : null;
      const lokasiVarian = normalisasiRuteVarian(tab.lokasiVarian);
      daftar.push({
        id: tab.id,
        tampilan: tujuan,
        tampilanPapan: tujuan,
        layarSamping,
        laporanId: idAman(tab.laporanId) ? tab.laporanId : null,
        drafId: idAman(tab.drafId) ? tab.drafId : null,
        modeTekaTeki: modeTekaTekiSah(tab.modeTekaTeki) ? tab.modeTekaTeki : MODE_TEKA_TEKI_BAWAAN,
        akun: normalisasiAkunTab(tab.akun),
        ...(lokasiVarian ? { lokasiVarian } : {}),
      });
    }
    if (!daftar.length || !daftar.some((tab) => tab.id === nilai.aktifId)) return null;
    return { daftar, aktifId: nilai.aktifId };
  } catch (error) {
    console.error("Gagal membaca sesi tab Analisa:", error);
    return null;
  }
}

export function simpanSesiTab(storage, sesi) {
  try {
    if (!storage || typeof storage.setItem !== "function") return false;
    storage.setItem(KUNCI_SESI_TAB, JSON.stringify({ versi: 1, daftar: sesi.daftar, aktifId: sesi.aktifId }));
    return true;
  } catch (error) {
    console.error("Gagal menyimpan sesi tab Analisa:", error);
    return false; // tab tetap bekerja dalam memori
  }
}

export function perbaruiTab(sesi, id, perubahan) {
  let berubah = false;
  // Layar nav samping tampil di luar sistem tab, jadi tidak boleh mengubah
  // fitur Papan yang tersimpan pada tab (identitas tab tetap). Layar itu hanya
  // dicatat sebagai layar yang sedang terlihat.
  const perubahanSah = { ...perubahan };
  let layarSamping = null;
  if (Object.hasOwn(perubahanSah, "tampilan")) {
    if (LAYAR_NAV_SAMPING.has(perubahanSah.tampilan)) {
      layarSamping = perubahanSah.tampilan;
      delete perubahanSah.tampilan;
    } else if (layarPapan(perubahanSah.tampilan)) {
      layarSamping = null; // kembali ke area Papan menutup layar samping
    }
  }
  const daftar = sesi.daftar.map((tab) => {
    if (tab.id !== id) return tab;
    const berikut = {
      ...tab, ...perubahanSah,
      layarSamping: Object.hasOwn(perubahan, "tampilan") ? layarSamping : (tab.layarSamping ?? null),
    };
    berikut.tampilanPapan = layarPapan(berikut.tampilan) ? berikut.tampilan
      : layarPapan(perubahanSah.tampilanPapan) ? perubahanSah.tampilanPapan : tujuanPapan(tab);
    if (Object.hasOwn(perubahanSah, "akun")) berikut.akun = normalisasiAkunTab(perubahanSah.akun);
    // Mode asing tidak boleh merusak tab: kembali ke mode bawaan, tab tetap ada.
    if (Object.hasOwn(perubahanSah, "modeTekaTeki") && !modeTekaTekiSah(berikut.modeTekaTeki)) {
      berikut.modeTekaTeki = MODE_TEKA_TEKI_BAWAAN;
    }
    if (Object.hasOwn(perubahanSah, "lokasiVarian")) {
      const lokasi = normalisasiRuteVarian(perubahanSah.lokasiVarian);
      if (lokasi) berikut.lokasiVarian = lokasi;
      else if (perubahanSah.lokasiVarian == null || !tab.lokasiVarian) delete berikut.lokasiVarian;
      else berikut.lokasiVarian = tab.lokasiVarian;
    }
    if (tab.tampilan === berikut.tampilan && tab.tampilanPapan === berikut.tampilanPapan &&
      (tab.layarSamping ?? null) === berikut.layarSamping &&
      tab.laporanId === berikut.laporanId && tab.drafId === berikut.drafId &&
      tab.modeTekaTeki === berikut.modeTekaTeki && tab.lokasiVarian === berikut.lokasiVarian &&
      tab.akun?.platform === berikut.akun?.platform && tab.akun?.username === berikut.akun?.username) return tab;
    berubah = true;
    return berikut;
  });
  return berubah ? { ...sesi, daftar } : sesi;
}

/** Akun yang dihapus bersama tidak boleh tetap terpilih di tab lain. */
export function hapusPilihanAkun(sesi, platform, nama, pengganti) {
  const kunci = String(nama || "").trim().toLowerCase();
  if (!kunci) return sesi;
  let berubah = false;
  const daftar = sesi.daftar.map((tab) => {
    if (tab.akun?.platform !== platform || String(tab.akun?.username || "").trim().toLowerCase() !== kunci) return tab;
    berubah = true;
    return { ...tab, akun: normalisasiAkunTab(pengganti) };
  });
  return berubah ? { ...sesi, daftar } : sesi;
}

export function tambahTab(sesi, tab = tabBaru(), hapusId = null) {
  return { daftar: [...sesi.daftar.filter((item) => item.id !== hapusId), tab], aktifId: tab.id };
}

export function aktifkanTab(sesi, id, hapusId = null) {
  if (!sesi.daftar.some((tab) => tab.id === id) || id === hapusId) return sesi;
  return { daftar: hapusId ? sesi.daftar.filter((tab) => tab.id !== hapusId) : sesi.daftar, aktifId: id };
}

export function hapusTabLain(sesi, id) {
  if (id === sesi.aktifId || !sesi.daftar.some((tab) => tab.id === id)) return sesi;
  return { ...sesi, daftar: sesi.daftar.filter((tab) => tab.id !== id) };
}
