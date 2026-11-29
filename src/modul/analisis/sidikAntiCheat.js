/**
 * Anti-cheat — sinyal SIDIK ALAT BANTU LIVE (overlay saran langkah).
 *
 * Skor kecurigaan inti (`skorAntiCheat.js`) menjawab "seberapa cocok langkah
 * pemain dengan engine". Sinyal ini menjawab pertanyaan berbeda dan lebih
 * spesifik: "apakah pola MAIN-nya cocok dengan pemakaian alat overlay yang
 * menyodorkan panah langkah saat partai berjalan" — misalnya ekstensi Titan
 * Chess di chess.com. Keduanya saling melengkapi, bukan saling menggantikan.
 *
 * ==== MENGAPA OVERLAY MENINGGALKAN SIDIK ====
 *
 * Alat overlay semacam itu bekerja begini (dari kode publik Titan Chess):
 *  1. mereka MEMBACA DOM papan lalu menyusun FEN sendiri,
 *  2. menjalankan Stockfish WASM lokal dengan batas `go depth X movetime Y`,
 *  3. menggambar panah `bestmove` ke papan,
 *  4. hanya menganalisis saat giliran kita, dengan opsi "queue" yang
 *     menganalisis lebih dulu saat lawan berpikir.
 *
 * Akibatnya — dan ini tidak bergantung pada versi engine, Elo, atau tema
 * tampilannya:
 *
 *  a. JAM YANG NYARIS SERAGAM. Panah baru muncul setelah Stockfish selesai,
 *     dan alat memakai `movetime` tetap. Waktu pikir pemakai jadi menggerombol
 *     di satu nilai (di Titan: 3 dtk untuk level tertinggi; 5/6/8/10 dtk untuk
 *     level lain). Jam manusia menyebar jauh lebih lebar: lama di posisi sulit,
 *     cepat di posisi mudah. Inilah sinyal utamanya.
 *  b. PILIHAN SELALU PERINGKAT-1. Panah yang ditampilkan adalah `bestmove`,
 *     jadi langkah yang diikuti selalu kandidat peringkat pertama — termasuk
 *     di posisi sulit tempat manusia biasanya menyimpang. Kecocokan yang TIDAK
 *     menurun di posisi sulit adalah sidik paling khas.
 *  c. LANGKAH INSTAN YANG SEMPURNA. Mode queue menganalisis saat lawan
 *     berpikir, sehingga langkah terbaik bisa dimainkan dalam hitungan detik —
 *     pola "cepat DAN sempurna" yang mahal bagi manusia.
 *
 * ==== BATAS KEMAMPUAN (WAJIB DIBACA SEBELUM MEMAKAI) ====
 *
 * PGN tidak pernah memuat "apakah ada ekstensi terpasang": alat itu menyuntik
 * ke tampilan, bukan ke notasi. Karena itu modul ini TIDAK membuktikan apa
 * pun; ia hanya menandai pola statistik yang konsisten dengan bantuan live.
 * Pola serupa bisa muncul pada pemain jujur: premove/teori hafalan, kontrol
 * waktu pendek dengan gerakan cepat, partai melawan lawan lemah, atau sampel
 * yang sedikit. Setiap keluaran WAJIB disertai sanggahan dan ditinjau manusia
 * dengan bukti lain (rekaman layar, pemeriksaan perangkat, laporan platform).
 * Bukan bukti, bukan tuduhan, bukan dasar tunggal keputusan turnamen.
 *
 * Fungsi di sini MURNI: tanpa React/DOM/engine/penyimpanan, dan tidak
 * mengubah skor kecurigaan inti maupun ambangnya.
 */
import {
  AMBANG,
  LEVEL_SEMENTARA,
  ketajamanKandidat,
  peringkatLangkahDalam,
  statistikWaktu,
  waktuBerpikir,
} from "./antiCheatDasar.js";
// Pemetaan skor 0–100 → level memakai DEFINISI TUNGGAL modul bersama, bukan
// salinan kedua yang bisa menyimpang dari skor inti.
import { tingkatDariSkor } from "./antiCheatKalibrasi.js";
import { langkahTerpaksa } from "./evaluasi.js";

/**
 * Tingkat keluaran memakai kosakata yang SAMA dengan skor inti
 * (`rendah`/`sedang`/`tinggi`/`sementara` + `tidakAda`) supaya kartu UI dan
 * pemetaan warna `analisa.antiCheat.level.*` bisa dipakai ulang apa adanya.
 * `sementara` = sampel/sinyal belum cukup untuk menyimpulkan.
 */
export const SIDIK_TIDAK_ADA = "tidakAda";

/**
 * Ambang sidik. Angka-angka ini HEURISTIK AWAL, bukan hasil kalibrasi pada
 * korpus berlabel — sama seperti ambang inti. `jedaKhasAlat` sengaja ditulis
 * sebagai daftar supaya terbaca "ini angka konfigurasi alat, bukan hukum
 * alam": Titan memakai `movetime` 3000/5000/6000/8000/10000 ms tergantung
 * level. Sinyal utamanya tetap `konsistensiWaktu` dan `puncakJeda`, yang tidak
 * bergantung pada daftar itu sehingga alat lain dengan `movetime` berbeda
 * tetap tertangkap.
 */
export const AMBANG_SIDIK = Object.freeze({
  /** Di bawah ini dihitung "langkah instan" (detik). */
  instan: 1.0,
  /** Lebar jendela "di sekitar jeda khas" (detik). */
  lebarJedaKhas: 0.75,
  /** Titik tengah `movetime` alat overlay yang dikenal (detik). */
  jedaKhasAlat: Object.freeze([3, 5, 6, 8, 10]),
  /** Lebar keranjang histogram jeda (detik). */
  keranjangJeda: 0.5,
  /**
   * Koefisien variasi waktu pikir (deviasi baku / rata-rata). Jam yang datar —
   * `movetime` tetap ditambah reaksi manusia yang stabil — bernilai rendah.
   * `statistikWaktu` di lapisan dasar menyebut ≥ `variasiWaktuAcuan` (0,75)
   * sebagai "tidak konsisten"; di sini ambangnya jauh lebih ketat karena sidik
   * ini mencari jam yang NYARIS SERAGAM, bukan sekadar rapi.
   */
  variasiRendah: 0.12,
  variasiTinggi: 0.42,
  /** Porsi langkah "dekat jeda khas" — makin tinggi makin mencurigakan. */
  porsiKhasRendah: 0.3,
  porsiKhasTinggi: 0.7,
  /** Porsi satu keranjang jeda terbesar — jejak `movetime` tetap. */
  puncakRendah: 0.2,
  puncakTinggi: 0.45,
  /** Kecocokan peringkat-1 keseluruhan — manusia jarang melampaui ini. */
  top1Rendah: 0.6,
  top1Tinggi: 0.95,
  /**
   * Selisih kecocokan (posisi sulit − posisi mudah). Manusia NEGATIF karena
   * posisi sulit adalah tempat mereka menyimpang; alat overlay mendekati nol
   * atau positif.
   */
  rasioSulitRendah: -0.25,
  rasioSulitTinggi: 0,
  /** Porsi langkah instan-berperingkat-1 di posisi sulit (mode queue). */
  instanRendah: 0.02,
  instanTinggi: 0.15,
  /** Bobot tiap sinyal 0–1; dinormalkan ulang bila ada sinyal null. */
  bobot: Object.freeze({
    konsistensiWaktu: 0.3,
    puncakJeda: 0.15,
    jedaKhas: 0.15,
    top1: 0.2,
    tanpaPenurunanSulit: 0.25,
    instanSulit: 0.1,
  }),
  /**
   * Penyusutan sampel: n / (n + angka). Kebijakan sama dengan skor inti, tetapi
   * konstantanya lebih kecil karena sidik ini menilai ~separuh langkah satu
   * partai (hanya warna tersangka): satu partai 40 langkah bernilai ~0,83,
   * sedangkan partai 10 langkah baru ~0,55 — tetap tidak bisa "tinggi".
   */
  penyusutanLangkah: 8,
  /** Sampel minimum sebelum level kategoris boleh keluar. */
  langkahMinimum: 20,
  /** Sinyal sah minimum; di bawah ini level `sementara`. */
  sinyalMinimum: 2,
  /**
   * Batas bawah level `sedang`/`tinggi` pada skor 0–100. Sengaja SAMA dengan
   * `AMBANG` skor inti dan dipakai lewat `tingkatDariSkor` (satu definisi
   * pemetaan level di modul ini); tes menjaga keduanya tidak menyimpang.
   */
  sedang: 35,
  tinggi: 70,
  /** Jumlah maksimum jejak bukti untuk ditinjau manusia. */
  jejakMaksimum: 12,
});

/* ------------------------------------------------------------------ dasar */

/**
 * Apakah entri langkah ini layak dinilai — aturan yang sama dengan skor inti:
 * langkah paksa dan langkah buku dikeluarkan karena keduanya tidak
 * mencerminkan keputusan pemain (dan karena itu tidak boleh menjadi bukti).
 */
function layakDinilai(move, warna) {
  return warna !== null && Boolean(move?.san) && !langkahTerpaksa(move) && move?.moveRating !== "book";
}

/**
 * Kumpulkan bahan mentah per langkah: waktu pikir, peringkat kandidat, dan
 * ketajaman posisi. `kandidat` posisi yang DIHADAPI pemain disimpan pada entri
 * SEBELUM langkah (`moves[i - 1]`), mengikuti konvensi `skorAntiCheat.js`.
 */
function kumpulLangkah(moves, hanyaWarna = null) {
  const daftar = Array.isArray(moves) ? moves : [];
  const langkah = [];
  for (let i = 1; i < daftar.length; i++) {
    const move = daftar[i];
    const warna = i % 2 === 1 ? "w" : "b";
    // Satu partai berisi DUA pemain. Sinyal ini milik satu orang, jadi bila
    // warna tersangka diketahui, langkah lawan tidak boleh ikut menjadi bukti.
    if (hanyaWarna && warna !== hanyaWarna) continue;
    if (!layakDinilai(move, warna)) continue;
    const kandidat = daftar[i - 1]?.kandidat;
    langkah.push({
      indeks: i,
      nomor: Math.ceil(i / 2),
      warna,
      san: String(move.san ?? ""),
      uci: move.uci ?? null,
      detik: waktuBerpikir(daftar, i, warna),
      peringkat: peringkatLangkahDalam(move.uci, kandidat),
      tajam: ketajamanKandidat(kandidat),
    });
  }
  return langkah;
}

/** Porsi `pembilang/penyebut`, `null` bila penyebut nol/tidak sah. */
function porsi(pembilang, penyebut) {
  return Number.isFinite(pembilang) && Number.isFinite(penyebut) && penyebut > 0 ? pembilang / penyebut : null;
}

/** Normalisasi linear 0–1 antara dua ambang, `null` bila nilai tidak ada. */
function normalisasi(nilai, rendah, tinggi) {
  if (!Number.isFinite(nilai) || !Number.isFinite(rendah) || !Number.isFinite(tinggi) || tinggi === rendah) return null;
  return Math.min(1, Math.max(0, (nilai - rendah) / (tinggi - rendah)));
}

/**
 * Koefisien variasi dari jumlah mentah (n, Σx, Σx²) — BENTUK YANG BISA
 * DIJUMLAH antarpartai. Rata-rata persentase per partai salah di sini: partai
 * 10 langkah tidak boleh berbobot sama dengan partai 60 langkah.
 * `null` bila sampel terlalu kecil, rata-rata nol, atau angkanya rusak.
 */
function variasiDariJumlah(n, jumlah, jumlahKuadrat) {
  if (!Number.isFinite(n) || n < 8 || !Number.isFinite(jumlah) || !Number.isFinite(jumlahKuadrat)) return null;
  const rata = jumlah / n;
  if (!(rata > 0)) return null;
  const varian = Math.max(0, jumlahKuadrat / n - rata * rata);
  return Math.sqrt(varian) / rata;
}

/** Komponen 0–1 untuk jam yang nyaris seragam (variasi rendah = komponen tinggi). */
function komponenKonsistensi(variasi) {
  const naik = normalisasi(variasi, AMBANG_SIDIK.variasiRendah, AMBANG_SIDIK.variasiTinggi);
  return naik === null ? null : 1 - naik;
}

/* ------------------------------------------------------------------ sinyal */

/**
 * Sinyal A — JAM MESIN. Mengukur dari jam PGN:
 *  - `variasi`: koefisien variasi waktu pikir (makin kecil makin seragam);
 *  - `konsistensi`: 0–1 dari `statistikWaktu` lapisan dasar (1 = seragam);
 *  - `porsiKhas`: porsi langkah dalam `lebarJedaKhas` detik dari salah satu
 *    `jedaKhasAlat`;
 *  - `puncak`: porsi keranjang jeda terbesar (histogram `keranjangJeda`) —
 *    jejak `movetime` tetap TANPA bergantung pada daftar angka di atas.
 * Juga menyertakan jumlah mentah (`n`, `jumlah`, `jumlahKuadrat`) untuk
 * agregasi antarpatai. `null` bila jam tidak tersedia pada sampel memadai.
 */
export function deteksiJedaKhas(langkah, { jedaKhas = AMBANG_SIDIK.jedaKhasAlat } = {}) {
  const bersih = (Array.isArray(langkah) ? langkah : []).filter((l) => Number.isFinite(l?.detik) && l.detik >= 0);
  const kosong = {
    sampel: bersih.length,
    variasi: null,
    konsistensi: null,
    porsiKhas: null,
    puncak: null,
    modus: null,
    keranjang: [],
    jumlah: null,
    jumlahKuadrat: null,
  };
  if (bersih.length < AMBANG_SIDIK.langkahMinimum) return kosong;

  const dekat = bersih.filter((l) => jedaKhas.some((j) => Math.abs(l.detik - j) <= AMBANG_SIDIK.lebarJedaKhas)).length;
  const peta = new Map();
  for (const l of bersih) {
    const kunci = Math.round(l.detik / AMBANG_SIDIK.keranjangJeda) * AMBANG_SIDIK.keranjangJeda;
    peta.set(kunci, (peta.get(kunci) ?? 0) + 1);
  }
  const keranjang = [...peta.entries()]
    .map(([detik, jumlah]) => ({ detik, jumlah, porsi: jumlah / bersih.length }))
    .sort((a, b) => b.jumlah - a.jumlah || a.detik - b.detik);

  const detik = bersih.map((l) => l.detik);
  // `statistikWaktu` milik lapisan dasar: satu definisi untuk "jam seragam".
  // Ia sendiri menolak sampel < SAMPEL_WAKTU_MINIMUM atau jam yang semuanya
  // nol, sehingga premove/clock bulat tidak menyamar sebagai konsistensi.
  const waktu = statistikWaktu(detik);
  const jumlah = detik.reduce((acc, cur) => acc + cur, 0);
  const jumlahKuadrat = detik.reduce((acc, cur) => acc + cur * cur, 0);

  return {
    sampel: bersih.length,
    variasi: variasiDariJumlah(bersih.length, jumlah, jumlahKuadrat),
    konsistensi: waktu?.konsistensi ?? null,
    porsiKhas: porsi(dekat, bersih.length),
    puncak: keranjang[0]?.porsi ?? null,
    modus: keranjang[0]?.detik ?? null,
    keranjang,
    jumlah,
    jumlahKuadrat,
  };
}

/**
 * Sinyal B — KECOCOKAN TIDAK MENURUN DI POSISI SULIT.
 *
 * Posisi digolongkan memakai `ketajamanKandidat` yang sama dengan skor inti:
 * ≤ `AMBANG.kandidatSulit` = sulit, ≥ `AMBANG.kandidatMudah` = mudah. Yang
 * diukur adalah porsi langkah peringkat-1 pada masing-masing keranjang.
 * `selisih` = kecocokan sulit − mudah. Manusia: negatif. Alat overlay: ≈ 0.
 */
export function deteksiPemilihanSulit(langkah) {
  const berperingkat = (Array.isArray(langkah) ? langkah : []).filter((l) => Number.isFinite(l?.peringkat));
  const cocok = (daftar) => daftar.filter((l) => l.peringkat === 1).length;
  const sulit = berperingkat.filter((l) => Number.isFinite(l.tajam) && l.tajam <= AMBANG.kandidatSulit);
  const mudah = berperingkat.filter((l) => Number.isFinite(l.tajam) && l.tajam >= AMBANG.kandidatMudah);
  const kecocokanSulit = porsi(cocok(sulit), sulit.length);
  const kecocokanMudah = porsi(cocok(mudah), mudah.length);
  return {
    sampel: berperingkat.length,
    sampelSulit: sulit.length,
    sampelMudah: mudah.length,
    top1: porsi(cocok(berperingkat), berperingkat.length),
    kecocokanSulit,
    kecocokanMudah,
    selisih:
      kecocokanSulit !== null && kecocokanMudah !== null ? kecocokanSulit - kecocokanMudah : null,
  };
}

/**
 * Sinyal C — LANGKAH INSTAN YANG SEMPURNA DI POSISI SULIT.
 *
 * Meniru efek mode queue: jawaban sudah tersedia sebelum giliran tiba,
 * sehingga langkah terbaik dimainkan dalam ≤ `AMBANG_SIDIK.instan` detik.
 * Syarat "posisi sulit" dipakai supaya premove/teori hafalan pada posisi
 * jelas tidak ikut terhitung. Langkah instan yang BUKAN peringkat-1 justru
 * bukti kebalikan (premove manusia yang keliru) dan disimpan hanya sebagai
 * pembanding (`porsiLain`), bukan sinyal.
 */
export function deteksiLangkahInstan(langkah) {
  const bersih = (Array.isArray(langkah) ? langkah : []).filter((l) => Number.isFinite(l?.detik));
  const sulit = bersih.filter((l) => Number.isFinite(l?.tajam) && l.tajam <= AMBANG.kandidatSulit);
  const instan = sulit.filter((l) => l.detik <= AMBANG_SIDIK.instan);
  const instanSulit = instan.filter((l) => l.peringkat === 1);
  return {
    sampel: bersih.length,
    sampelSulit: sulit.length,
    jumlah: instanSulit.length,
    porsi: porsi(instanSulit.length, sulit.length),
    porsiLain: porsi(instan.filter((l) => l.peringkat !== 1).length, sulit.length),
    contoh: instanSulit.slice(0, 5),
  };
}

/**
 * Susun daftar sinyal 0–1 dari metrik mentah. Satu tempat untuk aturan
 * "nilai ini dihitung sebagai sinyal atau tidak", dipakai per partai maupun
 * agregat supaya keduanya tidak bisa menyimpang.
 */
function susunSinyal({ variasi, porsiKhas, puncak, top1, selisih, porsiInstan }) {
  /*
   * `tanpaPenurunanSulit` hanya bermakna bila langkahnya MEMANG sering
   * peringkat-1. Pemain lemah yang selalu memilih peringkat-2 juga punya
   * selisih 0 — itu bukan bukti bantuan, jadi sinyalnya dimatikan (null)
   * ketika kecocokan peringkat-1 di bawah ambang dasar. Ini menjaga agar
   * pemain jujur yang lemah tidak ikut tertandai.
   */
  const selisihSah =
    selisih !== null && Number.isFinite(top1) && top1 >= AMBANG_SIDIK.top1Rendah ? selisih : null;
  return [
    {
      kunci: "konsistensiWaktu",
      nilai: variasi,
      ambang: [AMBANG_SIDIK.variasiRendah, AMBANG_SIDIK.variasiTinggi],
      komponen: komponenKonsistensi(variasi),
    },
    {
      kunci: "puncakJeda",
      nilai: puncak,
      ambang: [AMBANG_SIDIK.puncakRendah, AMBANG_SIDIK.puncakTinggi],
      komponen: normalisasi(puncak, AMBANG_SIDIK.puncakRendah, AMBANG_SIDIK.puncakTinggi),
    },
    {
      kunci: "jedaKhas",
      nilai: porsiKhas,
      ambang: [AMBANG_SIDIK.porsiKhasRendah, AMBANG_SIDIK.porsiKhasTinggi],
      komponen: normalisasi(porsiKhas, AMBANG_SIDIK.porsiKhasRendah, AMBANG_SIDIK.porsiKhasTinggi),
    },
    {
      kunci: "top1",
      nilai: top1,
      ambang: [AMBANG_SIDIK.top1Rendah, AMBANG_SIDIK.top1Tinggi],
      komponen: normalisasi(top1, AMBANG_SIDIK.top1Rendah, AMBANG_SIDIK.top1Tinggi),
    },
    {
      kunci: "tanpaPenurunanSulit",
      nilai: selisihSah,
      ambang: [AMBANG_SIDIK.rasioSulitRendah, AMBANG_SIDIK.rasioSulitTinggi],
      komponen: normalisasi(selisihSah, AMBANG_SIDIK.rasioSulitRendah, AMBANG_SIDIK.rasioSulitTinggi),
    },
    {
      kunci: "instanSulit",
      nilai: porsiInstan,
      ambang: [AMBANG_SIDIK.instanRendah, AMBANG_SIDIK.instanTinggi],
      komponen: normalisasi(porsiInstan, AMBANG_SIDIK.instanRendah, AMBANG_SIDIK.instanTinggi),
    },
  ];
}

/**
 * Skor gabungan 0–100: bobot yang tersedia dinormalkan ulang (metrik `null`
 * tidak dihitung), lalu dikalikan penyusutan sampel `n / (n + 12)` — dua puluh
 * langkah sempurna lebih lemah buktinya daripada delapan puluh.
 */
function skorDariSinyal(sinyal, sampel) {
  let bobotTerpakai = 0;
  let jumlahBerbobot = 0;
  for (const s of sinyal) {
    if (s.komponen === null) continue;
    bobotTerpakai += AMBANG_SIDIK.bobot[s.kunci];
    jumlahBerbobot += AMBANG_SIDIK.bobot[s.kunci] * s.komponen;
  }
  if (!bobotTerpakai) return null;
  const susut = sampel > 0 ? sampel / (sampel + AMBANG_SIDIK.penyusutanLangkah) : 0;
  return Math.round((jumlahBerbobot / bobotTerpakai) * susut * 100);
}

const POLA_AMBANG = 0.5;

/** Kunci sinyal yang menyala (komponen ≥ 0,5) — bahan tampilan dan laporan. */
function polaDariSinyal(sinyal) {
  return sinyal.filter((s) => s.komponen !== null && s.komponen >= POLA_AMBANG).map((s) => s.kunci);
}

/**
 * Gabungkan sinyal menjadi sidik alat bantu untuk SATU partai.
 *
 * @param {object[]} moves array `moves` hasil `parsePGN()` (pola yang sama
 *   dengan `hitungSkorKecurigaan`).
 * @param {{warna?: "w"|"b"|null, batasJejak?: number}} [opsi] `warna` membatasi
 *   penilaian ke satu pemain; `null` (bawaan) menilai kedua sisi. Pemanggil
 *   yang tahu warna tersangka WAJIB mengisinya.
 * @returns {{level: string, skorSidik: number|null, sinyal: object[], pola: string[],
 *   metrik: object, jejak: object[], sampelLangkah: number, catatan: string[]}}
 *   `level` memakai kosakata skor inti; `pola` berisi kunci sidik yang menyala
 *   (mis. `"konsistensiWaktu"`, `"tanpaPenurunanSulit"`, `"instanSulit"`);
 *   `jejak` adalah daftar langkah paling indikatif untuk ditinjau manusia.
 */
export function hitungSidikAlatBantu(moves, { batasJejak = AMBANG_SIDIK.jejakMaksimum, warna = null } = {}) {
  const langkah = kumpulLangkah(moves, warna === "w" || warna === "b" ? warna : null);
  const jeda = deteksiJedaKhas(langkah);
  const pilihan = deteksiPemilihanSulit(langkah);
  const instan = deteksiLangkahInstan(langkah);

  const sinyal = susunSinyal({
    variasi: jeda.variasi,
    porsiKhas: jeda.porsiKhas,
    puncak: jeda.puncak,
    top1: pilihan.top1,
    selisih: pilihan.selisih,
    porsiInstan: instan.porsi,
  });
  const sinyalAktif = sinyal.filter((s) => s.komponen !== null);
  const sampel = langkah.length;
  const skorSidik = skorDariSinyal(sinyal, sampel);

  const catatan = [];
  if (!sampel) catatan.push("tanpaLangkah");
  else if (sampel < AMBANG_SIDIK.langkahMinimum) catatan.push("sampelKecil");
  if (jeda.variasi === null) catatan.push("tanpaJam");
  if (pilihan.sampel === 0) catatan.push("tanpaKandidat");
  if (pilihan.selisih === null) catatan.push("tanpaKeranjangSulitMudah");
  if (sinyalAktif.length < AMBANG_SIDIK.sinyalMinimum) catatan.push("cakupanTerbatas");

  let level = SIDIK_TIDAK_ADA;
  if (sampel > 0 && skorSidik !== null) {
    level = sinyalAktif.length < AMBANG_SIDIK.sinyalMinimum ? LEVEL_SEMENTARA : tingkatDariSkor(skorSidik);
  }

  // Jejak bukti: langkah yang paling "menunjuk" alat — instan-sempurna di
  // posisi sulit lebih dulu, lalu langkah sulit berperingkat-1 (yang paling
  // cepat), lalu langkah tepat di keranjang waktu tersering.
  const jejak = [];
  const tambah = (l, alasan) => {
    if (!l || jejak.some((j) => j.indeks === l.indeks)) return;
    jejak.push({
      indeks: l.indeks,
      nomor: l.nomor,
      warna: l.warna,
      san: l.san,
      detik: Number.isFinite(l.detik) ? Math.round(l.detik * 10) / 10 : null,
      peringkat: Number.isFinite(l.peringkat) ? l.peringkat : null,
      tajam: Number.isFinite(l.tajam) ? l.tajam : null,
      alasan,
    });
  };
  for (const l of instan.contoh) tambah(l, "instanSempurna");
  const sulitTop1 = langkah
    .filter((l) => l.peringkat === 1 && Number.isFinite(l.tajam) && l.tajam <= AMBANG.kandidatSulit)
    .sort((a, b) => (a.detik ?? Infinity) - (b.detik ?? Infinity));
  for (const l of sulitTop1) tambah(l, "sulitPeringkat1");
  const diModus = langkah
    .filter((l) => Number.isFinite(l.detik) && Number.isFinite(jeda.modus) && Math.abs(l.detik - jeda.modus) <= AMBANG_SIDIK.keranjangJeda)
    .sort((a, b) => (b.peringkat === 1 ? 1 : 0) - (a.peringkat === 1 ? 1 : 0));
  for (const l of diModus) tambah(l, "jedaModus");

  return {
    level,
    skorSidik,
    sinyal,
    pola: polaDariSinyal(sinyal),
    metrik: {
      jumlahLangkah: sampel,
      jeda: {
        sampel: jeda.sampel,
        variasi: jeda.variasi,
        konsistensi: jeda.konsistensi,
        porsiKhas: jeda.porsiKhas,
        puncak: jeda.puncak,
        modus: jeda.modus,
        jumlah: jeda.jumlah,
        jumlahKuadrat: jeda.jumlahKuadrat,
      },
      pilihan,
      instan: { sampelSulit: instan.sampelSulit, jumlah: instan.jumlah, porsi: instan.porsi },
      sinyalAktif: sinyalAktif.length,
    },
    jejak: jejak.slice(0, batasJejak),
    sampelLangkah: sampel,
    catatan,
  };
}

/**
 * Gabungkan sidik beberapa partai milik satu pemain.
 *
 * Semua besaran dijumlahkan dari angka mentah (Σx, Σx², pembilang/penyebut),
 * bukan dirata-ratakan dari persentase per partai: satu partai 10 langkah
 * tidak boleh berbobot sama dengan partai 60 langkah.
 *
 * @param {object[]} daftar tiap entri `{ id, timestamp, timeClass, warna, url,
 *   sidik }`; bila `sidik` tidak ada, entri dengan `moves` dihitung di sini.
 * @returns {{level: string, skorSidik: number|null, sinyal: object[], pola: string[],
 *   metrik: object, jejak: object[], jumlahPartai: number, jumlahLangkah: number,
 *   catatan: string[]}} level `tidakAda` bila partai/langkah belum cukup.
 */
export function agregatSidikAlatBantu(daftar) {
  const partai = (Array.isArray(daftar) ? daftar : []).filter(Boolean);
  const hasil = partai.map((p) => ({ ...p, sidik: p.sidik ?? hitungSidikAlatBantu(p.moves) }));
  const dinilai = hasil.filter((p) => Number.isFinite(p?.sidik?.sampelLangkah) && p.sidik.sampelLangkah > 0);

  let jumlahLangkah = 0;
  let nJeda = 0;
  let nKhas = 0;
  let nPuncak = 0;
  let nPuncakSampel = 0;
  let xJeda = 0;
  let x2Jeda = 0;
  let nPeringkat = 0;
  let nTop1 = 0;
  let nSulit = 0;
  let nSulitTop1 = 0;
  let nMudah = 0;
  let nMudahTop1 = 0;
  let nInstanSulit = 0;
  let nInstan = 0;
  const jejak = [];

  for (const p of dinilai) {
    const s = p.sidik;
    const m = s.metrik ?? {};
    const jeda = m.jeda ?? {};
    jumlahLangkah += s.sampelLangkah;
    if (Number.isFinite(jeda.sampel) && jeda.sampel > 0) {
      if (Number.isFinite(jeda.porsiKhas) && Number.isFinite(jeda.jumlah) && Number.isFinite(jeda.jumlahKuadrat)) {
        nJeda += jeda.sampel;
        nKhas += Math.round(jeda.porsiKhas * jeda.sampel);
        xJeda += jeda.jumlah;
        x2Jeda += jeda.jumlahKuadrat;
      }
      if (Number.isFinite(jeda.puncak)) {
        nPuncakSampel += jeda.sampel;
        nPuncak += Math.round(jeda.puncak * jeda.sampel);
      }
    }
    const pilihan = m.pilihan ?? {};
    if (Number.isFinite(pilihan.sampel) && pilihan.sampel > 0 && Number.isFinite(pilihan.top1)) {
      nPeringkat += pilihan.sampel;
      nTop1 += Math.round(pilihan.top1 * pilihan.sampel);
    }
    if (Number.isFinite(pilihan.sampelSulit) && pilihan.sampelSulit > 0 && Number.isFinite(pilihan.kecocokanSulit)) {
      nSulit += pilihan.sampelSulit;
      nSulitTop1 += Math.round(pilihan.kecocokanSulit * pilihan.sampelSulit);
    }
    if (Number.isFinite(pilihan.sampelMudah) && pilihan.sampelMudah > 0 && Number.isFinite(pilihan.kecocokanMudah)) {
      nMudah += pilihan.sampelMudah;
      nMudahTop1 += Math.round(pilihan.kecocokanMudah * pilihan.sampelMudah);
    }
    const instan = m.instan ?? {};
    if (Number.isFinite(instan.sampelSulit) && instan.sampelSulit > 0 && Number.isFinite(instan.porsi)) {
      nInstan += instan.sampelSulit;
      nInstanSulit += Math.round(instan.porsi * instan.sampelSulit);
    }
    for (const j of s.jejak ?? []) {
      if (jejak.length >= AMBANG_SIDIK.jejakMaksimum) break;
      jejak.push({ ...j, partaiId: p.id ?? null, timestamp: p.timestamp ?? null });
    }
  }

  const variasi = variasiDariJumlah(nJeda, xJeda, x2Jeda);
  const porsiKhas = porsi(nKhas, nJeda);
  const puncak = porsi(nPuncak, nPuncakSampel);
  const top1 = porsi(nTop1, nPeringkat);
  const kecocokanSulit = porsi(nSulitTop1, nSulit);
  const kecocokanMudah = porsi(nMudahTop1, nMudah);
  const selisih =
    kecocokanSulit !== null && kecocokanMudah !== null ? kecocokanSulit - kecocokanMudah : null;
  const porsiInstan = porsi(nInstanSulit, nInstan);

  const sinyal = susunSinyal({ variasi, porsiKhas, puncak, top1, selisih, porsiInstan });
  const sinyalAktif = sinyal.filter((s) => s.komponen !== null);
  const skorSidik = skorDariSinyal(sinyal, jumlahLangkah);

  const catatan = [];
  if (hasil.length < 3) catatan.push("partaiKurang");
  if (jumlahLangkah < AMBANG_SIDIK.langkahMinimum * 2) catatan.push("sampelKecil");
  if (variasi === null) catatan.push("tanpaJam");
  if (nPeringkat === 0) catatan.push("tanpaKandidat");
  if (nSulit === 0 || nMudah === 0) catatan.push("tanpaKeranjangSulitMudah");
  if (sinyalAktif.length < AMBANG_SIDIK.sinyalMinimum) catatan.push("cakupanTerbatas");

  let level = SIDIK_TIDAK_ADA;
  if (dinilai.length > 0 && skorSidik !== null) {
    level =
      hasil.length < 3 || sinyalAktif.length < AMBANG_SIDIK.sinyalMinimum
        ? LEVEL_SEMENTARA
        : tingkatDariSkor(skorSidik);
  }

  return {
    level,
    skorSidik,
    sinyal,
    pola: polaDariSinyal(sinyal),
    metrik: {
      jumlahLangkah,
      partaiDinilai: dinilai.length,
      jeda: { sampel: nJeda, variasi, porsiKhas, puncak },
      pilihan: { sampel: nPeringkat, top1, kecocokanSulit, kecocokanMudah, selisih },
      instan: { sampelSulit: nInstan, jumlah: nInstanSulit, porsi: porsiInstan },
      sinyalAktif: sinyalAktif.length,
    },
    jejak: jejak.slice(0, AMBANG_SIDIK.jejakMaksimum),
    jumlahPartai: hasil.length,
    jumlahLangkah,
    catatan,
  };
}
