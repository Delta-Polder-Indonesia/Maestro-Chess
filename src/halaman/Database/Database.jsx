/*
 * Layar "Basis Data Permainan" (Database) — arsitektur terinspirasi
 * dari sistem manajemen database en-croissant (https://github.com/franciscoBSalgueiro/en-croissant).
 *
 * Menggunakan SVG icons konsisten tanpa emoji, tipografi terstruktur,
 * dan integrasi langsung ke IndexedDB peramban.
 */
import Notifikasi from "../../components/ui/Notifikasi.jsx";
import { PanelLayar } from "../../components/ui/index.js";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { StatusPemulihan } from "../../components/koleksi/index.js";

import { Back, IkonJelajahi } from "../../components/svg/index.js";
import { TooltipLabel } from "../../components/ui/tooltip.jsx";
import { useI18n } from "../../lib/i18n.jsx";
import { salinTeks } from "../../lib/clipboard.js";
import { ambilDaftarPartai, ambilPartai, ambilSemuaKoleksi, bacaRevisiBasis, bersihkanBasisData, eksporPgnKoleksi, hapusKoleksi, hapusPartai, hitungStatistikBasisData, hitungStatistikKoleksiRingan, langgananRevisi, pastikanKoleksi } from "../../modul/koleksi/database.js";
import { cobaBacaDaftarAkun } from "../../modul/koleksi/index.js";
import { adalahKoleksiLaporan } from "../../modul/berkas/kelompok.js";
import { BARIS_PER_HALAMAN } from "./komponen/formatDatabase.js";
import ToolbarTabel from "./komponen/toolbarTabel.jsx";
import KolomKoleksi from "./komponen/kolomKoleksi.jsx";
import PanelRingkasanDatabase from "./komponen/panelRingkasanDatabase.jsx";
import ToolbarJelajahi from "./komponen/ToolbarJelajahi.jsx";
import PanelTabelData from "./komponen/panelTabelData.jsx";
import DialogDatabase from "./komponen/dialogDatabase.jsx";

/*
 * Cache sesi ringkasan Database: daftar koleksi + statistik seluruh basis +
 * statistik per koleksi. Disimpan bersama `revisi` basis data — setiap tulis
 * (unduh akun di menu Akun, impor, hapus, gabung, bersihkan) menaikkan revisi,
 * jadi cache ini otomatis basi saat data benar-benar berubah. Membuka layar
 * ini lagi tanpa perubahan tidak perlu memindai ulang IndexedDB.
 */
let cacheRingkasan = null;

/*
 * Pilihan yang bertahan saat layar dilepas: mode panel kanan ("data"/"tabel")
 * dan tab tabel ("partai"/"pemain"/"event"). Layar di-unmount begitu pindah
 * menu (mis. ke Bermain), jadi disimpan di sini agar kembali ke Database
 * tetap menampilkan tabel yang sedang dibuka — bukan ringkasan awal.
 */
let modeTersimpan = "data";
let tampilanTersimpan = "partai";

/*
 * Cache rekap tab Pemain & Event — key = koleksiId ("" = semua koleksi),
 * value = { revisi, daftar }. Bertahan lintas buka-tutup layar dalam sesi
 * yang sama; revisi basis yang naik otomatis membuatnya basi.
 */
const rekapPemainCache = new Map();
const rekapEventCache = new Map();

/*
 * Cache sesi halaman terakhir tabel Partai: satu entri { kunci, revisi,
 * total, daftar } untuk kueri yang paling baru dijalankan. Kunci mencakup
 * koleksi + cari + filter + urut + halaman. Tabel Partai selalu di-refetch
 * setiap layar dibuka ulang; dengan cache ini kembali ke Database tidak lagi
 * menarik ulang data yang sudah pernah dilihat selama revisi basis masih sama.
 */
let cacheTabelPartai = null;

const apiVarian = () => import("../../modul/koleksi/repository/partaiVarian.js");
function namaVarian(variant, t) {
  const id = typeof variant === "string" ? variant : variant?.id;
  if (!id) return "";
  const kunci = `variants.v.${id}.name`;
  const nama = t(kunci);
  return nama && nama !== kunci ? nama : (variant?.name || variant?.engine || id);
}














/* ── Komponen Utama ────────────────────────────────────────────────── */

export default function LayarDatabase({
  onTutup,
  onAnalisa,
  onTinjauVarian,
  onBukaAkun,
  aktif = true,
}) {
  const { t, bahasa: locale } = useI18n();

  /* State */
  const [koleksiList, setKoleksiList] = useState([]);
  const [koleksiTerpilih, setKoleksiTerpilih] = useState("");
  const [cari, setCari] = useState("");
  const [cariKoleksi, setCariKoleksi] = useState("");
  const [filterHasil, setFilterHasil] = useState("");
  const [filterWaktu, setFilterWaktu] = useState("");
  const [urut, setUrut] = useState({ kolom: "tanggal", arah: "desc" });
  const [hal, setHal] = useState(1);
  // Tandai bahwa auto-pilih "koleksi pertama" sudah pernah berjalan. Dipakai
  // supaya pilihan sah "Semua Koleksi" (nilai "") tidak di-bypass lagi oleh
  // auto-pilih tiap daftar koleksi berubah.
  const otomatisPilihRef = useRef(false);

  const [daftarPartai, setDaftarPartai] = useState([]);
  const [totalPartai, setTotalPartai] = useState(0);
  const [stats, setStats] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [galatPartai, setGalatPartai] = useState(false);

  const [, setSalinSuksesId] = useState(null);
  const [notifikasi, setNotifikasi] = useState(null);
  const [galatKoleksi, setGalatKoleksi] = useState(false);
  const [galatMetadata, setGalatMetadata] = useState(false);
  const [galatDaftarAkun, setGalatDaftarAkun] = useState(false);
  const [ulangSinkronAkun, setUlangSinkronAkun] = useState(0);
  const [dialogEksporKosong, setDialogEksporKosong] = useState(false);
  const [dialogHapusPartai, setDialogHapusPartai] = useState(false);
  const [targetHapusPartai, setTargetHapusPartai] = useState(null);
  const [dialogHapusKoleksi, setDialogHapusKoleksi] = useState(null);
  const [dialogKosongkanSemua, setDialogKosongkanSemua] = useState(false);
  const [statusVarian, setStatusVarian] = useState(null);
  const [pratinjauVarian, setPratinjauVarian] = useState(null);
  const [memuatVarian, setMemuatVarian] = useState(false);
  const [mengimporVarian, setMengimporVarian] = useState(false);
  const [galatVarian, setGalatVarian] = useState(false);
  const aktivitasRef = useRef({ aktif, versi: 0 });
  if (aktivitasRef.current.aktif !== aktif) {
    aktivitasRef.current = { aktif, versi: aktivitasRef.current.versi + 1 };
  }
  const masihPadaKunjungan = (versi) => aktivitasRef.current.aktif && aktivitasRef.current.versi === versi;
  useEffect(() => {
    if (aktif) return;
    setNotifikasi(null);
    // Konten dialog di-portal ke luar panel yang disembunyikan.
    setDialogEksporKosong(false);
    setDialogHapusPartai(false);
    setTargetHapusPartai(null);
    setDialogHapusKoleksi(null);
    setDialogKosongkanSemua(false);
    setPratinjauVarian(null);
    setGalatVarian(false);
  }, [aktif]);

  useEffect(() => {
    if (!aktif) return undefined;
    const versi = aktivitasRef.current.versi;
    let hidup = true;
    void apiVarian().then((api) => api.statusMigrasiVarian()).then((status) => {
      if (hidup && masihPadaKunjungan(versi)) setStatusVarian(status);
    }).catch(() => {});
    return () => { hidup = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktif]);

  // Mode panel kanan: "data" (ringkasan + tools) atau "tabel" (browse/analisa).
  const [mode, setMode] = useState(modeTersimpan);
  // Revisi basis saat tabel ringkasan dirender agar ikut refetch setelah basis berubah.
  const revisiRingkasan = bacaRevisiBasis();
  // Statistik per koleksi (jumlah/pemain/event/ukuran) — di-cache di sini.
  const [statMap, setStatMap] = useState({});

  /* Tab tampilan mode tabel: "partai" (default) | "pemain" | "event". */
  const [tampilan, setTampilan] = useState(tampilanTersimpan);
  const [rekapPemain, setRekapPemain] = useState([]);
  const [rekapEvent, setRekapEvent] = useState([]);
  const [memuatPemain, setMemuatPemain] = useState(false);
  const [memuatEvent, setMemuatEvent] = useState(false);

  /* Simpan pilihan mode & tab agar bertahan saat layar dilepas lalu dibuka lagi. */
  useEffect(() => {
    modeTersimpan = mode;
  }, [mode]);
  useEffect(() => {
    tampilanTersimpan = tampilan;
  }, [tampilan]);

  /* Turunan */
  const totalHal = Math.max(1, Math.ceil(totalPartai / BARIS_PER_HALAMAN));
  const aktifHal = Math.min(hal, totalHal);
  const koleksi = koleksiList.find((k) => k.id === koleksiTerpilih) || null;
  // Koleksi yang tampil di kolom kiri, difilter oleh kotak pencarian koleksi.
  const daftarKoleksi = cariKoleksi
    ? koleksiList.filter((k) => (k.label || "").toLowerCase().includes(cariKoleksi.toLowerCase()))
    : koleksiList;

  // Penyaringan rekap Pemain & Event di memori (data sudah dimuat penuh):
  // kotak cari yang sama ikut menyaring kedua tab itu, tanpa tarik ulang.
  const cariBawah = cari.toLowerCase();
  const daftarPemainTampil = cariBawah
    ? rekapPemain.filter((e) => (e.nama || "").toLowerCase().includes(cariBawah))
    : rekapPemain;
  const daftarEventTampil = cariBawah
    ? rekapEvent.filter((e) => (e.nama || "").toLowerCase().includes(cariBawah))
    : rekapEvent;

  /* ── Pemuat Data ───────────────────────────────────────────────── */

  // Penjaga request basi: pemicu yang beruntun (ketikan kotak cari, ganti
  // koleksi, ganti layar) tidak boleh membuat hasil lama menimpa yang
  // lebih baru.
  const tokenPartai = useRef(0);
  const tokenMetadata = useRef(0);

  // Dialog Radix di-render ke <body> via Portal — di luar `.analisa-root`,
  // sehingga variabel tema Analisa tidak ikut dan kontennya tampil putih.
  // Portal konten dialog ke dalam akar tema supaya memakai warna gelap halaman.
  const wadahDialog = useMemo(
    () => document.querySelector?.(".analisa-root") || undefined,
    [],
  );

  // Penggabungan pembacaan ringkasan yang beruntun: bila pemuatan metadata
  // masih berjalan (mis. layar dibuka ulang saat scan pertama belum selesai),
  // panggilan kedua menunggu hasil yang sama — tidak memindai basis dua kali.
  const janjiRingkasan = useRef(null);

  async function muatMetadata() {
    const token = ++tokenMetadata.current;
    const revisi = bacaRevisiBasis();
    if (cacheRingkasan?.revisi === revisi) {
      if (token === tokenMetadata.current) {
        setKoleksiList(cacheRingkasan.koleksi);
        setStats(cacheRingkasan.stats);
        setStatMap(cacheRingkasan.statMap);
        setGalatMetadata(false);
      }
      return;
    }
    // Pembacaan yang sama sedang berjalan → ikut menunggu, jangan dobel.
    if (janjiRingkasan.current) {
      let gagal = false;
      try {
        await janjiRingkasan.current;
      } catch {
        gagal = true;
      }
      if (token === tokenMetadata.current) {
        if (cacheRingkasan?.revisi === bacaRevisiBasis()) {
          setKoleksiList(cacheRingkasan.koleksi);
          setStats(cacheRingkasan.stats);
          setStatMap(cacheRingkasan.statMap);
          setGalatMetadata(false);
        } else if (gagal) {
          setGalatMetadata(true);
        } else {
          // Revisi berubah selagi pembacaan bersama berjalan; hasilnya tidak
          // dapat memenuhi permintaan terbaru, jadi baca lagi revisi terkini.
          void muatMetadata();
        }
      }
      return;
    }
    const pekerjaan = (async () => {
      const [semuaKoleksi, st] = await Promise.all([
        ambilSemuaKoleksi(),
        hitungStatistikBasisData(),
      ]);
      // Statistik per koleksi (jumlah/pemain/event/ukuran) dihitung dari
      // metadata ringan (lihat hitungStatistikKoleksiRingan di basisData.js)
      // — versi lama membaca teks PGN penuh SETIAP koleksi, sehingga membuka
      // layar Database berulang kali menumpuk ribuan teks PGN di memori.
      // Dilakukan berurutan agar puncak memorinya kecil.
      /*
       * Layar ini khusus report analisa: koleksi akun Chess.com/Lichess.org dan
       * impor PGN (sama seperti acuannya, ChessClub `src/halaman/Analisa/
       * database/`). Koleksi penyimpanan tambahan yang sempat ditulis ke basis
       * data ini — riwayat main ("Main Catur" / "Play Bots") dan "Variants" —
       * disaring sebelum statistik apa pun dihitung; pemiliknya sekarang layar
       * File (lihat `src/modul/berkas/*`).
       */
      const laporan = semuaKoleksi.filter(adalahKoleksiLaporan);
      const map = {};
      for (const k of laporan) {
        map[k.id] = await hitungStatistikKoleksiRingan(k.id);
      }
      return { revisi, koleksi: laporan, stats: st, statMap: map };
    })();
    janjiRingkasan.current = pekerjaan;
    let ulang = false;
    try {
      const ringkasan = await pekerjaan;
      if (ringkasan.revisi !== bacaRevisiBasis()) {
        ulang = token === tokenMetadata.current;
      } else {
        cacheRingkasan = ringkasan;
        if (token === tokenMetadata.current) {
          setKoleksiList(ringkasan.koleksi);
          setStats(ringkasan.stats);
          setStatMap(ringkasan.statMap);
          setGalatMetadata(false);
        }
      }
    } catch {
      if (token === tokenMetadata.current) setGalatMetadata(true);
    } finally {
      janjiRingkasan.current = null;
    }
    if (ulang && token === tokenMetadata.current) void muatMetadata();
  }

  async function muatPartai(paksa = false) {
    const token = ++tokenPartai.current;
    const revisi = bacaRevisiBasis();
    const kunci = JSON.stringify([
      koleksiTerpilih,
      cariDebounce,
      filterHasil,
      filterWaktu,
      urut,
      hal,
    ]);
    // Koleksi pertama belum terpilih otomatis (daftar koleksi masih dimuat):
    // skip dulu — effect ini akan berjalan ulang setelah auto-pilih.
    // "Semua Koleksi" (nilai "") tetap dihormati setelah auto-pilih pernah jalan.
    if (!koleksiTerpilih && koleksiList.length > 0 && !otomatisPilihRef.current) return;
    const tersimpan = cacheTabelPartai;
    if (!paksa && tersimpan && tersimpan.kunci === kunci && tersimpan.revisi === revisi) {
      if (token === tokenPartai.current) {
        setDaftarPartai(tersimpan.daftar);
        setTotalPartai(tersimpan.total);
        setGalatPartai(false);
        setMemuat(false);
      }
      return;
    }
    setMemuat(true);
    setGalatPartai(false);
    try {
      let plat = "";
      let user = "";
      if (koleksiTerpilih) {
        const [p, ...rest] = koleksiTerpilih.split(":");
        plat = p;
        user = rest.join(":");
      }

      const hasil = await ambilDaftarPartai({
        koleksiId: koleksiTerpilih || undefined,
        platform: plat || undefined,
        username: user || undefined,
        cari: cariDebounce,
        hasil: filterHasil || undefined,
        timeClass: filterWaktu || undefined,
        urut: urut.kolom,
        arah: urut.arah,
        limit: BARIS_PER_HALAMAN,
        // Pakai halaman efektif (data menyusut → halaman terakhir yang valid),
        // bukan `hal` mentah, agar tidak minta offset di luar total partai.
        offset: (aktifHal - 1) * BARIS_PER_HALAMAN,
        // Tabel hanya butuh metadata. Teks PGN (bagian terberat tiap rekaman)
        // baru diambil untuk satu partai saat ditekan Analisa / Salin.
        sertakanPgn: false,
      });

      if (token !== tokenPartai.current) return; // ada pemicu yang lebih baru
      // Hasil gagal bukan koleksi kosong dan tidak boleh masuk cache.
      if (!hasil || hasil.galat) throw new Error("Gagal membaca tabel partai");
      cacheTabelPartai = { kunci, revisi, total: hasil.total || 0, daftar: hasil.partai || [] };
      setDaftarPartai(hasil.partai || []);
      setTotalPartai(hasil.total || 0);
    } catch {
      if (token === tokenPartai.current) {
        setDaftarPartai([]);
        // Pertahankan total sementara agar retry halaman yang sama tidak
        // berubah menjadi halaman pertama; tabel disembunyikan saat gagal.
        setGalatPartai(true);
      }
    } finally {
      if (token === tokenPartai.current) setMemuat(false);
    }
  }

  /* ── Effects ───────────────────────────────────────────────────── */

  /*
   * Muat ulang otomatis setiap basis data berubah (mis. akun baru selesai
   * ditambahkan dari layar Akun sepersekian detik sebelum layar ini dibuka,
   * atau partai selesai ditarik). Memakai ref agar selalu memanggil pemuat
   * versi terbaru tanpa harus daftar-ulang tiap render.
   */
  const muatUlangRef = useRef({ meta: null, partai: null });
  muatUlangRef.current = { meta: muatMetadata, partai: muatPartai };
  useEffect(
    () =>
      langgananRevisi(() => {
        muatUlangRef.current.meta?.();
        muatUlangRef.current.partai?.();
      }),
    []
  );

  useEffect(() => {
    // Selaraskan daftar akun → koleksi lebih dulu: akun yang koleksinya
    // belum ada (balapan tulis / basis pernah dibersihkan) langsung dibuat
    // di sini sehingga tidak ada akun yang "hilang" dari Database.
    let hidup = true;
    (async () => {
      let gagal = false;
      let gagalBaca = false;
      try {
        const bacaan = cobaBacaDaftarAkun();
        gagalBaca = !bacaan.berhasil;
        const hasil = await Promise.all(
          (bacaan.daftar ?? [])
            .filter((a) => a?.platform && a?.username)
            .map((a) =>
              Promise.resolve().then(() => pastikanKoleksi({ platform: a.platform, username: a.username })).catch(() => null)
            )
        );
        gagal = hasil.some((koleksi) => koleksi === null);
      } catch {
        gagal = true;
      }
      if (!hidup) return;
      setGalatDaftarAkun(gagalBaca);
      setGalatKoleksi(gagal);
      void muatUlangRef.current.meta?.();
    })();
    return () => { hidup = false; };
  }, [ulangSinkronAkun]);

  useEffect(() => {
    setHal(1);
  }, [koleksiTerpilih, cari, filterHasil, filterWaktu, urut]);

  useEffect(() => {
    if (koleksiTerpilih !== "variants:local") setFilterHasil((lama) => lama === "unknown" ? "" : lama);
  }, [koleksiTerpilih]);

  // Kotak cari di-debounce: tanpa ini setiap ketikan memicu penelusuran
  // kursor baru ke IndexedDB (dan membuka transaksi baru) — mengetik cepat
  // beberapa kata menumpuk belasan kueri paralel.
  const tundaCari = useRef(null);
  const [cariDebounce, setCariDebounce] = useState(cari);
  useEffect(() => {
    window.clearTimeout(tundaCari.current);
    tundaCari.current = window.setTimeout(() => setCariDebounce(cari), 300);
    return () => window.clearTimeout(tundaCari.current);
  }, [cari]);

  useEffect(() => {
    muatPartai();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [koleksiTerpilih, cariDebounce, filterHasil, filterWaktu, urut, hal]);

  /*
   * Rekap pemain & event — dihitung lazily (hanya saat tab-nya dibuka) dan
   * di-cache per (koleksi, revisi basis) di LEVEL MODUL: layar ini dilepas
   * setiap pindah menu Akun ↔ Database, jadi cache useRef ikut hilang dan
   * memindai ulang basis tiap kali. Keduanya cukup membaca METADATA (field
   * `event` sudah diuraikan dari header [Event] saat partai disimpan) — teks
   * PGN tidak pernah ditarik ke sini.
   */
  useEffect(() => {
    if (tampilan !== "pemain") return undefined;
    // Koleksi pertama belum terpilih otomatis: tunggu auto-pilih, effect ini
    // akan berjalan ulang begitu koleksi pertama siap. Pilihan "Semua Koleksi"
    // tetap dilayani setelah auto-pilih pernah jalan.
    if (!koleksiTerpilih && koleksiList.length > 0 && !otomatisPilihRef.current) return undefined;
    let hidup = true;
    const revisi = bacaRevisiBasis();
    const kunciCache = koleksiTerpilih || "";
    const cache = rekapPemainCache.get(kunciCache);
    if (cache && cache.revisi === revisi) {
      setRekapPemain(cache.daftar);
      setMemuatPemain(false);
      return undefined;
    }
    (async () => {
      setMemuatPemain(true);
      try {
        const hasil = await ambilDaftarPartai({
          koleksiId: koleksiTerpilih || undefined,
          limit: 0,
          urut: "tanggal",
          arah: "desc",
          sertakanPgn: false, // metadata saja — murah
        });
        const peta = new Map();
        const tambah = (nama, hasilMain, ts, p, sisi) => {
          if (!nama) return;
          const e =
            peta.get(nama) ||
            {
              nama,
              main: 0,
              menang: 0,
              seri: 0,
              kalah: 0,
              terakhir: 0,
              putih: 0,
              hitam: 0,
              elo: 0,
              partai: [],
            };
          e.main += 1;
          if (hasilMain) e[hasilMain] += 1;
          e[sisi] += 1;
          if (ts > e.terakhir) e.terakhir = ts;
          const elo = Number(sisi === "putih" ? p.whiteElo : p.blackElo) || 0;
          if (ts >= e.terakhir && elo > 0) e.elo = elo;
          // Metadata ringan per partai — untuk baris rincian kartu (tanpa PGN).
          e.partai.push({
            id: p.id,
            whiteName: p.whiteName,
            blackName: p.blackName,
            elo,
            result: p.result,
            sisi,
          });
          peta.set(nama, e);
        };
        for (const p of hasil?.partai || []) {
          const ts = p.timestamp || 0;
          if (p.result === "white") {
            tambah(p.whiteName, "menang", ts, p, "putih");
            tambah(p.blackName, "kalah", ts, p, "hitam");
          } else if (p.result === "black") {
            tambah(p.whiteName, "kalah", ts, p, "putih");
            tambah(p.blackName, "menang", ts, p, "hitam");
          } else {
            const hasilMain = p.result === "draw" ? "seri" : null;
            tambah(p.whiteName, hasilMain, ts, p, "putih");
            tambah(p.blackName, hasilMain, ts, p, "hitam");
          }
        }
        const daftar = Array.from(peta.values()).sort(
          (a, b) => b.main - a.main || a.nama.localeCompare(b.nama),
        );
        rekapPemainCache.set(kunciCache, { revisi, daftar });
        if (hidup) setRekapPemain(daftar);
      } catch {
        if (hidup) setRekapPemain([]);
      } finally {
        if (hidup) setMemuatPemain(false);
      }
    })();
    return () => {
      hidup = false;
    };
  }, [tampilan, koleksiTerpilih, koleksiList.length, revisiRingkasan]);

  useEffect(() => {
    if (tampilan !== "event") return undefined;
    // Lihat catatan guard di effect tab Pemain.
    if (!koleksiTerpilih && koleksiList.length > 0 && !otomatisPilihRef.current) return undefined;
    let hidup = true;
    const revisi = bacaRevisiBasis();
    const kunciCache = koleksiTerpilih || "";
    const cache = rekapEventCache.get(kunciCache);
    if (cache && cache.revisi === revisi) {
      setRekapEvent(cache.daftar);
      setMemuatEvent(false);
      return undefined;
    }
    (async () => {
      setMemuatEvent(true);
      try {
        // Metadata saja: field `event` sudah diuraikan dari header [Event]
        // saat partai disimpan (normalisasiDataPartai), jadi tidak perlu
        // menarik teks PGN penuh ribuan partai ke memori.
        const hasil = await ambilDaftarPartai({
          koleksiId: koleksiTerpilih || undefined,
          limit: 0,
          urut: "tanggal",
          arah: "desc",
          sertakanPgn: false,
        });
        const peta = new Map();
        let butuhPgn = false;
        for (const p of hasil?.partai || []) {
          // Partai warisan tanpa event teruraikan → perlu fallback baca PGN.
          const nama = p.event?.trim() || "—";
          if (nama === "—") butuhPgn = true;
          const e = peta.get(nama) || { nama, jumlah: 0, terakhir: 0 };
          e.jumlah += 1;
          if ((p.timestamp || 0) > e.terakhir) e.terakhir = p.timestamp || 0;
          peta.set(nama, e);
        }

        // Basis lama: satu kali tarik PGN untuk koleksi ini lalu cache —
        // tidak diulang tiap kali layar ini dibuka.
        if (butuhPgn) {
          const lengkap = await ambilDaftarPartai({
            koleksiId: koleksiTerpilih || undefined,
            limit: 0,
            urut: "tanggal",
            arah: "desc",
            sertakanPgn: true,
          });
          const petaPenuh = new Map();
          for (const p of lengkap?.partai || []) {
            const m = /\[Event\s+"([^"]*)"\]/.exec(p.pgn || "");
            const nama = m?.[1]?.trim() || p.event?.trim() || "—";
            const e = petaPenuh.get(nama) || { nama, jumlah: 0, terakhir: 0 };
            e.jumlah += 1;
            if ((p.timestamp || 0) > e.terakhir) e.terakhir = p.timestamp || 0;
            petaPenuh.set(nama, e);
          }
          const daftarPenuh = Array.from(petaPenuh.values()).sort(
            (a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama),
          );
          rekapEventCache.set(kunciCache, { revisi, daftar: daftarPenuh });
          if (hidup) setRekapEvent(daftarPenuh);
          if (hidup) setMemuatEvent(false);
          return;
        }

        const daftar = Array.from(peta.values()).sort(
          (a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama),
        );
        rekapEventCache.set(kunciCache, { revisi, daftar });
        if (hidup) setRekapEvent(daftar);
      } catch {
        if (hidup) setRekapEvent([]);
      } finally {
        if (hidup) setMemuatEvent(false);
      }
    })();
    return () => {
      hidup = false;
    };
  }, [tampilan, koleksiTerpilih, koleksiList.length, revisiRingkasan]);

  // Bila belum ada koleksi yang dipilih, pilih koleksi pertama otomatis (satu kali saja).
  useEffect(() => {
    if (!koleksiTerpilih && koleksiList.length > 0 && !otomatisPilihRef.current) {
      otomatisPilihRef.current = true;
      setKoleksiTerpilih(koleksiList[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [koleksiList]);

  /* ── Aksi / Handler ────────────────────────────────────────────── */

  function tampilkanNotif(pesan, variasi = "sukses") {
    setNotifikasi({ teks: pesan, jenis: variasi });
  }

  /** Ambil teks PGN satu partai (baris tabel sengaja tidak membawanya). */
  async function pgnPartai(game) {
    if (game?.pgn) return game.pgn;
    if (!game?.id) return "";
    const penuh = await ambilPartai(game.id);
    return penuh?.pgn || "";
  }

  async function tanganiAnalisa(game) {
    const versi = aktivitasRef.current.versi;
    if (game?.variant) {
      if (!masihPadaKunjungan(versi)) return;
      if (onTinjauVarian) onTinjauVarian(game.id);
      else tampilkanNotif(t("analisa.basisData.pgnBacaGagal"), "gagal");
      return;
    }
    let pgn;
    try {
      pgn = await pgnPartai(game);
    } catch {
      if (masihPadaKunjungan(versi)) tampilkanNotif(t("analisa.basisData.pgnBacaGagal"), "gagal");
      return;
    }
    // Pembacaan dari tab yang ditinggalkan tidak boleh membuka laporan
    // belakangan, bahkan jika pengguna sudah kembali ke tab yang sama.
    if (!masihPadaKunjungan(versi)) return;
    if (!pgn) {
      tampilkanNotif(t("analisa.basisData.pgnTidakAda"), "gagal");
      return;
    }
    // Area kerja bisa meminta konfirmasi sebelum mengganti analisis berjalan.
    // Dalam hal itu ia sendiri akan pindah ke papan setelah disetujui.
    if (onAnalisa({ format: "pgn", string: pgn }) !== false) onTutup();
  }

  async function pratinjauImporVarian() {
    const versi = aktivitasRef.current.versi;
    setMemuatVarian(true);
    setGalatVarian(false);
    try {
      const api = await apiVarian();
      const hasil = await api.pratinjauMigrasiVarian();
      if (masihPadaKunjungan(versi)) setPratinjauVarian(hasil);
    } catch {
      if (masihPadaKunjungan(versi)) setGalatVarian(true);
    } finally {
      if (masihPadaKunjungan(versi)) setMemuatVarian(false);
    }
  }

  async function imporVarian() {
    const versi = aktivitasRef.current.versi;
    if (!pratinjauVarian?.length) return;
    setMengimporVarian(true);
    setGalatVarian(false);
    try {
      const api = await apiVarian();
      const hasil = await api.imporPartaiVarianLama({ ids: pratinjauVarian.map((p) => p.id) });
      if (!masihPadaKunjungan(versi)) return;
      setStatusVarian(hasil);
      setPratinjauVarian(null);
      await muatMetadata();
      await muatPartai(true);
    } catch {
      if (masihPadaKunjungan(versi)) setGalatVarian(true);
    } finally {
      if (masihPadaKunjungan(versi)) setMengimporVarian(false);
    }
  }

  async function _tanganiSalinPgn(game) {
    const versi = aktivitasRef.current.versi;
    let pgn;
    try {
      pgn = await pgnPartai(game);
    } catch {
      if (masihPadaKunjungan(versi)) tampilkanNotif(t("analisa.basisData.pgnBacaGagal"), "gagal");
      return;
    }
    if (!masihPadaKunjungan(versi)) return;
    if (!pgn) {
      tampilkanNotif(t("analisa.basisData.pgnTidakAda"), "gagal");
      return;
    }
    const berhasil = await salinTeks(pgn);
    if (berhasil) {
      setSalinSuksesId(game.id);
      tampilkanNotif(t("analisa.basisData.pgnDisalin"));
      setTimeout(() => setSalinSuksesId(null), 2000);
    } else {
      tampilkanNotif(t("analisa.basisData.salinPgnGagal"), "gagal");
    }
  }

  async function tanganiEksporPgn(id) {
    const versi = aktivitasRef.current.versi;
    try {
      const koleksiId = id ?? koleksiTerpilih;
      let plat = "";
      let user = "";
      if (koleksiId) {
        const [p, ...rest] = koleksiId.split(":");
        plat = p;
        user = rest.join(":");
      }

      const pgnString = await eksporPgnKoleksi({
        koleksiId: koleksiId || undefined,
        platform: plat || undefined,
        username: user || undefined,
        cari,
        hasil: filterHasil || undefined,
        timeClass: filterWaktu || undefined,
      });

      if (!pgnString) {
        if (masihPadaKunjungan(versi)) setDialogEksporKosong(true);
        return;
      }

      const blob = new Blob([pgnString], {
        type: "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const namaFile = `maestro-catur-${
        koleksiId
          ? koleksiId.replace(":", "-")
          : "semua"
      }-${Date.now()}.pgn`;
      a.href = url;
      a.download = namaFile;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      tampilkanNotif(t("analisa.basisData.eksporPgnSukses"));
    } catch {
      tampilkanNotif(t("analisa.basisData.eksporPgnGagal"), "gagal");
    }
  }

  function bukaDialogHapusPartai(e, game) {
    if (e) e.stopPropagation();
    setTargetHapusPartai(game);
    setDialogHapusPartai(true);
  }

  async function tanganiHapusPartai() {
    const game = targetHapusPartai;
    setDialogHapusPartai(false);
    setTargetHapusPartai(null);
    if (!game) return;
    // Nilai baliknya jujur (true/false) — jangan laporkan sukses buta.
    const ok = await hapusPartai(game.id);
    await muatMetadata();
    await muatPartai();
    if (ok) tampilkanNotif(t("analisa.basisData.hapusPartaiSukses"));
    else tampilkanNotif(t("analisa.basisData.hapusPartaiGagal"), "gagal");
  }

  function tanganiHapusKoleksi(id) {
    const koleksiId = id ?? koleksiTerpilih;
    if (!koleksiId) return;
    setDialogHapusKoleksi(koleksiId);
  }

  async function konfirmasiHapusKoleksi() {
    const koleksiId = dialogHapusKoleksi;
    setDialogHapusKoleksi(null);
    if (!koleksiId) return;
    const kol = koleksiList.find((k) => k.id === koleksiId);
    const label = kol?.label || koleksiId;
    const ok = await hapusKoleksi(koleksiId);
    setKoleksiTerpilih((lama) => (lama === koleksiId ? "" : lama));
    await muatMetadata();
    await muatPartai();
    if (ok) tampilkanNotif(t("analisa.basisData.hapusKoleksiSukses", { koleksi: label }));
    else tampilkanNotif(t("analisa.basisData.hapusKoleksiGagal", { koleksi: label }), "gagal");
  }

  async function konfirmasiKosongkanSemua() {
    setDialogKosongkanSemua(false);
    const ok = await bersihkanBasisData();
    setKoleksiTerpilih("");
    await muatMetadata();
    await muatPartai();
    if (ok) tampilkanNotif(t("analisa.basisData.kosongkanSukses"));
    else tampilkanNotif(t("analisa.basisData.kosongkanGagal"), "gagal");
  }

  function ubahUrut(kolom) {
    setUrut((lama) =>
      lama.kolom === kolom
        ? { kolom, arah: lama.arah === "asc" ? "desc" : "asc" }
        : { kolom, arah: kolom === "tanggal" ? "desc" : "asc" },
    );
  }

  /* ── Render ────────────────────────────────────────────────────── */

  const idTabJelajahi = useId();

  const koleksiHapus = dialogHapusKoleksi
    ? koleksiList.find((k) => k.id === dialogHapusKoleksi)
    : null;



  return (
    <PanelLayar
      kepalaRapat
      kepalaIsi={mode === "tabel" ? <>
        <TooltipLabel label={t("analisa.basisData.kembaliKeData")}>
          <button type="button" onClick={() => setMode("data")} aria-label={t("analisa.basisData.kembaliKeData")} className="flex h-8 shrink-0 cursor-pointer items-center rounded-borderRoundness px-1 text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foregroundHighlighted">
            <Back className="h-6 w-10" />
          </button>
        </TooltipLabel>
        {aktif ? <ToolbarJelajahi
          idTab={idTabJelajahi}
          tampilan={tampilan} setTampilan={setTampilan} cari={cari} setCari={setCari}
          kontrolFilter={<ToolbarTabel bagian="filter" koleksiTerpilih={koleksiTerpilih} filterHasil={filterHasil} setFilterHasil={setFilterHasil} filterWaktu={filterWaktu} setFilterWaktu={setFilterWaktu} />}
        /> : null}
        {aktif ? <ToolbarTabel bagian="koleksi" koleksiTerpilih={koleksiTerpilih} setKoleksiTerpilih={setKoleksiTerpilih} koleksiList={koleksiList} stats={stats} /> : null}
      </> : null}
      judul={mode === "data" ? t("analisa.basisData.judul") : null}
      bawahJudul={null}
      headerKanan={
        <>
          {mode === "data" ? (
            <button
              type="button"
              onClick={() => setMode("tabel")}
              className="ml-auto inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-borderRoundness bg-backgroundBoxBoxHighlighted px-3 py-1.5 text-xs font-bold text-foregroundBlackDark transition-colors hover:bg-backgroundBoxBoxHighlightedHover sm:ml-0"
            >
              <span>{t("analisa.basisData.explore")}</span>
              <IkonJelajahi className="h-6 w-6 shrink-0" />
            </button>
          ) : null}
        </>
      }
    >
      <div className="flex flex-1 min-h-0 flex-col gap-3">
        <Notifikasi pesan={notifikasi} aktif={aktif} onTutup={() => setNotifikasi(null)} />
        <StatusPemulihan />
        <section aria-label={t("analisa.basisData.imporVarianLama")} className="shrink-0 rounded-borderRoundness border border-border bg-backgroundBox px-3 py-2 text-xs text-foreground">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold">{t("analisa.basisData.imporVarianLama")}</p>
              <p className="text-foregroundGrey">{t("analisa.basisData.imporVarianKeterangan")}</p>
            </div>
            <button type="button" data-uji="database-impor-varian" disabled={memuatVarian || mengimporVarian} onClick={() => void pratinjauImporVarian()} className="cursor-pointer rounded-borderRoundness border border-border px-2 py-1 font-semibold hover:bg-backgroundBoxBoxHover disabled:opacity-50">
              {memuatVarian ? t("analisa.basisData.imporVarianMemuat") : t("analisa.basisData.imporVarianLama")}
            </button>
          </div>
          {galatVarian ? <p role="alert" className="mt-2 text-lossRed">{t("analisa.basisData.imporVarianGagal")}</p> : null}
          {statusVarian && statusVarian.status !== "belum" ? <p role="status" className="mt-2 text-foregroundGrey">{statusVarian.status === "tertunda" ? t("analisa.basisData.imporVarianTertunda") : t("analisa.basisData.imporVarianSelesai", { jumlah: statusVarian.tersimpan || 0, sudah: statusVarian.sudah || 0, gagal: (statusVarian.gagal || 0) + (statusVarian.konflik || 0) })}</p> : null}
          {pratinjauVarian !== null ? <div data-uji="database-pratinjau-varian" className="mt-2 border-t border-border pt-2">
            <p className="font-semibold">{t("analisa.basisData.imporVarianPratinjau")}</p>
            {pratinjauVarian.length ? <>
              <ul className="mt-1 max-h-32 space-y-1 overflow-y-auto">
                {pratinjauVarian.map((p, i) => <li key={p.id || i} className="flex flex-wrap gap-x-2 text-foregroundGrey">
                  <span className="font-medium text-foreground">{namaVarian(p.variant, t) || p.id}</span>
                  <span className="truncate">{p.id}</span>
                  <span>{t(`analisa.basisData.imporVarianStatus.${p.status}`)}</span>
                  {p.alasan ? <span className="text-lossRed">{t(`analisa.basisData.imporVarianAlasan.${p.alasan}`)}</span> : null}
                </li>)}
              </ul>
              <button type="button" data-uji="database-mulai-impor-varian" disabled={mengimporVarian || !pratinjauVarian.some((p) => p.status !== "sudah" && p.status !== "terhapus")} onClick={() => void imporVarian()} className="mt-2 cursor-pointer rounded-borderRoundness bg-backgroundBoxBoxHighlighted px-2 py-1 font-semibold text-foregroundBlackDark disabled:opacity-50">
                {mengimporVarian ? t("analisa.basisData.imporVarianMengimpor") : t("analisa.basisData.imporVarianMulai")}
              </button>
            </> : <p className="mt-1 text-foregroundGrey">{t("analisa.basisData.imporVarianKosong")}</p>}
          </div> : null}
        </section>
        {galatDaftarAkun ? <div role="alert" data-uji="daftar-akun-database-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed"><p>{t("analisa.akun.bacaDaftarGagal")}</p><button type="button" className="mt-2 border border-current px-2 py-1" onClick={() => setUlangSinkronAkun((n) => n + 1)}>{t("analisa.akun.cobaBacaLagi")}</button></div> : null}
        {galatMetadata ? <div role="alert" data-uji="metadata-database-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed"><p>{t("analisa.basisData.bacaMetadataGagal")}</p><button type="button" className="mt-2 border border-current px-2 py-1" onClick={() => void muatMetadata()}>{t("analisa.akun.cobaBacaLagi")}</button></div> : null}
        {galatKoleksi ? <p role="alert" data-uji="koleksi-database-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed">{t("analisa.basisData.sinkronKoleksiGagal")}</p> : null}
        <div className="flex min-h-0 flex-1 flex-col gap-3 sm:gap-4 lg:flex-row">
          <KolomKoleksi
            mode={mode}
            koleksiList={koleksiList}
            daftarKoleksi={daftarKoleksi}
            statMap={statMap}
            koleksiTerpilih={koleksiTerpilih}
            setKoleksiTerpilih={setKoleksiTerpilih}
            setMode={setMode}
            cariKoleksi={cariKoleksi}
            setCariKoleksi={setCariKoleksi}
            tanganiEksporPgn={tanganiEksporPgn}
            tanganiHapusKoleksi={tanganiHapusKoleksi}
            onBukaAkun={onBukaAkun}
          />

          {/* ── Kolom Kanan: Data / Tabel ─────────────────────────── */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 sm:gap-4">
            {mode === "data" ? (
              <PanelRingkasanDatabase
                koleksi={koleksi}
                adaKoleksi={koleksiList.length > 0}
                koleksiTerpilih={koleksiTerpilih}
                locale={locale}
                revisiRingkasan={revisiRingkasan}
                tanganiAnalisa={tanganiAnalisa}
                totalPartai={stats?.totalPartai ?? 0}
                statsRingkasan={stats}
                statKoleksi={koleksiTerpilih ? statMap[koleksiTerpilih] : null}
              />
            ) : (
              <PanelTabelData
                idTab={idTabJelajahi}
                tampilan={tampilan}
                setTampilan={setTampilan}
                cari={cari}
                setCari={setCari}
                daftarPartai={daftarPartai}
                memuat={memuat}
                galatPartai={galatPartai}
                cobaMuatPartai={() => void muatPartai(true)}
                locale={locale}
                koleksi={koleksi}
                tanganiAnalisa={tanganiAnalisa}
                bukaDialogHapusPartai={bukaDialogHapusPartai}
                urut={urut}
                ubahUrut={ubahUrut}
                onBukaAkun={onBukaAkun}
                filterHasil={filterHasil}
                filterWaktu={filterWaktu}
                totalHal={totalHal}
                aktifHal={aktifHal}
                setHal={setHal}
                totalPartai={totalPartai}
                daftarPemainTampil={daftarPemainTampil}
                memuatPemain={memuatPemain}
                daftarEventTampil={daftarEventTampil}
                memuatEvent={memuatEvent}
              />
            )}
</div>
      </div>
      </div>

      {aktif ? <DialogDatabase
        wadahDialog={wadahDialog}
        dialogEksporKosong={dialogEksporKosong}
        setDialogEksporKosong={setDialogEksporKosong}
        dialogHapusPartai={dialogHapusPartai}
        setDialogHapusPartai={setDialogHapusPartai}
        setTargetHapusPartai={setTargetHapusPartai}
        tanganiHapusPartai={tanganiHapusPartai}
        dialogHapusKoleksi={dialogHapusKoleksi}
        setDialogHapusKoleksi={setDialogHapusKoleksi}
        koleksiHapus={koleksiHapus}
        totalPartai={totalPartai}
        konfirmasiHapusKoleksi={konfirmasiHapusKoleksi}
        dialogKosongkanSemua={dialogKosongkanSemua}
        setDialogKosongkanSemua={setDialogKosongkanSemua}
        konfirmasiKosongkanSemua={konfirmasiKosongkanSemua}
      /> : null}
    </PanelLayar>
  );
}
