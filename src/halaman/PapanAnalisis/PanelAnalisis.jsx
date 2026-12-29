import Notifikasi from "../../components/ui/Notifikasi.jsx";
import { boardThemes, ConfigContext, tulis } from "../../modul/sesi/preferensi.js";
import useNamaPembukaan from "./logika/useNamaPembukaan.js";
import PanelNotasi from "./komponen/notasi/PanelNotasi.jsx";
import PanelEditorPosisi from "./komponen/editor/PanelEditorPosisi.jsx";
import PanelReport from "./komponen/analisis/PanelReport.jsx";
import PanelVideo from "./komponen/video/PanelVideo.jsx";
import PanelPengaturanMesin from "./komponen/analisis/PanelPengaturanMesin.jsx";
import PanelPengaturanPapan from "./komponen/analisis/PanelPengaturanPapan.jsx";
import PanelEngine from "./komponen/analisis/PanelEngine.jsx";
import PanelAnotasi from "./komponen/anotasi/PanelAnotasi.jsx";
import PanelInfo from "./komponen/info/PanelInfo.jsx";
import PanelDatabase from "./komponen/database/PanelDatabase.jsx";
import { useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Database,
  FileText,
  Info,
} from "lucide-react";
import { IkonMagnifierChecker } from "../../components/svg/index.js";
import { tekanPanahTab } from "../../components/ui/navigasi/index.js";
import { DAFTAR_ENGINE, cariEngine } from "../../modul/analisis/mesin.js";
import { KonteksMesin } from "../../modul/sesi/mesin.js";
import { skorPutih } from "./logika/analisaPapan.js";
import { hitungPenilaianReport } from "./logika/penilaianReport.js";
import { saringPgn } from "./posisi.js";
import { eksporInfoPgn } from "./logika/infoPartai.js";
import { gambarPapan, unduhKanvas, unduhTeks } from "./logika/tangkapanPapan.js";
import { beriPrefiks, hapusMarkah, hapusTautan, sisipkanMarkah } from "./logika/anotasi.js";
import { hasilPermainan } from "./logika/peraturan.js";
import { useDatabaseLokal } from "./database/useDatabaseLokal.js";
import { useDatabaseLichess, KECEPATAN_LICHESS, RATING_LICHESS } from "./database/useDatabaseLichess.js";
import { useDatabasePembukaan } from "./database/useDatabasePembukaan.js";
import { useI18n } from "../../lib/i18n.jsx";
import { pgnGaris } from "./database/pembukaan.js";
import { salinTeks } from "../../lib/clipboard.js";

const tombol =
  "flex h-9 items-center justify-center rounded border border-border bg-backgroundBoxBox px-3 text-xs text-foreground transition-colors hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50";
const ikon =
  "grid h-8 w-8 shrink-0 place-items-center rounded text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50";
const navTombol =
  "grid place-items-center rounded border border-border bg-backgroundBox text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted";
const input =
  "min-w-0 rounded border border-border bg-backgroundBoxBox px-3 py-2 text-xs text-foreground placeholder:text-foregroundGrey focus-visible:outline focus-visible:outline-1 focus-visible:outline-backgroundBoxBoxHighlighted";
const kartu = "overflow-hidden rounded border border-border bg-backgroundBox";

const stripTombol = (aktif) =>
  `border-l-2 px-2 py-2.5 text-center text-xs font-medium transition-colors ${
    aktif
      ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHover text-foreground"
      : "border-transparent text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"
  }`;

const KUNCI_TOKEN_LICHESS = "maestro.lichess.apiToken";

function bacaTokenLichess() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return "";
    return window.localStorage.getItem(KUNCI_TOKEN_LICHESS) ?? "";
  } catch {
    return "";
  }
}

function simpanTokenLichess(nilai) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    const bersih = String(nilai ?? "").trim();
    if (bersih) window.localStorage.setItem(KUNCI_TOKEN_LICHESS, bersih);
    else window.localStorage.removeItem(KUNCI_TOKEN_LICHESS);
  } catch {
    // Penyimpanan opsional; input tetap bekerja untuk sesi ini.
  }
}

function simpanBooleanPreferensi(kunci, setNilai, nilai) {
  tulis(kunci, String(Number(Boolean(nilai))));
  setNilai?.(Boolean(nilai));
}

function Strip({ items, nilai, pilih, label }) {
  return (
    <div className="flex w-[74px] shrink-0 flex-col border-l border-border bg-backgroundBox">
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => pilih(item)}
          aria-pressed={nilai === item}
          className={stripTombol(nilai === item)}
        >
          {label(item)}
        </button>
      ))}
    </div>
  );
}

export default function PanelAnalisis({
  aktif = true,
  headers = {}, onHeaders, onPerbaruiPgn, onPerbaruiFen,
  label,
  labelPenilaian,
  riwayat,
  indeks,
  navigasi,
  onResetPapan,
  balik,
  peraturan,
  onKelolaEngine,
  engineDiizinkan = false, onIzinEngine,
  analisa = { baris: [], kedalaman: 0, menghitung: false, galat: "" },
  multiPv = 3,
  orientasi = "w",
  panah = [], panahBalasanArr = [],
  tampilPanah = true,
  onTampilPanah,
  tampilkanBidak = true,
  onTampilkanBidak,
  laporan,
  kunciPengaturan,
  grafikLive = [],
  akurasiLive,
  onUbahLangkah,
  editor, onMulaiEditor, onTutupEditor, onTeksEditor, onDraftEditor, onPilihBidakEditor, onResetEditor, onMulaiDariEditor, onJatuhBidakEditor,
  onBukaPartaiDatabase, onLangkahDatabase, onLangkahAnalisis, onHoverBaris,
  onNarrationVideo, onMusicVideo,
}) {
  const [tab, setTab] = useState("analisis");
  const [sub, setSub] = useState("engine");
  const [dbSub, setDbSub] = useState("statistik");
  const [sumber, setSumber] = useState("lokal");
  const [databaseDipilih, setDatabaseDipilih] = useState("pembukaan");
  const [kecepatan, setKecepatan] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");
  const [tokenInput, setTokenInput] = useState(bacaTokenLichess);
  const [tokenTerpakai, setTokenTerpakai] = useState(bacaTokenLichess);
  const terapkanToken = (nilai) => {
    const bersih = String(nilai ?? "").trim();
    setTokenInput(bersih);
    setTokenTerpakai(bersih);
    simpanTokenLichess(bersih);
  };
  const [grafik, setGrafik] = useState("cp");
  const [nagTambahan, setNagTambahan] = useState(false);
  const [daftarEngine, setDaftarEngine] = useState(false);
  const [sematkan, setSematkan] = useState(false);
  const [duaKolom, setDuaKolom] = useState(false);
  const [pohon, setPohon] = useState(false);
  const [opsiPgn, setOpsiPgn] = useState({ komentar: true, glif: true, variasi: true, markupTambahan: true });
  const pgnInfo = useMemo(() => saringPgn(eksporInfoPgn(riwayat, headers), opsiPgn), [riwayat, headers, opsiPgn]);
  const [pgnDraftInfo, setPgnDraftInfo] = useState(pgnInfo);
  const fenInfo = riwayat[indeks].fen;
  const [fenDraftInfo, setFenDraftInfo] = useState(fenInfo);
  const [galatInfo, setGalatInfo] = useState("");
  useEffect(() => { setPgnDraftInfo(pgnInfo); }, [pgnInfo]);
  useEffect(() => { setFenDraftInfo(fenInfo); }, [fenInfo]);
  function terapkanInfo(jenis) {
    try {
      if (jenis === "fen") onPerbaruiFen(fenDraftInfo);
      else onPerbaruiPgn(pgnDraftInfo);
      setGalatInfo("");
    } catch (e) {
      setGalatInfo(label(e.message === "variasiBelumDidukung" ? e.message : "infoTidakValid"));
    }
  }

  const [pesan, setPesan] = useState(null);
  const config = useContext(ConfigContext);
  const temaPapan = config?.boardTheme?.[0] ?? 0;
  const setBidak = config?.pieceSet?.[0] ?? "cburnett";
  const pratinjauHoverAktif = config?.previewBoardOnHover?.[0] ?? false;
  const [showEvaluationBar, setShowEvaluationBar] = config?.showEvaluationBar ?? [true, () => {}];
  const [showMoveBadge, setShowMoveBadge] = config?.showMoveBadge ?? [true, () => {}];
  const [showEngineLine, setShowEngineLine] = config?.showEngineLine ?? [true, () => {}];
  const [panahBalasan, setPanahBalasan] = config?.panahBalasan ?? [true, () => {}];
  const [tujuanBidak, setTujuanBidak] = config?.tujuanBidak ?? [true, () => {}];
  const id = useId();
  const posisi = riwayat[indeks];
  const database = useDatabaseLokal({ aktif: aktif && sumber === "lokal" && databaseDipilih === "grandmaster", fen: posisi.fen, onBuka: onBukaPartaiDatabase });
  const databaseLichess = useDatabaseLichess({ aktif: aktif && tab === "database" && sumber !== "lokal", sumber, fen: posisi.fen, kecepatan, rating: ratingFilter, token: tokenTerpakai });
  const pembukaanMode = sumber === "lokal" && databaseDipilih === "pembukaan";
  const movesUci = useMemo(() => riwayat.slice(1, indeks + 1).filter((e) => e?.from).map((e) => e.from + e.to + (e.promotion ?? "")), [riwayat, indeks]);
  const pembukaan = useDatabasePembukaan({ aktif: aktif && tab === "database" && pembukaanMode, moves: movesUci });
  const bukaGaris = (garis) => onBukaPartaiDatabase?.(pgnGaris(garis));
  const pilihanKecepatan = [{ id: "", label: label("semua") }, ...KECEPATAN_LICHESS.slice(1).map((k) => ({ id: k, label: k[0].toUpperCase() + k.slice(1) }))];
  const pilihanRating = [{ id: "", label: label("semua") }, ...RATING_LICHESS.slice(1).map((r, i, daftar) => ({ id: r, label: i === daftar.length - 1 ? `${r}+` : `${r}–${Number(daftar[i + 1]) - 1}` }))];
  const bisaAnotasi = indeks > 0;
  const nagAktif = posisi?.nag ?? "";
  const statistikReport = useMemo(() => hitungPenilaianReport(laporan?.keadaan?.data?.penilaian), [laporan?.keadaan?.data?.penilaian]);
  const keadaanLaporan = laporan?.keadaan ?? null;
  const dataLaporan = keadaanLaporan?.data ?? null;
  const laporanJalan = keadaanLaporan?.status === "jalan";
  const refKomentar = useRef(null);
  const seretPalet = useRef(null);
  const abaikanKlikPalet = useRef(false);
  const [, giliran] = posisi.fen.split(" ");
  const rokade = editor?.draft.rokade ?? "-";
  // Konteks engine bisa saja tidak tersedia (mis. pratinjau/test tanpa
  // <MesinProvider>); kontrol engine lalu tampil nonaktif, bukan melempar galat.
  const mesin = useContext(KonteksMesin);
  const { t } = useI18n();
  const opsiMesin = mesin?.opsi;
  const ubahOpsi = mesin?.ubahOpsi;
  const linesAktif = Number.isFinite(opsiMesin?.multiPv) ? opsiMesin.multiPv : multiPv;
  const hashMb = Number.isFinite(opsiMesin?.hash) ? opsiMesin.hash : 16;
  const HASH_MIN = 16;
  const HASH_MAKS = 128;
  const [hashGeser, setHashGeser] = useState(hashMb);
  useEffect(() => { setHashGeser(hashMb); }, [hashMb]);
  const persenHash = Math.round(((hashGeser - HASH_MIN) / (HASH_MAKS - HASH_MIN)) * 100);
  const opsiMode = opsiMesin?.mode === "waktu" || opsiMesin?.mode === "node" ? opsiMesin.mode : "kedalaman";
  const movetimeSaatIni = Number.isFinite(opsiMesin?.movetime) ? opsiMesin.movetime : null;
  const statusEngine = engineDiizinkan ? (mesin?.status ?? "mati") : "mati";
  const engineSiap = statusEngine === "siap";
  const engineMemuat = statusEngine === "memuat";
  const engineLabel = cariEngine(mesin?.idEngine).label;
  const statistik = engineSiap ? analisa.statistik : null;
  const skor = statistik ? skorPutih(statistik, giliran) : "";

  function gantiModeCari(nilai) {
    if (nilai !== "kedalaman" && nilai !== "waktu" && nilai !== "node") return;
    ubahOpsi?.({ mode: nilai, movetime: nilai === "waktu" ? (movetimeSaatIni ?? 4000) : null });
  }
  // Slider hash: tampilan live, commit ke engine + localStorage saat lepas
  // (Set Option Hash di Stockfish mengalokasikan tabel ulang, jadi jangan
  // dipanggil di tiap event drag).
  function terapkanHash() {
    if (!ubahOpsi || hashGeser === hashMb) return;
    ubahOpsi({ hash: hashGeser });
  }
  const terpasang = useRef(true);
  const aktifRef = useRef(aktif);
  aktifRef.current = aktif;
  useEffect(() => {
    terpasang.current = true;
    return () => { terpasang.current = false; };
  }, []);
  useEffect(() => {
    if (aktif) return;
    setPesan(null);
  }, [aktif]);
  function beriPesan(teks) {
    if (!terpasang.current || !aktifRef.current) return;
    setPesan({ teks, jenis: "info" });
  }
  async function salinDenganPesan(teks) {
    beriPesan(label(await salinTeks(teks) ? "tersalin" : "salinGagal"));
  }
  function ubah(patch) {
    if (!bisaAnotasi) return;
    onUbahLangkah?.(patch);
  }
  function pulihkanSeleksi(mulai, akhir) {
    const el = refKomentar.current;
    if (!el) return;
    const pulih = () => {
      try {
        el.focus();
        el.setSelectionRange(mulai, akhir);
      } catch {
        // Textarea sudah dilepas dari dokumen; tidak ada seleksi untuk dipulihkan.
      }
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(pulih);
    else pulih();
  }
  function sisip(kiri, kanan = kiri, prefiks = false) {
    if (!bisaAnotasi) return;
    const el = refKomentar.current;
    const teks = posisi?.komentar ?? "";
    const awal = el?.selectionStart ?? teks.length;
    const akhir = el?.selectionEnd ?? teks.length;
    const hasil = prefiks
      ? beriPrefiks(teks, awal, kiri)
      : sisipkanMarkah(teks, awal, akhir, kiri, kanan);
    onUbahLangkah?.({ komentar: hasil.teks });
    pulihkanSeleksi(hasil.mulai, hasil.akhir);
  }
  function buangFormat(hanyaTautan = false) {
    if (!bisaAnotasi) return;
    const el = refKomentar.current;
    const teks = posisi?.komentar ?? "";
    const hasil = (hanyaTautan === true ? hapusTautan : hapusMarkah)(teks, el?.selectionStart ?? 0, el?.selectionEnd ?? teks.length);
    onUbahLangkah?.({ komentar: hasil.teks });
    pulihkanSeleksi(hasil.mulai, hasil.akhir);
  }
  async function ambilTangkapan() {
    try {
      const kanvas = await gambarPapan({
        fen: posisi.fen,
        orientasi,
        tema: temaPapan,
        setBidak,
        panah: tampilPanah ? panah : [],
      });
      beriPesan(await unduhKanvas(kanvas) ? label("tersimpan") : label("tangkapGagal"));
    } catch {
      beriPesan(label("tangkapGagal"));
    }
  }
  function simpanPgn() {
    const isi = saringPgn(eksporInfoPgn(riwayat, headers), opsiPgn);
    try { beriPesan(label(unduhTeks(`${isi}\n`, "papan-analisis.pgn") ? "tersimpan" : "simpanGagal")); }
    catch { beriPesan(label("simpanGagal")); }
  }
  async function bagikan() {
    await salinDenganPesan(saringPgn(eksporInfoPgn(riwayat, headers), opsiPgn));
  }

  function jalankanEngine() {
    if (!mesin || engineMemuat) return;
    // Sakelar mengatur izin pencarian lokal, bukan worker bersama. Status siap
    // harus dibaca dari provider: `statusEngine` sengaja disamarkan menjadi
    // mati ketika izin lokal off. Jika pencarian mati karena worker gagal,
    // klik berikutnya mencoba startup lagi tanpa pernah mematikan worker Report.
    if (engineSiap) {
      onIzinEngine?.(false);
      return;
    }
    onIzinEngine?.(true);
    if (mesin.status === "siap") return;
    try {
      Promise.resolve(mesin.siapkan()).catch(() => onIzinEngine?.(false));
    } catch {
      onIzinEngine?.(false);
    }
  }
  const unavailable = label("belumTerhubung");
  const tabs = [
    ["analisis", IkonMagnifierChecker, 16],
    ["database", Database, 14],
    ["anotasi", FileText, 14],
    ["info", Info, 14],
  ];
  const namaPembukaan = useNamaPembukaan({ riwayat, indeks, aktif });
  const judulNotasi = indeks === 0 ? label("posisiAwal") : namaPembukaan || label("pembukaanBelumDikenali");
  const hasil = hasilPermainan(peraturan);
  return (
    <aside
      className="flex w-full min-w-0 flex-col gap-2.5 lg:min-h-0 lg:w-[560px] lg:flex-none xl:w-[600px]"
      aria-label={label("panel")}
    >
      <Notifikasi pesan={pesan} aktif={aktif} onTutup={() => setPesan(null)} />
      <section className={`flex min-h-[300px] flex-col lg:min-h-0 lg:flex-1 ${kartu}`}>
        <div
          role="tablist"
          aria-label={label("panel")}
          onKeyDown={tekanPanahTab}
          className="grid shrink-0 grid-cols-4 border-b border-border"
        >
          {tabs.map(([v, Icon, iconSize]) => (
            <button
              key={v}
              type="button"
              role="tab"
              id={`${id}-${v}`}
              aria-controls={`${id}-panel`}
              aria-selected={tab === v}
              tabIndex={tab === v ? 0 : -1}
              onClick={() => setTab(v)}
              className={`flex min-w-0 items-center justify-center gap-2 border-b-2 px-1 py-2 text-[12.5px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted ${
                tab === v
                  ? "border-backgroundBoxBoxHighlighted text-foreground"
                  : "border-transparent text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"
              }`}
            >
              <Icon size={iconSize} />
              <span className="truncate">{label(v)}</span>
            </button>
          ))}
        </div>

        <div
          id={`${id}-panel`}
          role="tabpanel"
          aria-labelledby={`${id}-${tab}`}
          tabIndex={0}
          className="min-h-0 flex-1 overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted"
        >
          {tab === "analisis" && (
            <div className="flex h-full min-h-[260px]">
              <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
                {sub === "engine" && (
                  <PanelEngine
                    fen={posisi.fen}
                    setBidak={setBidak}
                    tampilPanah={tampilPanah}
                    onTampilPanah={onTampilPanah}
                    analisa={analisa}
                    tampilGarisEngine={showEngineLine}
                    daftarEngine={daftarEngine}
                    editor={editor}
                    engineLabel={engineLabel}
                    engineMemuat={engineMemuat}
                    engineSiap={engineSiap}
                    jalankanEngine={jalankanEngine}
                    label={label}
                    mesin={mesin}
                    onHoverBaris={onHoverBaris}
                    onKelolaEngine={onKelolaEngine}
                    onLangkahAnalisis={onLangkahAnalisis}
                    sematkan={sematkan}
                    setDaftarEngine={setDaftarEngine}
                    setSematkan={setSematkan}
                    setSub={setSub}
                    skor={skor}
                    statistik={statistik}
                    statusEngine={statusEngine}
                    sub={sub}
                    unavailable={unavailable}
                    DAFTAR_ENGINE={DAFTAR_ENGINE}
                    cariEngine={cariEngine}
                    gaya={{ kartu, ikon, tombol }}
                  />
                )}

                {sub === "setting" && (
                  <>
                    <PanelPengaturanMesin
                      opsiMode={opsiMode}
                      gantiModeCari={gantiModeCari}
                      ubahOpsi={ubahOpsi}
                      t={t}
                      unavailable={unavailable}
                      label={label}
                      linesAktif={linesAktif}
                      HASH_MIN={HASH_MIN}
                      HASH_MAKS={HASH_MAKS}
                      hashGeser={hashGeser}
                      setHashGeser={setHashGeser}
                      terapkanHash={terapkanHash}
                      persenHash={persenHash}
                    />
                    <PanelPengaturanPapan
                      t={t}
                      evaluationBar={showEvaluationBar}
                      engineLine={showEngineLine}
                      suggestionArrow={tampilPanah}
                      replyArrow={panahBalasan}
                      moveBadge={showMoveBadge}
                      moveFeedback={tujuanBidak}
                      onEvaluationBarChange={(nilai) => simpanBooleanPreferensi("showEvaluationBar", setShowEvaluationBar, nilai)}
                      onEngineLineChange={(nilai) => simpanBooleanPreferensi("showEngineLine", setShowEngineLine, nilai)}
                      onSuggestionArrowChange={onTampilPanah}
                      onReplyArrowChange={(nilai) => simpanBooleanPreferensi("panahBalasan", setPanahBalasan, nilai)}
                      onMoveBadgeChange={(nilai) => simpanBooleanPreferensi("showMoveBadge", setShowMoveBadge, nilai)}
                      onMoveFeedbackChange={(nilai) => simpanBooleanPreferensi("tujuanBidak", setTujuanBidak, nilai)}
                    />
                  </>
                )}

                {sub === "report" && (
                  <PanelReport
                    laporanJalan={laporanJalan}
                    laporan={laporan}
                    engineSiap={engineSiap}
                    riwayat={riwayat}
                    label={label}
                    keadaanLaporan={keadaanLaporan}
                    akurasiLive={akurasiLive}
                    setGrafik={setGrafik}
                    grafik={grafik}
                    grafikLive={grafikLive}
                    dataLaporan={dataLaporan}
                    indeks={indeks}
                    navigasi={navigasi}
                    statistikReport={statistikReport}
                    labelPenilaian={labelPenilaian}
                    gaya={{ tombol, kartu }}
                  />
                )}

                {sub === "video" && (
                  <PanelVideo
                    aktif={aktif}
                    riwayat={riwayat}
                    headers={headers}
                    indeks={indeks}
                    analisa={analisa}
                    laporan={laporan}
                    kunciPengaturan={kunciPengaturan}
                    grafikLive={grafikLive}
                    panah={tampilPanah ? panah : []}
                    panahBalasan={panahBalasanArr}
                    peraturan={peraturan}
                    hasil={hasil?.skor ?? headers?.Result ?? "*"}
                    orientasi={orientasi}
                    temaPapan={temaPapan}
                    daftarTemaPapan={boardThemes}
                    setBidak={setBidak}
                    tema={config?.theme?.[0] ?? "dark"}
                    preferensiVideo={{
                      highlightLangkah: config?.moveHighlight?.[0] ?? true,
                      animasiBidak: config?.animateMoves?.[0] ?? true,
                      evaluationBar: config?.showEvaluationBar?.[0] ?? true,
                      lencanaLangkah: config?.showMoveBadge?.[0] ?? true,
                      saranPanah: config?.showArrows?.[0] ?? true,
                      panahBalasan: config?.panahBalasan?.[0] ?? true,
                      audioLangkah: config?.boardSounds?.[0] ?? true,
                    }}
                    label={label}
                    labelPenilaian={labelPenilaian}
                    gaya={{ kartu, tombol }}
                    onNarration={onNarrationVideo}
                    onMusic={onMusicVideo}
                  />
                )}

              </div>
              <Strip items={["engine", "report", "video", "setting"]} nilai={sub} pilih={setSub} label={label} />
            </div>
          )}

          {tab === "database" && (
            <PanelDatabase
              label={label}
              sumber={sumber}
              setSumber={setSumber}
              databaseDipilih={databaseDipilih}
              setDatabaseDipilih={setDatabaseDipilih}
              kecepatan={kecepatan}
              setKecepatan={setKecepatan}
              pilihanKecepatan={pilihanKecepatan}
              ratingFilter={ratingFilter}
              setRatingFilter={setRatingFilter}
              pilihanRating={pilihanRating}
              pembukaanMode={pembukaanMode}
              pembukaan={pembukaan}
              adaLangkah={movesUci.length > 0}
              onBukaGaris={onBukaPartaiDatabase ? bukaGaris : null}
              database={database}
              databaseLichess={databaseLichess}
              dbSub={dbSub}
              editor={editor}
              onLangkahDatabase={onLangkahDatabase}
              unavailable={unavailable}
              id={id}
              tokenInput={tokenInput}
              setTokenInput={setTokenInput}
              terapkanToken={terapkanToken}
              strip={<Strip items={["statistik", "partai", "opsi"]} nilai={dbSub} pilih={setDbSub} label={label} />}
              gaya={{ tombol }}
            />
          )}

          {tab === "anotasi" && (
            <PanelAnotasi
              posisi={posisi}
              nagAktif={nagAktif}
              bisaAnotasi={bisaAnotasi}
              nagTambahan={nagTambahan}
              setNagTambahan={setNagTambahan}
              ubah={ubah}
              sisip={sisip}
              buangFormat={buangFormat}
              refKomentar={refKomentar}
              label={label}
              gaya={{ tombol, kartu }}
            />
          )}

          {tab === "info" && (
            <PanelInfo
              headers={headers}
              onHeaders={onHeaders}
              label={label}
              fenAktual={posisi.fen}
              jumlahLangkah={riwayat.length - 1}
              fenDraftInfo={fenDraftInfo}
              setFenDraftInfo={setFenDraftInfo}
              pgnDraftInfo={pgnDraftInfo}
              setPgnDraftInfo={setPgnDraftInfo}
              pgnInfo={pgnInfo}
              opsiPgn={opsiPgn}
              setOpsiPgn={setOpsiPgn}
              galatInfo={galatInfo}
              terapkanInfo={terapkanInfo}
              salinDenganPesan={salinDenganPesan}
              gaya={{ input, tombol, ikon }}
            />
          )}
        </div>
      </section>

      {editor ? (
        <PanelEditorPosisi
          editor={editor}
          label={label}
          onTeksEditor={onTeksEditor}
          salinDenganPesan={salinDenganPesan}
          onResetEditor={onResetEditor}
          onMulaiDariEditor={onMulaiDariEditor}
          onDraftEditor={onDraftEditor}
          onTutupEditor={onTutupEditor}
          rokade={rokade}
          seretPalet={seretPalet}
          abaikanKlikPalet={abaikanKlikPalet}
          onJatuhBidakEditor={onJatuhBidakEditor}
          onPilihBidakEditor={onPilihBidakEditor}
          setBidak={setBidak}
          gaya={{ input, ikon, tombol }}
        />
      ) : (
        <PanelNotasi
          aktif={aktif}
          pratinjauAktif={pratinjauHoverAktif}
          tema={boardThemes[temaPapan] ?? boardThemes[0]}
          setBidak={setBidak}
          orientasi={orientasi}
          riwayat={riwayat}
          indeks={indeks}
          navigasi={navigasi}
          onResetPapan={onResetPapan}
          salinPgn={bagikan}
          duaKolom={duaKolom}
          pohon={pohon}
          label={label}
          labelPenilaian={labelPenilaian}
          ambilTangkapan={ambilTangkapan}
          onMulaiEditor={onMulaiEditor}
          simpanPgn={simpanPgn}
          balik={balik}
          judulNotasi={judulNotasi}
          pembukaanDikenali={Boolean(namaPembukaan)}
          tampilkanBidak={tampilkanBidak}
          onTampilkanBidak={onTampilkanBidak}
          setDuaKolom={setDuaKolom}
          setPohon={setPohon}
          bagikan={bagikan}
          sematkan={sematkan}
          analisa={analisa}
          hasil={hasil}
          gaya={{ ikon, navTombol }}
        />
      )}
    </aside>
  );
}
