import PanelLog from "./komponen/analisis/PanelLog.jsx";
import PanelReport from "./komponen/analisis/PanelReport.jsx";
import PanelPengaturanMesin from "./komponen/analisis/PanelPengaturanMesin.jsx";
import PanelEngine from "./komponen/analisis/PanelEngine.jsx";
import PanelAnotasi from "./komponen/anotasi/PanelAnotasi.jsx";
import PanelInfo from "./komponen/info/PanelInfo.jsx";
import PanelDatabase from "./komponen/database/PanelDatabase.jsx";
import { Fragment, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  Camera,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Database,
  Eye,
  FileText,
  Info,
  List,
  Save,
  Search,
  Share2,
  SquarePen,
  Target,
  X,
} from "lucide-react";
import { PieceSVG } from "../../components/svg/index.js";
import { PilihRingkas } from "../../components/ui/index.js";
import { tekanPanahTab } from "../../components/ui/navigasi/index.js";
import { DAFTAR_ENGINE, cariEngine } from "../../modul/analisis/mesin.js";
import { KonteksMesin } from "../../modul/sesi/mesin.js";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { skorPutih } from "./logika/analisaPapan.js";
import { kategoriReport, hitungPenilaianReport } from "./logika/penilaianReport.js";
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

async function salinTeks(teks) {
  try {
    if (!globalThis.navigator?.clipboard?.writeText) return false;
    await globalThis.navigator.clipboard.writeText(teks);
    return true;
  } catch {
    return false;
  }
}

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

function Notasi({ riwayat, indeks, navigasi, duaKolom, pohon, label, labelPenilaian }) {
  if (riwayat.length === 1) {
    return <p className="text-xs italic text-foregroundGrey">{label("petunjuk")}</p>;
  }
  const tombolLangkah = (gerak, i) => (
    <button
      key={i}
      type="button"
      onClick={() => navigasi(i + 1)}
      aria-current={indeks === i + 1 ? "step" : undefined}
      title={gerak.komentar || undefined}
      className={`rounded px-1.5 py-0.5 text-left font-mono text-xs transition-colors ${
        indeks === i + 1
          ? "bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker"
          : "text-foreground hover:bg-backgroundBoxBoxHover"
      }`}
    >
      <span>{gerak.san}</span>
      {gerak.nag ? <span className="ml-0.5 text-backgroundBoxBoxHighlighted">{gerak.nag}</span> : null}
      {kategoriReport(gerak.penilaianReport) && <span className="ml-1 text-foregroundGrey">({labelPenilaian(kategoriReport(gerak.penilaianReport))})</span>}
    </button>
  );
  const langkah = riwayat.slice(1).map((gerak, i) => {
    const [, giliran, , , , nomor] = riwayat[i].fen.split(" ");
    return { gerak, i, giliran, nomor };
  });
  if (pohon) {
    return (
      <ol className="flex flex-col gap-0.5" data-uji="notasi-pohon">
        {langkah.map(({ gerak, i, giliran, nomor }) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-right text-xs text-foregroundGrey">{nomor}{giliran === "w" ? "." : "..."}</span>
            {tombolLangkah(gerak, i)}
          </li>
        ))}
      </ol>
    );
  }
  if (duaKolom) {
    const baris = [];
    for (const entri of langkah) {
      if (entri.giliran === "w" || !baris.length) baris.push({ nomor: entri.nomor });
      baris[baris.length - 1][entri.giliran] = entri;
    }
    return (
      <div className="grid grid-cols-[28px_1fr_1fr] items-center gap-x-1 gap-y-0.5" data-uji="notasi-dua-kolom">
        {baris.map(({ nomor, w, b }, i) => (
          <Fragment key={i}>
            <span className="text-xs text-foregroundGrey">{nomor}.</span>
            {w ? tombolLangkah(w.gerak, w.i) : <span />}
            {b ? tombolLangkah(b.gerak, b.i) : <span />}
          </Fragment>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[12.5px]">
      {langkah.map(({ gerak, i, giliran, nomor }) => (
        <Fragment key={i}>
          {(giliran === "w" || i === 0) && <span className="text-xs text-foregroundGrey">{nomor}{giliran === "w" ? "." : "..."}</span>}
          {tombolLangkah(gerak, i)}
        </Fragment>
      ))}
    </div>
  );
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
  headers = {}, onHeaders, onPerbaruiPgn, onPerbaruiFen,
  label,
  labelPenilaian,
  riwayat,
  indeks,
  navigasi,
  balik,
  peraturan,
  onKelolaEngine,
  analisa = { baris: [], kedalaman: 0, menghitung: false, galat: "" },
  multiPv = 3,
  orientasi = "w",
  panah = [],
  tampilPanah = true,
  onTampilPanah,
  tampilkanBidak = true,
  onTampilkanBidak,
  laporan,
  grafikLive = [],
  akurasiLive,
  onUbahLangkah,
  editor, onMulaiEditor, onTutupEditor, onTeksEditor, onDraftEditor, onPilihBidakEditor, onResetEditor, onJatuhBidakEditor,
  onBukaPartaiDatabase, onLangkahDatabase, onLangkahAnalisis, onHoverBaris,
}) {
  const [tab, setTab] = useState("analisis");
  const [sub, setSub] = useState("engine");
  const [dbSub, setDbSub] = useState("statistik");
  const [sumber, setSumber] = useState("lokal");
  const [databaseDipilih, setDatabaseDipilih] = useState("");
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
  const [filterLog, setFilterLog] = useState("all");
  const [nagTambahan, setNagTambahan] = useState(false);
  const [daftarEngine, setDaftarEngine] = useState(false);
  const [sematkan, setSematkan] = useState(false);
  const [menuOpsi, setMenuOpsi] = useState(false);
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

  const [pesan, setPesan] = useState("");
  const config = useContext(ConfigContext);
  const temaPapan = config?.boardTheme?.[0] ?? 0;
  const setBidak = config?.pieceSet?.[0] ?? "cburnett";
  const id = useId();
  const posisi = riwayat[indeks];
  const database = useDatabaseLokal({ aktif: sumber === "lokal" && databaseDipilih === "grandmaster", fen: posisi.fen, onBuka: onBukaPartaiDatabase });
  const databaseLichess = useDatabaseLichess({ aktif: tab === "database" && sumber !== "lokal", sumber, fen: posisi.fen, kecepatan, rating: ratingFilter, token: tokenTerpakai });
  const pembukaanMode = sumber === "lokal" && databaseDipilih === "pembukaan";
  const movesUci = useMemo(() => riwayat.slice(1, indeks + 1).filter((e) => e?.from).map((e) => e.from + e.to + (e.promotion ?? "")), [riwayat, indeks]);
  const pembukaan = useDatabasePembukaan({ aktif: pembukaanMode, moves: movesUci });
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
  const statusEngine = mesin?.status ?? "mati";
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
  const timerPesan = useRef(null);
  const terpasang = useRef(true);
  useEffect(() => {
    terpasang.current = true;
    return () => { terpasang.current = false; clearTimeout(timerPesan.current); };
  }, []);
  function beriPesan(teks) {
    if (!terpasang.current) return;
    clearTimeout(timerPesan.current);
    setPesan(teks);
    timerPesan.current = setTimeout(() => setPesan(""), 2200);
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
  async function salinJalur() {
    const terbaik = analisa.baris[0];
    await salinDenganPesan(terbaik ? `${terbaik.skor} ${terbaik.teks}` : "");
  }

  function jalankanEngine() {
    if (!mesin || engineMemuat) return;
    // Tombol ini adalah sakelar on/off engine: saat hidup (siap) menekannya
    // membuang worker sepenuhnya agar WASM dan memorinya dibebaskan; saat
    // mati/gagal menekannya memuat engine.
    if (engineSiap) {
      mesin.matikan();
      return;
    }
    Promise.resolve(mesin.siapkan()).catch(() => {
      // Status galat sudah ditangani provider; tombol tetap bisa dicoba lagi.
    });
  }
  const unavailable = label("belumTerhubung");
  const tabs = [
    ["analisis", Search],
    ["database", Database],
    ["anotasi", FileText],
    ["info", Info],
  ];
  const disabled = { disabled: true, title: unavailable };
  const judulNotasi = label("posisiAwal");
  const hasil = hasilPermainan(peraturan);
  return (
    <aside
      className="flex w-full min-w-0 flex-col gap-2.5 lg:min-h-0 lg:w-[560px] lg:flex-none xl:w-[600px]"
      aria-label={label("panel")}
    >
      <section className={`flex min-h-[300px] flex-col lg:min-h-0 lg:flex-1 ${kartu}`}>
        <div
          role="tablist"
          aria-label={label("panel")}
          onKeyDown={tekanPanahTab}
          className="grid shrink-0 grid-cols-4 border-b border-border"
        >
          {tabs.map(([v, Icon]) => (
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
              <Icon size={14} />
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
              <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
                {sub === "engine" && (
                  <PanelEngine
                    tampilPanah={tampilPanah}
                    onTampilPanah={onTampilPanah}
                    analisa={analisa}
                    daftarEngine={daftarEngine}
                    editor={editor}
                    engineLabel={engineLabel}
                    engineMemuat={engineMemuat}
                    engineSiap={engineSiap}
                    jalankanEngine={jalankanEngine}
                    label={label}
                    menuOpsi={menuOpsi}
                    mesin={mesin}
                    onHoverBaris={onHoverBaris}
                    onKelolaEngine={onKelolaEngine}
                    onLangkahAnalisis={onLangkahAnalisis}
                    opsiPgn={opsiPgn}
                    headers={headers}
                    posisi={posisi}
                    riwayat={riwayat}
                    salinDenganPesan={salinDenganPesan}
                    salinJalur={salinJalur}
                    sematkan={sematkan}
                    setDaftarEngine={setDaftarEngine}
                    setMenuOpsi={setMenuOpsi}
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

                {sub === "log" && (
                  <PanelLog
                    disabled={disabled}
                    label={label}
                    setFilterLog={setFilterLog}
                    filterLog={filterLog}
                    gaya={{ ikon, input }}
                  />
                )}
              </div>
              <Strip items={["engine", "report", "setting", "log"]} nilai={sub} pilih={setSub} label={label} />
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
        <section className="shrink-0 rounded border border-border bg-backgroundBox p-3" aria-label={label("editPosisi")}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <strong className="text-[13px] font-bold tracking-wide text-foreground">FEN</strong>
              <div className="relative flex items-center">
                <input
                  value={editor.teks}
                  onChange={(e) => onTeksEditor(e.target.value)}
                  aria-invalid={editor.galat || undefined}
                  aria-label="FEN"
                  className={`${input} h-[30px] w-full py-0 pr-8 font-mono text-[11.5px]`}
                />
                <button
                  type="button"
                  className={`${ikon} absolute right-1 h-6 w-6`}
                  onClick={() => salinDenganPesan(editor.teks)}
                  aria-label={label("salinFen")}
                  title={label("salinFen")}
                >
                  <Copy size={14} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" className={`${tombol} h-[30px]`} onClick={() => onResetEditor(false)}>{label("mulai")}</button>
                <button type="button" className={`${tombol} h-[30px]`} onClick={() => onResetEditor(true)}>{label("kosong")}</button>
                <PilihRingkas
                  ariaLabel={label("giliran")}
                  lebar="min-w-0 flex-1"
                  nilai={editor.draft.giliran}
                  pilihan={[{ id: "w", label: label("giliranPutih") }, { id: "b", label: label("giliranHitam") }]}
                  onChange={(giliran) => onDraftEditor({ ...editor.draft, giliran, ep: "-" })}
                />
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <button
                type="button"
                className={ikon}
                onClick={onTutupEditor}
                aria-label={label("tutupEditor")}
                title={label("tutupEditor")}
              >
                <X size={16} />
              </button>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                <span className="font-semibold text-foreground">{label("putih")}</span>
                <span className="font-semibold text-foreground">{label("hitam")}</span>
                {[
                  ["K", "O-O"],
                  ["k", "O-O"],
                  ["Q", "O-O-O"],
                  ["q", "O-O-O"],
                ].map(([v, teks]) => (
                  <label key={v} className="flex items-center gap-1.5">
                    <input type="checkbox" checked={rokade.includes(v)} onChange={(e) => { const hak = new Set(rokade === "-" ? [] : rokade); if (e.target.checked) hak.add(v); else hak.delete(v); onDraftEditor({ ...editor.draft, rokade: [..."KQkq"].filter((x) => hak.has(x)).join("") || "-" }); }} className="accent-backgroundBoxBoxHighlighted" />
                    <span>{teks}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-3 rounded border border-border bg-backgroundBoxDarker p-1.5">
            <div className="grid grid-cols-6 gap-1.5">
              {["P", "N", "B", "R", "Q", "K", "p", "n", "b", "r", "q", "k"].map((v) => (
                <button key={v} type="button" className={`${tombol} h-[35px] px-0 text-2xl ${editor.bidak === v ? "ring-2 ring-inset ring-backgroundBoxBoxHighlighted" : ""}`} aria-label={`${label(v === v.toUpperCase() ? "putih" : "hitam")} ${label(`bidak_${v.toLowerCase()}`)}`} aria-pressed={editor.bidak === v} style={{ touchAction: "none" }}
                  onPointerDown={(e) => { if (e.button !== 0) return; seretPalet.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture?.(e.pointerId); }}
                  onPointerUp={(e) => { const awal = seretPalet.current; seretPalet.current = null; if (!awal || Math.hypot(e.clientX - awal.x, e.clientY - awal.y) < 5) return; abaikanKlikPalet.current = true; setTimeout(() => { abaikanKlikPalet.current = false; }, 0); onJatuhBidakEditor(v, e.clientX, e.clientY); }}
                  onPointerCancel={() => { seretPalet.current = null; }}
                  onClick={() => { if (abaikanKlikPalet.current) { abaikanKlikPalet.current = false; return; } onPilihBidakEditor(v); }}>
                  <PieceSVG piece={v.toLowerCase()} color={v === v.toUpperCase() ? "w" : "b"} set={setBidak} size="28px" className="pointer-events-none" />
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-foregroundGrey" role="status">{editor.galat ? label("fenTidakValid") : label("petunjukEditor")}</p>
        </section>
      ) : (
        <>
          <section
            className="flex h-[176px] shrink-0 overflow-hidden rounded border border-border bg-backgroundBox"
            aria-label={label("notasi")}
          >
            <div className="flex w-[38px] shrink-0 flex-col items-center justify-between border-r border-border py-2">
              {[
                [Camera, "ambilSnapshot", ambilTangkapan],
                [Target, "tandaiLangkah", () => onTampilPanah?.(!tampilPanah)],
                [SquarePen, "editPosisi", onMulaiEditor],
                [Save, "simpanPgn", simpanPgn],
                [ArrowDownUp, "balik", balik],
              ].map(([Icon, kunci, aksi]) => (
                <button
                  key={kunci}
                  type="button"
                  className={`${ikon} ${kunci === "tandaiLangkah" && tampilPanah ? "text-backgroundBoxBoxHighlighted" : ""}`}
                  onClick={aksi}
                  aria-label={label(kunci)}
                  aria-pressed={kunci === "tandaiLangkah" ? tampilPanah : undefined}
                  title={label(kunci)}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border px-3">
                <span className="min-w-0 truncate text-[12.5px] font-medium text-foreground">
                  {pesan || judulNotasi}
                </span>
                <div className="flex shrink-0 items-center gap-1 text-foregroundGrey">
                  <button
                    type="button"
                    className={`${ikon} ${!tampilkanBidak ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
                    onClick={() => onTampilkanBidak?.(!tampilkanBidak)}
                    aria-pressed={!tampilkanBidak}
                    aria-label={label("tampilkanBidak")}
                    title={label("tampilkanBidak")}
                  >
                    <Eye size={14} />
                  </button>
                  <button
                    type="button"
                    className={`${ikon} ${duaKolom ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
                    onClick={() => { setDuaKolom((v) => !v); setPohon(false); }}
                    aria-pressed={duaKolom}
                    aria-label={label("daftarDuaKolom")}
                    title={label("daftarDuaKolom")}
                  >
                    <List size={14} />
                  </button>
                  <button
                    type="button"
                    className={`${ikon} ${pohon ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
                    onClick={() => { setPohon((v) => !v); setDuaKolom(false); }}
                    aria-pressed={pohon}
                    aria-label={label("tampilanPohon")}
                    title={label("tampilanPohon")}
                  >
                    <FileText size={14} />
                  </button>
                  <button type="button" className={ikon} onClick={bagikan} aria-label={label("bagikan")} title={label("bagikan")}>
                    <Share2 size={14} />
                  </button>
                </div>
              </div>
              {sematkan && analisa.baris.length > 0 && (
                <div
                  data-uji="engine-tersemat"
                  className="flex shrink-0 items-center gap-2 border-b border-border bg-backgroundBoxDarker px-3 py-1.5 font-mono text-[11.5px]"
                >
                  <span className="shrink-0 rounded border border-border px-1 py-0.5 text-[11px] font-semibold text-foreground">
                    {analisa.baris[0].skor || "—"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-foreground">{analisa.baris[0].teks}</span>
                  <span className="shrink-0 text-foregroundGrey">d{analisa.kedalaman || 0}</span>
                </div>
              )}
              <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
                <Notasi riwayat={riwayat} indeks={indeks} navigasi={navigasi} duaKolom={duaKolom} pohon={pohon} label={label} labelPenilaian={labelPenilaian} />
              </div>
              {hasil && (
                <div data-uji="hasil-papan" role="status" className="shrink-0 border-t border-border px-3 py-1.5 text-center">
                  <div className="text-[15px] font-semibold leading-snug text-foreground">{hasil.skor}</div>
                  <div className="text-[12px] italic leading-snug text-foregroundGrey">{label(hasil.kunci)}</div>
                </div>
              )}
            </div>
          </section>

          <nav aria-label={label("navigasi")} className="grid h-8 shrink-0 grid-cols-4 gap-2">
            {[
              [ChevronsLeft, "awal", 0],
              [ChevronLeft, "sebelum", indeks - 1],
              [ChevronRight, "sesudah", indeks + 1],
              [ChevronsRight, "akhir", riwayat.length - 1],
            ].map(([Icon, nama, ke]) => (
              <button
                key={nama}
                type="button"
                aria-label={label(nama)}
                title={label(nama)}
                disabled={
                  nama === "awal" || nama === "sebelum"
                    ? indeks === 0
                    : indeks === riwayat.length - 1
                }
                onClick={() => navigasi(ke)}
                className={navTombol}
              >
                <Icon size={17} />
              </button>
            ))}
          </nav>
        </>
      )}
    </aside>
  );
}
