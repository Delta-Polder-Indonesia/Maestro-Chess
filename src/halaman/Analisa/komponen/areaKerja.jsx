/*
 * Area kerja halaman Analisis Partai.
 *
 * Tugasnya dua: menyediakan <main> yang diukur papan (papan port
 * mengukur kontainer induknya), dan menampilkan LAYAR yang sedang dipilih
 * dari bilah navigasi kiri.
 *
 * Polanya sama dengan halaman Pengurus (`src/halaman/Pengurus/Dashboard.jsx`):
 * bilah samping menyetel satu state (`tab` di sana, `tampilan` di sini) dan
 * area kerja merender panel yang sesuai. Bedanya — dan ini yang penting —
 * papan catur TIDAK pernah dilepas saat layar berganti:
 *
 *   - `tampilan` selain "bermain" hanya MENUTUPI <main> dengan lapisan
 *     `absolute inset-0` yang berlatar pekat;
 *   - <main> disembunyikan dengan `invisible` (visibility:hidden), BUKAN
 *     `hidden` (display:none). visibility:hidden tetap punya kotak ukur,
 *     jadi `updateBoardSize()` di game.jsx masih membaca lebar/tinggi yang
 *     benar dan papan tidak perlu dihitung ulang saat layar kembali;
 *   - karena komponen Game tidak pernah dibongkar, `useEffect([data])` di
 *     dalamnya tidak mengulang `handlePGN()`. Kalau sampai dilepas-pasang,
 *     setiap kali pengguna bolak-balik dari Basis Data ia akan menganalisis
 *     ULANG seluruh partai dari nol;
 *   - `visibility:hidden` juga membuat isi papan tidak bisa difokus, jadi
 *     tombol Tab tidak menyelinap ke balik lapisan, dan pintasan papan
 *     dimatikan oleh pendengar keyboard saat layar lain aktif.
 *
 * z-[900] sengaja dipilih di bawah `PageErrors` (z-[999]) supaya pesan
 * galat analisis tetap tampil di atas layar mana pun.
 *
 * KONTEKS (Fase 2): berkas ini dulu membaca AnalyzeContext sehingga SETIAP
 * detak `progress` analisis me-render ulang seluruh area kerja — termasuk
 * <Game> di dalamnya. Sekarang:
 *
 *   - <AreaKerja> hanya berlangganan navigasi papan dan tab — state yang
 *     berubah saat pengguna berpindah layar, bukan saat mesin menghitung;
 *   - <PenitipPgn> (anak tanpa tampilan) memegang `data`/`pageState` dari
 *     ImportContext untuk kiriman PGN sekali pakai dari halaman Teka-Teki;
 *   - <LapisanLayar> memegang `data` yang sama untuk operan `onAnalisa` /
 *     `onImpor` milik layar Basis Data dan Impor.
 *
 * IsiPapan bermemo agar render lapisan sendiri tidak membangun ulang papan.
 * Anak yang berlangganan konteks papan/impor tetap menerima perubahan state
 * yang relevan, termasuk progres dan langkah sementara selama analisis.
 */
import { lazy, memo, Suspense, useCallback, useContext, useEffect, useRef, useState } from "react";
import { TAMPILAN_ANALISA } from "../../../modul/sesi/analisa.js";
import { useSetTampilan, useTampilan } from "../../../modul/sesi/papan.js";
import { useImport } from "../../../modul/sesi/impor.js";
import { useTabKerja } from "@/modul/sesi/index.js";
import { PanelAktifContext } from "../../../modul/sesi/panel.js";
import { ErrorsContext, pushPageError, pushPageWarning } from "../../../modul/sesi/galat.js";
import { buatIdPekerjaan, catatFitur, KUNCI_FITUR, pekerjaan, snapshotLaporanAman, usePekerjaan } from "../../../modul/pekerjaan/index.js";
import { useI18n } from "../../../lib/i18n.jsx";
import DialogKonfirmasi from "../../../components/ui/DialogKonfirmasi.jsx";
import Game from "./game/game.jsx";
import TabBar from "./tabBar.jsx";
import BoardMenu from "./boardMenu/boardMenu.jsx";
import Menu from "./menu/menu.jsx";
import GameButtons from "./menu/analysis/gameButtons.jsx";
import { validasiPgn } from "../../ImporPermainan/validasi.js";
import { ambilPgnTitipan } from "../../../modul/sesi/titipan.js";
// Penyimpanan preferensi sesi: dipakai untuk mengingat mode latihan terakhir.
import { tulis } from "../../../modul/sesi/preferensi.js";
import { useUkuranArea } from "./useUkuranArea.js";
import { hashRoute, isVariantRoute, normalisasiRuteVarian, variantHistoryKey, variantHistoryOwner, variantHistoryTarget, writeVariantHash } from "../../Variants/links";

/*
 * LayarAkun (via DashboardAkun) mengimpor recharts ±97 KiB — bundle grafik
 * itu tidak dibutuhkan untuk membuka papan, jadi layar ini dimuat malas
 * (chunk terpisah, diunduh baru saat pengguna membuka layar Akun). Ini
 * mengeluarkan vendor-chart dari jalur kritis halaman (temuan "reduce
 * unused JavaScript" Lighthouse ±80 KiB).
 */
const LayarPapan = lazy(() => import("./nav/layarPapan.jsx"));
const LayarMainCatur = lazy(() => import("../../MainCatur/MainCatur.jsx"));
const LayarPlayBots = lazy(() => import("../../PlayBots/PlayBots.jsx"));
const LayarPapanAnalisis = lazy(() => import("../../PapanAnalisis/PapanAnalisis.jsx"));
const LayarAkun = lazy(() => import("../../Akun/Akun.jsx"));
const LayarDatabase = lazy(() => import("../../Database/Database.jsx"));
const LayarEngine = lazy(() => import("./nav/layarEngine.jsx"));
const LayarImpor = lazy(() => import("../../ImporPermainan/ImporPermainan.jsx"));
const LayarDeteksiEngine = lazy(() => import("../../DeteksiEngine/DeteksiEngine.jsx"));
const LayarWawasan = lazy(() => import("../../Wawasan/Wawasan.jsx"));
const LayarBantuan = lazy(() => import("../../Bantuan/Bantuan.jsx"));
const LayarPengaturan = lazy(() => import("../../Pengaturan/Pengaturan.jsx"));
const LayarTuring = lazy(() => import("../../TuringTest/TuringTest.jsx"));
const LayarHandBrain = lazy(() => import("../../HandBrain/HandBrain.jsx"));
const LayarRepertoar = lazy(() => import("../../LatihanRepertoar/LatihanRepertoar.jsx"));
const LayarKuisCatur = lazy(() => import("../../KuisCatur/KuisCatur.jsx"));
const LayarTekaTeki = lazy(() => import("../../TekaTeki/TekaTeki.jsx"));
const LayarVariants = lazy(() => import("../../Variants/Variants.jsx"));
const LayarLearn = lazy(() => import("../../Learn/Learn.jsx"));
const LayarFile = lazy(() => import("../../File/File.jsx"));
/**
 * Bilah tab tampil di beranda Papan, papan laporan, dan fitur yang dibuka dari
 * beranda Papan (Impor, Teka-Teki, Deteksi Engine, Wawasan). Nama fitur menjadi
 * label tab — bukan judul penjelasan di dalam layar — sehingga pengguna cukup
 * melihat tab fitur yang sedang dibuka. Menu bilah samping (Akun/Database/
 * Engine/Pengaturan) bukan fitur Papan, jadi tetap tanpa bilah tab.
 */
/**
 * Layar nav samping tampil di luar sistem tab: tidak punya judul tab dan tidak
 * boleh menjadi identitas tab Papan yang sedang dipakai.
 */
const LAYAR_NAV_SAMPING = [
  TAMPILAN_ANALISA.AKUN,
  TAMPILAN_ANALISA.FILE,
  TAMPILAN_ANALISA.BASIS_DATA,
  TAMPILAN_ANALISA.ENGINE,
  TAMPILAN_ANALISA.PENGATURAN,
  TAMPILAN_ANALISA.BANTUAN,
];

function tampilkanBilahTab(tampilan) {
  return [
    TAMPILAN_ANALISA.PAPAN,
    TAMPILAN_ANALISA.MAIN_CATUR,
    TAMPILAN_ANALISA.PLAY_BOTS,
    TAMPILAN_ANALISA.PAPAN_ANALISIS,
    TAMPILAN_ANALISA.BERMAIN,
    TAMPILAN_ANALISA.IMPOR,
    TAMPILAN_ANALISA.TEKA_TEKI,
    TAMPILAN_ANALISA.KUIS_CATUR,
    TAMPILAN_ANALISA.REPERTOAR,
    TAMPILAN_ANALISA.HAND_BRAIN,
    TAMPILAN_ANALISA.TURING_TEST,
    TAMPILAN_ANALISA.VARIANTS,
    TAMPILAN_ANALISA.LEARN,
    TAMPILAN_ANALISA.DETEKSI_ENGINE,
    TAMPILAN_ANALISA.WAWASAN,
  ].includes(tampilan);
}

/**
 * Memuat partai yang dipilih dari layar Basis Data / Impor: PGN-nya
 * dilempar ke `data` (itu yang memicu Game menganalisis) lalu layar kembali
 * ke papan supaya hasilnya terlihat.
 *
 * Hook ini sengaja TIDAK dipakai <AreaKerja>: ia berlangganan ImportContext,
 * dan AreaKerja tidak boleh ikut ter-render tiap detak `progress`.
 */
function useMuatPartai() {
  const setData = useImport().data[1];
  const setTampilan = useSetTampilan();
  return useCallback(
    (dataPartai) => {
      setData(dataPartai);
      setTampilan(TAMPILAN_ANALISA.BERMAIN);
    },
    [setData, setTampilan],
  );
}

/**
 * Terima kiriman PGN sekali pakai dari halaman Teka-Teki ("Bedah di Papan
 * Analisa"). Tanpa tampilan — dipasang sekali di <AreaKerja>.
 */
function PenitipPgn() {
  const muatPartai = useMuatPartai();
  const setPageState = useImport().pageState[1];

  useEffect(() => {
    const pgnTitipan = ambilPgnTitipan();
    if (!pgnTitipan.trim()) return;
    try {
      validasiPgn(pgnTitipan);
      muatPartai({ format: "pgn", string: pgnTitipan });
    } catch (error) {
      console.error("Gagal membuka PGN titipan:", error);
      /*
       * PGN tidak sah: papan tetap normal. Provider mungkin memulai dalam
       * `loading` karena titipan tadi (lihat analyze.jsx) — lepaskan supaya
       * kerangka papan tidak menggantung selamanya.
       */
      setPageState("default");
    }
  }, [muatPartai, setPageState]);

  return null;
}

/** Catat layar dan penunjuk tab yang benar-benar dibuka. */
function PencatatFitur({ tampilan }) {
  const [data] = useImport().data;
  const { daftar, aktifId, perluPulih } = useTabKerja();
  const tab = daftar.find((item) => item.id === aktifId);
  const targetId = tampilan === TAMPILAN_ANALISA.BERMAIN ? data?.pekerjaanId
    : tampilan === TAMPILAN_ANALISA.IMPOR ? tab?.drafId : null;
  useEffect(() => {
    if (!perluPulih && tab?.tampilan === tampilan) catatFitur(tampilan, targetId);
  }, [tampilan, targetId, tab?.tampilan, perluPulih]);
  return null;
}

/** Peringatan tidak hilang saat pengguna berpindah layar. */
function PeringatanPenyimpanan() {
  const { t } = useI18n();
  const { siap, tersedia } = usePekerjaan();
  const [aksesPengaturan, setAksesPengaturan] = useState(true);
  useEffect(() => {
    try {
      if (typeof localStorage === "undefined") throw new Error("localStorage tidak tersedia");
      localStorage.getItem("maestro-analisa-daftar-akun");
    } catch {
      setAksesPengaturan(false);
    }
  }, []);
  if ((!siap || tersedia) && aksesPengaturan) return null;
  return (
    <div data-uji="penyimpanan-gagal" role="alert" className="shrink-0 border-b border-[#a56c25] bg-[#50391b] px-3 py-2 text-xs leading-5 text-[#ffe3ae] sm:px-5">
      <strong>{t("analisa.pekerjaan.gagalJudul")}</strong> {t("analisa.pekerjaan.gagalIsi")}
    </div>
  );
}

function PeringatanSesiTab() {
  const { t } = useI18n();
  const { sesiTersedia } = useTabKerja();
  if (sesiTersedia) return null;
  return (
    <div data-uji="sesi-tab-gagal" role="alert" className="shrink-0 border-b border-[#a56c25] bg-[#50391b] px-3 py-2 text-xs leading-5 text-[#ffe3ae] sm:px-5">
      <strong>{t("analisa.tabKerja.gagalJudul")}</strong> {t("analisa.tabKerja.gagalIsi")}
    </div>
  );
}

/**
 * Bilah tab dan lapisan layar non-papan. Panel fitur yang sudah dikunjungi
 * tetap terpasang per tab, sementara satu instance papan tetap terpasang di
 * bawahnya. Draf dan laporan dipulihkan dari penyimpanan pekerjaan.
 */
function LapisanLayar({
  tampilan,
  lapisanRef,
  kePapan,
  keAkun,
  keImpor,
  onNarrationVideo,
  onMusicVideo,
  children,
}) {
  const muatPartai = useMuatPartai();
  const [data, setData] = useImport().data;
  const setTampilan = useSetTampilan();
  const setErrors = useContext(ErrorsContext).errors[1];
  const { t, bahasa } = useI18n();
  const {
    daftar: daftarTab, aktifId, perluPulih, selesaiPulih,
    catat, tambah, aktifkan, hapusLain, hapusAkunTerpilih, siapkanImpor, daftarkanPembukaPapan,
  } = useTabKerja();
  const [dialog, setDialog] = useState(null);
  const hashAwalRef = useRef(null);
  const riwayatVarianRef = useRef(null);
  const perbaikanRiwayatRef = useRef(null);
  const layarSebelumnyaRef = useRef({ id: aktifId, tampilan });
  const permintaanRef = useRef(0);
  const tampilanRef = useRef(tampilan);
  const tabAktifRef = useRef(aktifId);
  const daftarTabRef = useRef(daftarTab);
  const dataRef = useRef(data);
  const kembaliPapanRef = useRef(null);
  const bukaRuangPapanRef = useRef(null);
  const tindakanBukaPapanRef = useRef(null);
  const peralihanTabRef = useRef(null);
  const panelTerpasangRef = useRef(new Map());
  const pgnTabDatabaseRef = useRef(new Map());
  // Untuk kembali ke bilah tab dari fitur, pengguna lebih dulu membuka Papan.
  // Pertahankan panel fitur yang pernah dikunjungi per tab agar input dan
  // filternya tidak hilang pada perjalanan itu. Papan tetap satu instance;
  // impor dibaca ulang dari draf supaya dua tab tidak saling menimpa.
  useEffect(() => {
    if (perluPulih || [TAMPILAN_ANALISA.PAPAN, TAMPILAN_ANALISA.BERMAIN, TAMPILAN_ANALISA.IMPOR].includes(tampilan)) return;
    if (!panelTerpasangRef.current.has(aktifId)) panelTerpasangRef.current.set(aktifId, new Set());
    panelTerpasangRef.current.get(aktifId).add(tampilan);
  }, [aktifId, tampilan, perluPulih]);
  tampilanRef.current = tampilan;
  tabAktifRef.current = aktifId;
  daftarTabRef.current = daftarTab;
  dataRef.current = data;

  const terapkanLokasiVarian = useCallback((id, path, { replace = true, tulis = true, buka = false, tampilkan = true } = {}) => {
    const lokasi = normalisasiRuteVarian(path);
    if (!lokasi || !daftarTabRef.current.some((tab) => tab.id === id)) return;
    catat(id, buka ? { tampilan: TAMPILAN_ANALISA.VARIANTS, lokasiVarian: lokasi } : { lokasiVarian: lokasi });
    if (buka && tampilkan && id === tabAktifRef.current) setTampilan(TAMPILAN_ANALISA.VARIANTS);
    if (tulis && id === tabAktifRef.current && (buka || tampilanRef.current === TAMPILAN_ANALISA.VARIANTS)) {
      writeVariantHash(lokasi, replace, id);
      if (typeof window !== "undefined") riwayatVarianRef.current = variantHistoryKey(lokasi, window.history?.state, id);
    }
  }, [catat, setTampilan]);

  function bukaVarian(id, path = "/variants") {
    if (id !== tabAktifRef.current) return;
    terapkanLokasiVarian(id, path, { buka: true });
  }

  const navigasiVarian = useCallback((id, path, opsi) => {
    terapkanLokasiVarian(id, path, { replace: opsi?.replace ?? false });
  }, [terapkanLokasiVarian]);

  const perbaikiRiwayatVarian = useCallback((path, target, state) => {
    const pemilik = variantHistoryOwner(state);
    if (!target.stale && pemilik) return;
    writeVariantHash(target.path, true, target.tabId);
    // Next dapat memulihkan URL kanonis dari popstate setelah listener kita,
    // termasuk saat deep-link dipulihkan. Tanpa perubahan, writer idempoten.
    if (perbaikanRiwayatRef.current) clearTimeout(perbaikanRiwayatRef.current);
    perbaikanRiwayatRef.current = setTimeout(() => {
      perbaikanRiwayatRef.current = null;
      if (tabAktifRef.current !== target.tabId) return;
      const kini = hashRoute(window.location?.hash ?? "");
      const pemilikKini = variantHistoryOwner(window.history?.state);
      if (normalisasiRuteVarian(kini) !== normalisasiRuteVarian(path) || (pemilikKini !== pemilik && pemilikKini !== target.tabId)) return;
      writeVariantHash(target.path, true, target.tabId);
      riwayatVarianRef.current = variantHistoryKey(target.path, window.history?.state, target.tabId);
    }, 0);
  }, []);

  useEffect(() => {
    if (hashAwalRef.current === null) {
      const path = typeof window === "undefined" ? null : hashRoute(window.location?.hash ?? "");
      const target = isVariantRoute(path) ? variantHistoryTarget(path, window.history?.state, daftarTabRef.current, aktifId) : null;
      hashAwalRef.current = target ?? false;
      if (target) {
        if (target.tabId !== aktifId) aktifkan(target.tabId);
        terapkanLokasiVarian(target.tabId, target.path, { tulis: false, buka: true, tampilkan: !perluPulih });
        perbaikiRiwayatVarian(path, target, window.history?.state);
        riwayatVarianRef.current = variantHistoryKey(target.path, window.history?.state, target.tabId);
      }
    }
    if (perluPulih) return;
    if (hashAwalRef.current) {
      const target = hashAwalRef.current;
      if (target.tabId !== aktifId) return;
      hashAwalRef.current = false;
      const path = target.path;
      if (isVariantRoute(path)) setTampilan(TAMPILAN_ANALISA.VARIANTS);
    }
  }, [aktifId, perluPulih, aktifkan, setTampilan, terapkanLokasiVarian, perbaikiRiwayatVarian]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const baca = () => {
      const path = hashRoute(window.location?.hash ?? "");
      if (!isVariantRoute(path)) return;
      const id = tabAktifRef.current;
      const state = window.history?.state;
      const kunci = variantHistoryKey(path, state, id);
      if (riwayatVarianRef.current === kunci) return;
      const target = variantHistoryTarget(path, state, daftarTabRef.current, id);
      if (!target?.tabId) return;
      if (target.tabId !== id) {
        peralihanTabRef.current = { aktifId: target.tabId, tampilan: TAMPILAN_ANALISA.VARIANTS };
        aktifkan(target.tabId);
      }
      terapkanLokasiVarian(target.tabId, target.path, { tulis: false, buka: true });
      perbaikiRiwayatVarian(path, target, state);
      if (tampilanRef.current !== TAMPILAN_ANALISA.VARIANTS) setTampilan(TAMPILAN_ANALISA.VARIANTS);
      riwayatVarianRef.current = variantHistoryKey(target.path, window.history?.state, target.tabId);
    };
    window.addEventListener?.("hashchange", baca);
    window.addEventListener?.("popstate", baca);
    return () => {
      window.removeEventListener?.("hashchange", baca);
      window.removeEventListener?.("popstate", baca);
      if (perbaikanRiwayatRef.current) clearTimeout(perbaikanRiwayatRef.current);
    };
  }, [aktifkan, setTampilan, terapkanLokasiVarian, perbaikiRiwayatVarian]);

  useEffect(() => {
    const sebelum = layarSebelumnyaRef.current;
    layarSebelumnyaRef.current = { id: aktifId, tampilan };
    if (perluPulih || typeof window === "undefined") return;
    const path = hashRoute(window.location?.hash ?? "");
    if (tampilan === TAMPILAN_ANALISA.VARIANTS) {
      if (sebelum.id !== aktifId || sebelum.tampilan !== tampilan || !isVariantRoute(path)) {
        const lokasi = daftarTabRef.current.find((tab) => tab.id === aktifId)?.lokasiVarian ?? "/variants";
        writeVariantHash(lokasi, true, aktifId);
        riwayatVarianRef.current = variantHistoryKey(lokasi, window.history?.state, aktifId);
      }
    } else if (sebelum.tampilan === TAMPILAN_ANALISA.VARIANTS && isVariantRoute(path)) {
      writeVariantHash(null, true);
      riwayatVarianRef.current = variantHistoryKey(null, window.history?.state, aktifId);
    }
  }, [aktifId, tampilan, perluPulih]);

  // Judul dan tujuan mengikuti layar aktual; laporan/draf yang pernah dipakai
  // tetap dikaitkan dengan tab agar bisa dibuka lagi setelah berpindah tab.
  useEffect(() => {
    if (perluPulih) return;
    const peralihan = peralihanTabRef.current;
    if (peralihan) {
      // Perubahan tab, layar, dan data dapat ter-render terpisah. Jangan
      // mencatat papan tab lama sebagai laporan milik tab yang baru dipilih.
      const tabBelumSiap = peralihan.asalId ? aktifId === peralihan.asalId : aktifId !== peralihan.aktifId;
      const laporanBelumSiap = peralihan.laporanId && data?.pekerjaanId !== peralihan.laporanId;
      if (tabBelumSiap || tampilan !== peralihan.tampilan || laporanBelumSiap) return;
      peralihanTabRef.current = null;
    }
    const perubahan = { tampilan };
    if (tampilan === TAMPILAN_ANALISA.BERMAIN) perubahan.laporanId = data?.pekerjaanId ?? null;
    catat(aktifId, perubahan);
  }, [tampilan, data?.pekerjaanId, aktifId, perluPulih, catat]);

  // en-croissant menyimpan tab dalam sesi peramban. Pulihkan penunjuknya,
  // sedangkan isi laporan/draf tetap dibaca dari penyimpanan pekerjaan.
  useEffect(() => {
    if (!perluPulih) return undefined;
    let hidup = true;
    const target = daftarTabRef.current.find((tab) => tab.id === aktifId);
    const asal = tampilanRef.current;
    const masihDipilih = () => hidup && tabAktifRef.current === aktifId && tampilanRef.current === asal;
    async function pulihkan() {
      try {
        await pekerjaan.init();
        if (!masihDipilih()) return;
        const path = hashAwalRef.current?.path ?? null;
        if (isVariantRoute(path)) {
          setTampilan(TAMPILAN_ANALISA.VARIANTS);
          return;
        }
        // Muat ulang tidak memindahkan pengguna dari layar nav samping yang
        // sedang dibukanya; tab tetap menyimpan fitur Papan sebagai identitas.
        if (target?.layarSamping && LAYAR_NAV_SAMPING.includes(target.layarSamping)) {
          setTampilan(target.layarSamping);
          return;
        }
        if (target?.tampilan === TAMPILAN_ANALISA.BERMAIN && target.laporanId) {
          const keadaan = pekerjaan.snapshot();
          const metadata = keadaan.daftar.find((item) => item.jenis === "laporan" && item.id === target.laporanId);
          const record = await pekerjaan.ambil(target.laporanId);
          if (!masihDipilih()) return;
          const sumberSah = record?.jenis === "laporan" && ["pgn", "fen"].includes(record.sumber?.format) && typeof record.sumber?.string === "string";
          const snapshot = sumberSah ? snapshotLaporanAman(record.snapshot) : null;
          if (snapshot) {
            setData({ ...record.sumber, pekerjaanId: record.id, pemulihan: { ...record, snapshot } });
            kePapan();
          } else if (sumberSah && record.sumber.string.trim()) {
            // Biarkan tab laporan tetap menunjuk record aslinya. Pilih tab itu
            // untuk menampilkan konfirmasi analisis ulang seperti di riwayat.
            tambah();
            setTampilan(TAMPILAN_ANALISA.PAPAN);
            pushPageWarning(setErrors,
              t(record.snapshot ? "analisa.pekerjaan.rusakJudul" : "analisa.pekerjaan.terputusJudul"),
              t(record.snapshot ? "analisa.pekerjaan.rusakUlang" : "analisa.pekerjaan.ulangIsi"));
          } else if (!metadata && !record && pekerjaan.snapshot().tersedia) {
            // Papan kosong yang belum dipakai belum mempunyai record.
            setData({ format: "fen", string: "", pekerjaanId: target.laporanId });
            kePapan();
          } else {
            // Jangan mengganti tab lama dengan papan kosong bila isi tidak
            // terbaca; pengguna dapat mencobanya lagi setelah storage pulih.
            tambah();
            setTampilan(TAMPILAN_ANALISA.PAPAN);
            pushPageError(setErrors, t("analisa.pekerjaan.rusakJudul"), t("analisa.pekerjaan.rusakIsi"));
          }
        } else if (target?.tampilan === TAMPILAN_ANALISA.IMPOR) {
          const id = await siapkanImpor(aktifId, target.drafId, masihDipilih);
          if (id && masihDipilih()) setTampilan(TAMPILAN_ANALISA.IMPOR);
        } else {
          setTampilan(target?.tampilan ?? TAMPILAN_ANALISA.PAPAN);
        }
      } catch (error) {
        console.error("Gagal memulihkan tab Analisa:", error);
        if (masihDipilih()) {
          tambah();
          setTampilan(TAMPILAN_ANALISA.PAPAN);
          pushPageError(setErrors, t("analisa.pekerjaan.rusakJudul"), t("analisa.pekerjaan.rusakIsi"));
        }
      } finally {
        if (hidup) selesaiPulih();
      }
    }
    pulihkan();
    return () => { hidup = false; };
  }, [perluPulih, aktifId, setData, setTampilan, kePapan, siapkanImpor, selesaiPulih, tambah, setErrors, t]);

  useEffect(() => {
    permintaanRef.current += 1;
    setDialog(null);
  }, [tampilan, aktifId]);

  // Menutup pemilik papan berbeda dari sekadar menyembunyikannya. Gunakan
  // jalur muatan baru agar pembatalan worker dan snapshot tetap milik Game.
  function lepaskanTab(id, gantiLaporan = false) {
    panelTerpasangRef.current.delete(id);
    pgnTabDatabaseRef.current.delete(id);
    const laporanId = daftarTabRef.current.find((tab) => tab.id === id)?.laporanId;
    if (gantiLaporan || !laporanId || laporanId !== dataRef.current?.pekerjaanId) return;
    if (daftarTabRef.current.some((tab) => tab.id !== id && tab.laporanId === laporanId)) return;
    setData({ format: "fen", string: "", pekerjaanId: buatIdPekerjaan(), awalPekerjaan: true });
  }

  async function jalankan(aksi, nomor) {
    const masihDipilih = () => nomor === permintaanRef.current && tampilanRef.current === aksi.asalTampilan && tabAktifRef.current === aksi.asalTabId &&
      (!aksi.tabTujuan || daftarTabRef.current.some((tab) => tab.id === aksi.tabTujuan));
    const tandaiTujuan = (layar, laporanId = null) => {
      if (aksi.tabTujuan) peralihanTabRef.current = { aktifId: aksi.tabTujuan, tampilan: layar, laporanId };
    };
    const pilihTujuan = () => {
      if (!aksi.tabTujuan) return;
      if (aksi.hapusId) lepaskanTab(aksi.hapusId, aksi.item?.jenis !== "draf");
      aktifkan(aksi.tabTujuan, aksi.hapusId);
    };
    if (!masihDipilih()) return;
    if (aksi.jenis === "aktif") {
      await pekerjaan.init();
      if (!masihDipilih()) return;
      // Papan yang sudah dilepas lewat X tidak boleh mengambil laporan
      // terakhir dari riwayat global secara otomatis.
      if (dataRef.current?.awalPekerjaan) {
        await jalankan({ ...aksi, jenis: "kosong", id: dataRef.current.pekerjaanId }, nomor);
        return;
      }
      const keadaan = pekerjaan.snapshot();
      if (keadaan.aktif.digunakan) {
        const item = keadaan.daftar.find((entry) => entry.id === keadaan.aktif.id);
        if (!item || ["selesai", "baru"].includes(item.status) || keadaan.aktif.berjalan) {
          tandaiTujuan(TAMPILAN_ANALISA.BERMAIN, dataRef.current?.pekerjaanId);
          pilihTujuan();
          kePapan();
          return;
        }
        await jalankan({ ...aksi, jenis: "buka", item }, nomor);
        return;
      }
      const item = keadaan.daftar.find((entry) => entry.jenis === "laporan" && entry.id === keadaan.terakhirId) ??
        keadaan.daftar.find((entry) => entry.jenis === "laporan");
      if (item) await jalankan({ ...aksi, jenis: "buka", item }, nomor);
      else {
        pekerjaan.tetapkanAktif({ id: data.pekerjaanId, digunakan: true, berjalan: false });
        tandaiTujuan(TAMPILAN_ANALISA.BERMAIN, dataRef.current?.pekerjaanId);
        pilihTujuan();
        kePapan();
      }
      return;
    }
    if (aksi.jenis === "kosong") {
      tandaiTujuan(TAMPILAN_ANALISA.BERMAIN, aksi.id);
      setData({ format: "fen", string: "", pekerjaanId: aksi.id });
      pilihTujuan();
      kePapan();
      return;
    }
    if (aksi.jenis === "muat") {
      if (aksi.lanjut) aksi.lanjut();
      else muatPartai(aksi.data);
      return;
    }
    if (aksi.jenis === "varian") {
      bukaVarian(aksi.asalTabId, `/review/${encodeURIComponent(aksi.id)}`);
      return;
    }
    if (aksi.item?.jenis === "draf") {
      const id = await siapkanImpor(aksi.tabTujuan ?? aksi.asalTabId, aksi.item.id, masihDipilih);
      if (!id || !masihDipilih()) return;
      tandaiTujuan(TAMPILAN_ANALISA.IMPOR);
      pilihTujuan();
      setTampilan(TAMPILAN_ANALISA.IMPOR);
      return;
    }
    const keadaan = pekerjaan.snapshot();
    if (!aksi.ulang && aksi.item?.id === keadaan.aktif.id && aksi.item.id === dataRef.current?.pekerjaanId && keadaan.aktif.digunakan &&
      (keadaan.aktif.berjalan || ["selesai", "baru"].includes(aksi.item.status))) {
      tandaiTujuan(TAMPILAN_ANALISA.BERMAIN, aksi.item.id);
      pilihTujuan();
      kePapan();
      return;
    }
    const record = await pekerjaan.ambil(aksi.item?.id);
    if (!masihDipilih()) return;
    if (!record || record.jenis !== "laporan" || !["pgn", "fen"].includes(record.sumber?.format) || typeof record.sumber?.string !== "string") {
      pushPageError(setErrors, t("analisa.pekerjaan.rusakJudul"), t("analisa.pekerjaan.rusakIsi"));
      return;
    }
    const snapshot = snapshotLaporanAman(record.snapshot);
    if (!aksi.ulang && !snapshot) {
      setDialog({ jenis: record.snapshot ? "rusak" : "ulang", aksi: { ...aksi, ulang: true } });
      return;
    }
    if (aksi.ulang && !record.sumber.string.trim()) {
      pushPageError(setErrors, t("analisa.pekerjaan.rusakJudul"), t("analisa.pekerjaan.rusakIsi"));
      return;
    }
    tandaiTujuan(TAMPILAN_ANALISA.BERMAIN, record.id);
    setData({
      ...record.sumber,
      pekerjaanId: record.id,
      ...(aksi.ulang ? { rekamAwal: record } : { pemulihan: { ...record, snapshot } }),
    });
    pilihTujuan();
    kePapan();
  }

  function minta(aksi) {
    const nomor = ++permintaanRef.current;
    const tindakan = { ...aksi, asalTampilan: tampilanRef.current, asalTabId: tabAktifRef.current };
    const aktif = pekerjaan.snapshot().aktif;
    const berganti = aksi.jenis === "muat" || aksi.jenis === "varian" ||
      (aksi.jenis === "buka" && aksi.item?.jenis === "laporan" && (aksi.ulang || aksi.item.id !== aktif.id || aksi.item.id !== dataRef.current?.pekerjaanId)) ||
      (aksi.jenis === "kosong" && aksi.id !== aktif.id);
    if (aktif.berjalan && berganti) {
      setDialog({ jenis: "hentikan", aksi: tindakan });
      return;
    }
    jalankan(tindakan, nomor);
  }

  function bukaPapanAnalisis(pgn) {
    const baru = tambah();
    pgnTabDatabaseRef.current.set(baru.id, pgn);
    catat(baru.id, { tampilan: TAMPILAN_ANALISA.PAPAN_ANALISIS, tampilanPapan: TAMPILAN_ANALISA.PAPAN_ANALISIS });
    peralihanTabRef.current = { asalId: tabAktifRef.current, tampilan: TAMPILAN_ANALISA.PAPAN_ANALISIS };
    setTampilan(TAMPILAN_ANALISA.PAPAN_ANALISIS);
  }

  function bukaRiwayat(item) {
    if (item.jenis !== "fitur") {
      minta({ jenis: "buka", item });
      return;
    }
    if (!Object.hasOwn(KUNCI_FITUR, item.fitur)) return;
    if (item.fitur === TAMPILAN_ANALISA.BERMAIN) {
      const laporan = pekerjaan.snapshot().daftar.find((entry) => entry.jenis === "laporan" && entry.id === item.targetId);
      minta(laporan ? { jenis: "buka", item: laporan } : { jenis: "aktif" });
    } else if (item.fitur === TAMPILAN_ANALISA.IMPOR) {
      minta({ jenis: "buka", item: { jenis: "draf", id: item.targetId } });
    } else if (item.fitur === TAMPILAN_ANALISA.VARIANTS) {
      bukaVarian(aktifId);
    } else {
      setTampilan(item.fitur);
    }
  }

  async function mintaLaporanTab(id, nomor, asalTab, asalTampilan, tujuan = {}) {
    const masihDipilih = () => nomor === permintaanRef.current && tabAktifRef.current === asalTab && tampilanRef.current === asalTampilan;
    const keadaan = pekerjaan.snapshot();
    let item = keadaan.daftar.find((entry) => entry.jenis === "laporan" && entry.id === id);
    if (!item) {
      // Metadata yang hilang bukan bukti bahwa isi juga kosong. Baca dulu
      // agar kegagalan storage atau record yatim tidak tertimpa papan baru.
      item = await pekerjaan.ambil(id);
      if (!masihDipilih()) return;
      if (!item && !pekerjaan.snapshot().tersedia) {
        pushPageError(setErrors, t("analisa.pekerjaan.rusakJudul"), t("analisa.pekerjaan.rusakIsi"));
        return;
      }
    }
    if (item && item.jenis !== "laporan") {
      pushPageError(setErrors, t("analisa.pekerjaan.rusakJudul"), t("analisa.pekerjaan.rusakIsi"));
      return;
    }
    minta(item ? { jenis: "buka", item, ...tujuan } : { jenis: "kosong", id, ...tujuan });
  }

  async function bukaLaporanAktif() {
    const nomor = ++permintaanRef.current;
    const asalTab = tabAktifRef.current;
    const asalTampilan = tampilanRef.current;
    await pekerjaan.init();
    if (nomor !== permintaanRef.current || tabAktifRef.current !== asalTab || tampilanRef.current !== asalTampilan) return;
    const id = daftarTabRef.current.find((tab) => tab.id === asalTab)?.laporanId;
    if (!id) {
      minta({ jenis: "aktif" });
    } else if (id === dataRef.current?.pekerjaanId) {
      // Papan yang masih terpasang sudah milik tab ini; jangan muat ulang.
      kePapan();
    } else {
      await mintaLaporanTab(id, nomor, asalTab, asalTampilan);
    }
  }

  async function pilihTab(id, hapusId = null) {
    const nomor = ++permintaanRef.current;
    const asalTab = tabAktifRef.current;
    const asalTampilan = tampilanRef.current;
    await pekerjaan.init();
    if (nomor !== permintaanRef.current || tabAktifRef.current !== asalTab || tampilanRef.current !== asalTampilan) return;
    const target = daftarTabRef.current.find((tab) => tab.id === id);
    if (!target || target.id === asalTab) return;
    if (target.tampilan === TAMPILAN_ANALISA.BERMAIN && target.laporanId && target.laporanId !== dataRef.current?.pekerjaanId) {
      await mintaLaporanTab(target.laporanId, nomor, asalTab, asalTampilan, { tabTujuan: id, hapusId });
    } else if (target.tampilan === TAMPILAN_ANALISA.IMPOR) {
      minta({ jenis: "buka", item: { jenis: "draf", id: target.drafId }, tabTujuan: id, hapusId });
    } else {
      if (hapusId) lepaskanTab(hapusId);
      // Layar nav samping yang sedang dibuka tab itu ikut dipulihkan, tanpa
      // mengubah fitur Papan yang menjadi identitas tab.
      const layar = target.layarSamping ?? target.tampilan;
      peralihanTabRef.current = { aktifId: id, tampilan: layar };
      aktifkan(id, hapusId);
      setTampilan(layar);
    }
  }

  function tambahTab(hapusId = null) {
    permintaanRef.current += 1;
    setDialog(null);
    if (hapusId) lepaskanTab(hapusId);
    peralihanTabRef.current = { asalId: tabAktifRef.current, tampilan: TAMPILAN_ANALISA.PAPAN };
    tambah(hapusId);
    setTampilan(TAMPILAN_ANALISA.PAPAN);
  }

  function tutupTab(id) {
    if (id !== tabAktifRef.current) {
      // Pembacaan target yang baru ditutup tidak boleh selesai belakangan
      // lalu mengganti papan pada tab yang masih aktif.
      permintaanRef.current += 1;
      lepaskanTab(id);
      hapusLain(id);
      return;
    }
    const indeks = daftarTabRef.current.findIndex((tab) => tab.id === id);
    if (daftarTabRef.current.length <= 1) {
      tambahTab(id);
      return;
    }
    const tujuan = daftarTabRef.current[indeks + 1] ?? daftarTabRef.current[indeks - 1];
    if (tujuan) pilihTab(tujuan.id, id);
  }

  // Navigasi Papan kembali ke isi terakhir tab yang dipilih. Jika pengguna
  // sudah melihat laporan dan meminta beranda, gunakan tab beranda lain (atau
  // buat tab baru) sehingga laporan yang sedang dibuka tidak tertimpa.
  bukaRuangPapanRef.current = () => {
    const aktif = daftarTabRef.current.find((tab) => tab.id === tabAktifRef.current);
    if (tampilanRef.current === TAMPILAN_ANALISA.BERMAIN) {
      const beranda = daftarTabRef.current.find((tab) => tab.id !== aktif?.id && tab.tampilan === TAMPILAN_ANALISA.PAPAN);
      if (beranda) return pilihTab(beranda.id);
      tambahTab();
      return undefined;
    }
    if (aktif?.tampilanPapan === TAMPILAN_ANALISA.BERMAIN) return bukaLaporanAktif();
    // Kembali dari Akun/Database/Engine/Pengaturan: buka lagi fitur Papan
    // terakhir tab ini (Soal Rating, Impor, Wawasan, …), bukan beranda kosong.
    // Beranda tetap terbuka bila pengguna menekan Papan dari dalam fitur Papan.
    if (LAYAR_NAV_SAMPING.includes(tampilanRef.current) && aktif?.tampilanPapan) {
      if (aktif.tampilanPapan === TAMPILAN_ANALISA.IMPOR) return keImpor();
      if (aktif.tampilanPapan !== TAMPILAN_ANALISA.PAPAN) {
        setTampilan(aktif.tampilanPapan);
        return undefined;
      }
    }
    setTampilan(TAMPILAN_ANALISA.PAPAN);
    return undefined;
  };
  /*
   * Pembuka papan untuk layar di luar ruang kerja (Pintasan, nav File).
   *
   * Tanpa argumentasi perilakunya persis seperti sebelumnya: pindah ke ruang
   * papan tab aktif lewat ref. Dengan `opsi.pgn` — dipakai layar File untuk
   * "buka partai" — satu partai dikirim ke `bukaPapanAnalisis`, yang membuat
   * TAB BARU, menaruh PGN-nya di `pgnTabDatabaseRef` (dibaca sebagai `pgnAwal`
   * saat layar tab itu dirender), dan mencatat `tampilan: papanAnalisis`.
   * Lewat ref supaya selalu memakai tutupan render terakhir; `bukaPapanAnalisis`
   * fungsi deklarasi, jadi tidak perlu masuk dependensi efek.
   */
  tindakanBukaPapanRef.current = (opsi) => {
    const pgn = typeof opsi?.pgn === "string" ? opsi.pgn : "";
    if (pgn) {
      bukaPapanAnalisis(pgn);
      return;
    }
    bukaRuangPapanRef.current?.();
  };
  useEffect(() => daftarkanPembukaPapan((opsi) => tindakanBukaPapanRef.current?.(opsi)), [daftarkanPembukaPapan]);

  // Escape dan tombol kembali memakai laporan milik tab ini, bukan laporan
  // global terakhir yang mungkin sedang ditampilkan oleh tab lain.
  kembaliPapanRef.current = bukaLaporanAktif;
  useEffect(() => {
    if (tampilan === TAMPILAN_ANALISA.BERMAIN || perluPulih) return undefined;
    const tekan = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector('[role="alertdialog"][data-state="open"]') && !document.querySelector('dialog[open]')) {
        void kembaliPapanRef.current?.();
      }
    };
    document.addEventListener("keydown", tekan);
    return () => document.removeEventListener("keydown", tekan);
  }, [tampilan, perluPulih]);

  const wadahDialog = typeof document === "undefined" ? undefined : document.querySelector(".analisa-root") ?? undefined;
  // Saat memulihkan sesi, layar awal masih Papan meski tab tersimpan mungkin
  // menunjuk fitur atau layar nav samping. Ikuti tujuan tersimpan agar bilah
  // tidak sempat berkedip sebelum pemulihan selesai.
  const tabTersimpan = perluPulih ? daftarTab.find((tab) => tab.id === aktifId) : null;
  const layarBilah = tabTersimpan ? tabTersimpan.layarSamping ?? tabTersimpan.tampilan : tampilan;
  const tabTerlihat = tampilkanBilahTab(layarBilah);
  return (
    <main className="flex min-h-0 min-w-0 w-full flex-1 flex-col">
      {tabTerlihat ? (
        <TabBar
          daftar={daftarTab}
          aktifId={aktifId}
          sibuk={perluPulih}
          tampilanAktif={perluPulih ? null : tampilan}
          onPilih={pilihTab}
          onTutup={tutupTab}
          onTambah={() => tambahTab()}
        />
      ) : null}
      <div id="konten-tab-kerja" role={tabTerlihat ? "tabpanel" : undefined} aria-labelledby={tabTerlihat ? `tab-kerja-${aktifId}` : undefined} aria-busy={perluPulih || undefined} className="relative flex min-h-0 w-full flex-1 flex-col">
        {children}
        {perluPulih ? (
          <div role="status" className="absolute inset-0 z-[900] grid place-items-center bg-backgroundBoxDarker text-sm text-foregroundGrey">
            {t("analisa.tabKerja.memulihkan")}
          </div>
        ) : null}
        {daftarTab.flatMap((tab) => {
          if (perluPulih) return [];
          const panel = [...(panelTerpasangRef.current.get(tab.id) ?? [])];
          if (tab.id === aktifId && tampilan !== TAMPILAN_ANALISA.BERMAIN && !panel.includes(tampilan)) panel.push(tampilan);
          const akunTab = [tab.akun, (akun) => catat(tab.id, { akun })];
          return panel.map((layar) => {
            const aktif = tab.id === aktifId && tampilan === layar;
            const masihAktif = () => tabAktifRef.current === tab.id && tampilanRef.current === layar;
            // `hidden` sudah mencegah fokus saat panel tidak aktif. Jangan
            // melepas tabindex dari elemen yang sedang fokus: peramban
            // melakukan kerja fokus/tata letak sinkron saat Escape.
            return (
              <div
                key={`${tab.id}:${layar}`}
                ref={aktif ? lapisanRef : null}
                tabIndex={-1}
                hidden={!aktif}
                data-uji={`layar-${layar}`}
                data-layar={layar}
                className="absolute inset-0 z-[900] min-h-0 overflow-y-auto overflow-x-hidden bg-backgroundBoxDarker outline-none"
              >
                <PanelAktifContext.Provider value={aktif}>
                  <Suspense fallback={<div className="h-full min-h-0 w-full bg-backgroundBox" />}>
                    {layar === TAMPILAN_ANALISA.PAPAN ? (
                      <LayarPapan
                        onMainCatur={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.MAIN_CATUR); }}
                        onPlayBots={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.PLAY_BOTS); }}
                        onPapanAnalisis={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.PAPAN_ANALISIS); }}
                        onReport={() => { void bukaLaporanAktif(); }}
                        onImpor={keImpor}
                        onTekaTeki={(mode) => {
                          // Mode adalah identitas tab ini: disimpan pada tab
                          // supaya dua tab bisa membuka mode berbeda dan judul
                          // tab mengikuti mode (mode "Soal Rating" juga memakai
                          // rentang rating pemain). Preferensi global hanya
                          // menjadi nilai awal untuk tab baru berikutnya.
                          if (mode) {
                            catat(tab.id, { modeTekaTeki: mode });
                            tulis("puzzleMode", mode);
                          }
                          if (masihAktif()) setTampilan(TAMPILAN_ANALISA.TEKA_TEKI);
                        }}
                        onDeteksiEngine={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.DETEKSI_ENGINE); }}
                        onTuringTest={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.TURING_TEST); }}
                        onHandBrain={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.HAND_BRAIN); }}
                        onRepertoar={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.REPERTOAR); }}
                        onKuisCatur={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.KUIS_CATUR); }}
                        onVariants={() => { if (masihAktif()) bukaVarian(tab.id); }}
                        onLearn={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.LEARN); }}
                        onWawasan={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.WAWASAN); }}
                        onBukaPekerjaan={bukaRiwayat}
                      />
                    ) : null}
                    {layar === TAMPILAN_ANALISA.MAIN_CATUR ? <LayarMainCatur aktif={aktif} tabId={tab.id} onAnalisa={(pgn) => { if (masihAktif() && pgn) bukaPapanAnalisis(pgn); }} /> : null}
                    {layar === TAMPILAN_ANALISA.PLAY_BOTS ? <LayarPlayBots aktif={aktif} tabId={tab.id} onAnalisa={(pgn) => { if (masihAktif() && pgn) bukaPapanAnalisis(pgn); }} onPengaturan={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.PENGATURAN); }} /> : null}
                    {layar === TAMPILAN_ANALISA.PAPAN_ANALISIS ? (
                      <LayarPapanAnalisis
                        aktif={aktif}
                        pgnAwal={pgnTabDatabaseRef.current.get(tab.id)}
                        onBukaPartaiDatabase={(pgn) => {
                          if (!masihAktif()) return;
                          bukaPapanAnalisis(pgn);
                        }}
                        onKelolaEngine={() => {
                          if (masihAktif()) setTampilan(TAMPILAN_ANALISA.ENGINE);
                        }}
                        onNarrationVideo={onNarrationVideo}
                        onMusicVideo={onMusicVideo}
                      />
                    ) : null}
                    {layar === TAMPILAN_ANALISA.AKUN ? (
                      <LayarAkun aktif={aktif} akunTab={akunTab} onAkunDihapus={hapusAkunTerpilih} />
                    ) : null}
                    {/* Layar File masih statis: tidak butuh konteks tab/pekerjaan. */}
                    {layar === TAMPILAN_ANALISA.FILE ? <LayarFile /> : null}
                    {layar === TAMPILAN_ANALISA.BANTUAN ? <LayarBantuan /> : null}
                    {layar === TAMPILAN_ANALISA.PENGATURAN ? <LayarPengaturan aktif={aktif} /> : null}
                    {layar === TAMPILAN_ANALISA.TEKA_TEKI ? (
                      <LayarTekaTeki
                        modeAwal={tab.modeTekaTeki}
                        onMode={(mode) => catat(tab.id, { modeTekaTeki: mode })}
                        onAnalisa={(pgn) => { if (pgn) muatPartai({ format: "pgn", string: pgn }); }}
                      />
                    ) : null}
                    {layar === TAMPILAN_ANALISA.DETEKSI_ENGINE ? (
                      <LayarDeteksiEngine aktif={aktif} akunTab={akunTab} onBukaAkun={() => { if (masihAktif()) keAkun(); }} />
                    ) : null}
                    {layar === TAMPILAN_ANALISA.TURING_TEST ? <LayarTuring aktif={aktif} /> : null}
                    {layar === TAMPILAN_ANALISA.HAND_BRAIN ? <LayarHandBrain aktif={aktif} /> : null}
                    {layar === TAMPILAN_ANALISA.REPERTOAR ? <LayarRepertoar aktif={aktif} onKembali={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.PAPAN); }} onJelajah={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.PAPAN_ANALISIS); }} /> : null}
                    {layar === TAMPILAN_ANALISA.KUIS_CATUR ? <LayarKuisCatur aktif={aktif} /> : null}
                    {layar === TAMPILAN_ANALISA.VARIANTS ? <LayarVariants aktif={aktif} tabId={tab.id} lokasi={tab.lokasiVarian} onNavigasi={navigasiVarian} onPengaturan={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.PENGATURAN); }} /> : null}
                    {layar === TAMPILAN_ANALISA.LEARN ? <LayarLearn aktif={aktif} bahasa={bahasa} onBeranda={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.PAPAN); }} onPengaturan={() => { if (masihAktif()) setTampilan(TAMPILAN_ANALISA.PENGATURAN); }} /> : null}
                    {layar === TAMPILAN_ANALISA.WAWASAN ? <LayarWawasan aktif={aktif} akunTab={akunTab} /> : null}
                    {layar === TAMPILAN_ANALISA.BASIS_DATA ? (
                      <LayarDatabase
                        aktif={aktif}
                        onTutup={() => { if (masihAktif()) void bukaLaporanAktif(); }}
                        onBukaAkun={() => { if (masihAktif()) keAkun(); }}
                        onAnalisa={(partai) => {
                          if (masihAktif()) minta({ jenis: "muat", data: partai });
                          return false;
                        }}
                      />
                    ) : null}
                    {layar === TAMPILAN_ANALISA.ENGINE ? <LayarEngine aktif={aktif} /> : null}
                    {layar === TAMPILAN_ANALISA.IMPOR ? (
                      <LayarImpor
                        onTutup={() => { if (masihAktif()) void bukaLaporanAktif(); }}
                        onImpor={muatPartai}
                        onSebelumImpor={(lanjut) => { if (masihAktif()) minta({ jenis: "muat", lanjut }); }}
                        drafId={tab.drafId}
                        onDrafId={(id) => catat(tab.id, { drafId: id })}
                      />
                    ) : null}
                  </Suspense>
                </PanelAktifContext.Provider>
              </div>
            );
          });
        })}
        <DialogKonfirmasi
          terbuka={Boolean(dialog)} onTerbuka={(terbuka) => { if (!terbuka) setDialog(null); }} wadah={wadahDialog}
          judul={t(dialog?.jenis === "hentikan" ? "analisa.pekerjaan.hentikanJudul" : dialog?.jenis === "rusak" ? "analisa.pekerjaan.rusakJudul" : "analisa.pekerjaan.terputusJudul")}
          deskripsi={t(dialog?.jenis === "hentikan" ? "analisa.pekerjaan.hentikanIsi" : dialog?.jenis === "rusak" ? "analisa.pekerjaan.rusakUlang" : "analisa.pekerjaan.ulangIsi")}
          labelBatal={t("analisa.akun.batal")}
          labelAksi={t(dialog?.jenis === "hentikan" ? "analisa.pekerjaan.hentikanLanjut" : "analisa.pekerjaan.ulang")}
          dataUjiAksi="pekerjaan-konfirmasi"
          onAksi={() => {
            const aksi = dialog?.aksi;
            setDialog(null);
            if (aksi) jalankan(aksi, ++permintaanRef.current);
          }}
        />
      </div>
    </main>
  );
}

// Lapisan bisa berganti tanpa membangun ulang seluruh pohon papan yang tetap
// mounted. Mode sejajar mengikuti ruang <main>, bukan lebar viewport.
const IsiPapan = memo(function IsiPapan({ wadahRef }) {
  const isiRef = useRef(null);
  const ukuran = useUkuranArea(wadahRef, isiRef);
  return (
    <div ref={isiRef} data-panel-sejajar={Boolean(ukuran?.sejajar)} className="group/papan flex h-full w-full flex-col items-center justify-start gap-3 overflow-y-auto p-2 pb-1 data-[panel-sejajar=true]:flex-row data-[panel-sejajar=true]:[justify-content:safe_center] data-[panel-sejajar=true]:gap-4 data-[panel-sejajar=true]:overflow-visible data-[panel-sejajar=true]:p-3 data-[panel-sejajar=true]:pb-1">
      <div className="flex h-full min-h-fit w-min flex-col navTop:flex-row group-data-[panel-sejajar=true]/papan:gap-4 gap-[6px]">
        <Game wadah={wadahRef} ukuranWadah={ukuran} />
        <BoardMenu />
        <div className="bg-backgroundBox flex-row justify-center rounded-borderRoundness w-full navTop:hidden flex h-12">
          <div className="max-w-[500px] w-full flex flex-row justify-center scale-75">
            <GameButtons />
          </div>
        </div>
      </div>
      <Menu />
    </div>
  );
});

export default function AreaKerja({ onNarrationVideo, onMusicVideo } = {}) {
  const { t } = useI18n();
  const [tampilan, setTampilan] = useTampilan();
  const { bukaImpor, aktifId, perluPulih } = useTabKerja();

  const wadahRef = useRef(null);
  const lapisanRef = useRef(null);
  const awalRef = useRef(true);
  const tabSebelumnyaRef = useRef(aktifId);

  const kePapan = useCallback(
    () => setTampilan(TAMPILAN_ANALISA.BERMAIN),
    [setTampilan],
  );

  const keAkun = useCallback(
    () => setTampilan(TAMPILAN_ANALISA.AKUN),
    [setTampilan],
  );

  const keImpor = useCallback(
    () => { void bukaImpor(); },
    [bukaImpor],
  );

  const papanAktif = tampilan === TAMPILAN_ANALISA.BERMAIN;

  /*
   * Fokus mengikuti layar: saat lapisan non-papan muncul, fokus dibawa ke
   * lapisan supaya pembaca layar mengumumkannya dan tombol Tab mulai dari
   * dalamnya (bukan tersesat di papan `invisible` yang tak bisa difokus).
   * Render pertama dilewati — pengguna belum berpindah ke mana-mana.
   */
  useEffect(() => {
    const bergantiTab = tabSebelumnyaRef.current !== aktifId;
    tabSebelumnyaRef.current = aktifId;
    if (awalRef.current) {
      awalRef.current = false;
      return;
    }
    // Saat memilih tab Papan, fokus tetap di bilah untuk navigasi panah.
    // Menu bilah samping (tanpa bilah tab) perlu memindahkan fokus ke layar
    // meskipun perpindahannya berasal dari pemilihan tab; fitur Papan tetap
    // memakai bilah tab sehingga fokus mengikuti pemilihan tab seperti biasa.
    if (!papanAktif && (!bergantiTab || !tampilkanBilahTab(tampilan))) {
      lapisanRef.current?.focus({ preventScroll: true });
    } else if (papanAktif && !bergantiTab) {
      // Kembali dari fitur (mis. Escape) menyembunyikan elemen yang fokus.
      // Kembalikan fokus ke tab hanya bila tidak ada kontrol lain yang aktif.
      const fokus = document.activeElement;
      if (!fokus || fokus === document.body || fokus.closest?.("[data-layar][hidden]")) {
        document.getElementById?.(`tab-kerja-${aktifId}`)?.focus({ preventScroll: true });
      }
    }
  }, [tampilan, papanAktif, aktifId]);

  return (
    <div className="relative flex h-full min-h-0 min-w-0 w-full flex-1 flex-col">
      <PeringatanPenyimpanan />
      <PeringatanSesiTab />
      <LapisanLayar
        tampilan={tampilan}
        lapisanRef={lapisanRef}
        kePapan={kePapan}
        keAkun={keAkun}
        keImpor={keImpor}
        onNarrationVideo={onNarrationVideo}
        onMusicVideo={onMusicVideo}
      >
        <div
          ref={wadahRef}
          data-wadah-papan=""
          aria-hidden={papanAktif && !perluPulih ? undefined : true}
          className={`relative h-full min-w-0 w-full overflow-x-hidden ${papanAktif && !perluPulih ? "overflow-y-auto" : "invisible overflow-hidden"}`}
        >
          <h1 className="sr-only">{t("analisa.nav.play")}</h1>
          <IsiPapan wadahRef={wadahRef} />
        </div>

        {/*
         * Sengaja dipasang SETELAH <main>: efek anak berjalan sesuai urutan
         * mount, dan <PenitipPgn> dulu dieksekusi sesudah efek milik <Game>
         * (ia berada di komponen induk, yang efeknya menyusul anak). Menaruhnya
         * sebelum <main> membalik urutan itu dan membuat posisi awal sempat
         * tampil sebelum PGN titipan dipasang.
         */}
        <PenitipPgn />
        <PencatatFitur tampilan={tampilan} />
      </LapisanLayar>
    </div>
  );
}
