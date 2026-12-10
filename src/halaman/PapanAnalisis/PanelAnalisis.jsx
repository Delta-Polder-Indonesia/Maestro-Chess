import { Fragment, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Database,
  ExternalLink,
  Eye,
  FileText,
  Info,
  List,
  Pin,
  Play,
  RefreshCw,
  Save,
  Search,
  Settings,
  Share2,
  SquarePen,
  Target,
  Terminal,
  X,
} from "lucide-react";
import { IkonJeda, PieceSVG } from "../../components/svg/index.js";
import { PilihRingkas } from "../../components/ui/index.js";
import { tekanPanahTab } from "../../components/ui/navigasi/index.js";
import { DAFTAR_ENGINE, cariEngine } from "../../modul/analisis/mesin.js";
import { KonteksMesin } from "../../modul/sesi/mesin.js";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { skorPutih, kualitasBaris } from "./logika/analisaPapan.js";
import { KATEGORI_REPORT, kategoriReport, hitungPenilaianReport } from "./logika/penilaianReport.js";
import { saringPgn } from "./posisi.js";
import { eksporInfoPgn } from "./logika/infoPartai.js";
import { gambarPapan, unduhKanvas, unduhTeks } from "./logika/tangkapanPapan.js";
import { NAG_LANJUTAN, NAG_TAMBAHAN, NAG_UTAMA, beriPrefiks, hapusMarkah, sisipkanMarkah, toggleNag } from "./logika/anotasi.js";
import { hasilPermainan } from "./logika/peraturan.js";
import GrafikLaporan from "./komponen/grafikLaporan.jsx";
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

/*
 * Segmented control ala konsol engine referensi (Number of lines / Number of
 * threads): sel aktif terisi aksen, sel lain muted; sel terkunci pudar dan
 * tidak bisa difokus. `pilihan`: [{ nilai, teks, nonaktif?, judul? }].
 */
function SegKonsol({ nilai, pilihan, onPilih, aria }) {
  return (
    <div role="group" aria-label={aria} className="grid w-[46%] min-w-0 shrink-0 overflow-hidden rounded-[4px] border border-border bg-backgroundBoxDarker p-[2px] text-[11px] font-semibold" style={{ gridTemplateColumns: `repeat(${pilihan.length}, minmax(0, 1fr))` }}>
      {pilihan.map((o) => {
        const aktif = o.nilai === nilai;
        const nonaktif = Boolean(o.nonaktif);
        return (
          <button
            key={o.nilai}
            type="button"
            disabled={nonaktif}
            aria-pressed={aktif}
            title={o.judul}
            onClick={() => { if (!nonaktif) onPilih?.(o.nilai); }}
            className={`rounded-[3px] border-r border-border px-1 py-1 text-center transition-colors last:border-r-0 ${
              aktif
                ? "bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker"
                : nonaktif
                  ? "cursor-not-allowed text-foregroundMuted opacity-40"
                  : "text-foregroundMuted hover:text-foreground"
            }`}
          >
            {o.teks}
          </button>
        );
      })}
    </div>
  );
}
const stripTombol = (aktif) =>
  `border-l-2 px-2 py-2.5 text-center text-xs font-medium transition-colors ${
    aktif
      ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHover text-foreground"
      : "border-transparent text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"
  }`;

function ringkasNodes(nodes) {
  if (nodes < 1000) return String(nodes);
  const satuan = nodes >= 1e9 ? [1e9, "G"] : nodes >= 1e6 ? [1e6, "M"] : [1000, "k"];
  return `${(nodes / satuan[0]).toFixed(1).replace(/\.0$/, "")}${satuan[1]}`;
}

async function salinTeks(teks) {
  try {
    await globalThis.navigator?.clipboard?.writeText(teks);
  } catch {
    // Clipboard tidak wajib tersedia; tombol tetap aman ditekan.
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

function TabelStatistik({ langkah, editor, onLangkah, label }) {
  return (
    <div className="overflow-x-auto" data-uji="database-statistik">
      <table className="w-full text-left text-xs"><thead><tr><th>{label("databaseLangkah")}</th><th>{label("pertandingan")}</th><th>{label("putih")}</th><th>{label("seri")}</th><th>{label("hitam")}</th></tr></thead>
        <tbody>{langkah.map((l) => <tr key={l.uci || l.san} className="border-t border-border"><td><button type="button" className="py-1.5 font-semibold text-foreground" disabled={l.san === "*" || !!editor} onClick={() => onLangkah?.(l.san)}>{l.san === "*" ? label("databaseAkhir") : l.san}</button></td><td>{l.total}</td><td>{l.putih}</td><td>{l.seri}</td><td>{l.hitam}</td></tr>)}</tbody>
      </table>
      {langkah.length === 0 && <p className="py-2 text-xs text-foregroundGrey">{label("databaseKosong")}</p>}
    </div>
  );
}

function TabelPembukaan({ data, adaLangkah, onBukaGaris, label }) {
  const { status, galat, terbaik, lanjutan, totalGaris } = data;
  const persen = (v) => `${(v * 100).toFixed(1)}%`;
  if (status === "memuat") {
    return <p role="status" className="text-xs text-foregroundGrey">{label("pembukaanMemuat")}</p>;
  }
  if (status === "galat") {
    return <p role="alert" className="text-xs text-foregroundGrey">{label("pembukaanGalat")}: {galat}</p>;
  }
  if (status !== "siap") return null;
  return (
    <div className="space-y-2" data-uji="database-pembukaan">
      {terbaik ? (
        <div className="rounded border border-border bg-backgroundBox p-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded bg-backgroundBoxBox px-1.5 py-0.5 text-[10px] font-semibold uppercase text-foregroundGrey">{terbaik.eco}</span>
            <span className="truncate text-[13px] font-semibold text-foreground" title={terbaik.nama}>{terbaik.nama}</span>
          </div>
          <p className="mt-1 text-[11px] text-foregroundGrey">{persen(terbaik.putih)} {label("putih").toLowerCase()} · {persen(terbaik.seri)} {label("seri").toLowerCase()} · {persen(terbaik.hitam)} {label("hitam").toLowerCase()} · {terbaik.games.toLocaleString()} {label("pertandingan")} · Ø {terbaik.rating}</p>
        </div>
      ) : adaLangkah ? (
        <p className="text-[12.5px] text-foregroundGrey">{label("pembukaanKosong")}</p>
      ) : (
        <p className="text-[12.5px] text-foregroundGrey">{label("pembukaanAwal")}</p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs"><thead><tr><th>{label("pembukaan")}</th><th>{label("putih")}</th><th>{label("seri")}</th><th>{label("hitam")}</th><th>{label("pertandingan")}</th></tr></thead>
          <tbody>{lanjutan.map((l) => (
            <tr key={l.eco + l.moves} className="border-t border-border">
              <td className="max-w-0 py-1.5 pr-2">
                <button type="button" title={label("pembukaanBuka")} disabled={!onBukaGaris} onClick={() => onBukaGaris?.(l)} className="block w-full min-w-0 text-left disabled:cursor-default">
                  <span className="flex min-w-0 items-center gap-1.5"><span className="shrink-0 rounded bg-backgroundBox px-1 text-[9px] font-semibold uppercase text-foregroundGrey">{l.eco}</span><span className="truncate font-semibold text-foreground">{l.nama}</span></span>
                  <span className="mt-0.5 block truncate text-[10px] text-foregroundGrey">{l.san}</span>
                </button>
              </td>
              <td>{persen(l.putih)}</td><td>{persen(l.seri)}</td><td>{persen(l.hitam)}</td><td>{l.games.toLocaleString()}</td>
            </tr>
          ))}</tbody>
        </table>
        {lanjutan.length === 0 && <p className="py-2 text-xs text-foregroundGrey">{label("databaseKosong")}</p>}
      </div>
      <p className="text-[10px] text-foregroundGrey">{totalGaris} {label("pembukaanGaris")}</p>
    </div>
  );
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
  const [fenDraftInfo, setFenDraftInfo] = useState(riwayat[indeks].fen);
  const [galatInfo, setGalatInfo] = useState("");
  useEffect(() => { setPgnDraftInfo(pgnInfo); }, [pgnInfo]);
  useEffect(() => { setFenDraftInfo(riwayat[indeks].fen); }, [riwayat, indeks]);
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
  function beriPesan(teks) {
    setPesan(teks);
    setTimeout(() => setPesan((kini) => (kini === teks ? "" : kini)), 2200);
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
  function buangFormat() {
    if (!bisaAnotasi) return;
    const el = refKomentar.current;
    const teks = posisi?.komentar ?? "";
    const hasil = hapusMarkah(teks, el?.selectionStart ?? 0, el?.selectionEnd ?? teks.length);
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
      beriPesan(unduhKanvas(kanvas) ? label("tersimpan") : label("tangkapGagal"));
    } catch {
      beriPesan(label("tangkapGagal"));
    }
  }
  function simpanPgn() {
    const isi = saringPgn(eksporInfoPgn(riwayat, headers), opsiPgn);
    unduhTeks(`${isi}\n`, "papan-analisis.pgn");
    beriPesan(label("tersimpan"));
  }
  async function bagikan() {
    await salinTeks(saringPgn(eksporInfoPgn(riwayat, headers), opsiPgn));
    beriPesan(label("tersalin"));
  }
  async function salinJalur() {
    const terbaik = analisa.baris[0];
    await salinTeks(terbaik ? `${terbaik.skor} ${terbaik.teks}` : "");
    beriPesan(label("tersalin"));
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
                  <>
                    <div className={kartu}>
                      <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5">
                        <div className="flex min-w-[140px] max-w-full flex-1 flex-wrap items-center gap-x-3 gap-y-2">
                          <div className="flex min-w-0 max-w-full items-center gap-2">
                            <button
                              type="button"
                              className={`${ikon} ${engineSiap ? "text-backgroundBoxBoxHighlighted" : ""}`}
                              onClick={jalankanEngine}
                              disabled={!mesin || engineMemuat}
                              aria-label={engineSiap ? label("hentikanEngine") : label("mulaiEngine")}
                              aria-pressed={engineSiap}
                              data-status={statusEngine}
                              title={
                                !mesin
                                  ? label("belumTerhubung")
                                  : engineSiap
                                    ? label("hentikanEngine")
                                    : label("mulaiEngine")
                              }
                            >
                              {engineMemuat ? (
                                <RefreshCw size={15} className="animate-spin" />
                              ) : engineSiap ? (
                                <IkonJeda size={24} className="text-foreground" />
                              ) : (
                                <Play size={15} />
                              )}
                            </button>
                            <div className="flex min-w-0 flex-col gap-0.5">
                              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                                <strong className="min-w-0 max-w-[98px] truncate text-sm font-semibold text-foreground" title={engineLabel}>{engineLabel}</strong>
                                {Number.isFinite(statistik?.nps) && statistik.nps >= 0 && (
                                  <span className="whitespace-nowrap text-[10px] font-medium text-foregroundGrey tabular-nums" title={`${statistik.nps} nodes/s`}>
                                    {(statistik.nps / 1000).toFixed(1)} kn/s
                                  </span>
                                )}
                              </div>
                              {Number.isFinite(statistik?.waktuMs) && statistik.waktuMs >= 0 && (
                                <span className="text-[10px] leading-tight text-foregroundGrey tabular-nums">{statistik.waktuMs} ms</span>
                              )}
                            </div>
                          </div>
                          {statistik && (
                            <div className="flex items-center gap-2 tabular-nums" aria-label="Engine statistics">
                              {[
                                ["EVAL", skor],
                                ["DEPTH", Number.isFinite(statistik.kedalaman) && statistik.kedalaman > 0 ? statistik.kedalaman : null],
                                ["NODES", Number.isFinite(statistik.nodes) && statistik.nodes >= 0 ? ringkasNodes(statistik.nodes) : null],
                              ].map(([judul, nilai]) => (
                                <div key={judul} className="flex min-w-0 flex-col items-center gap-0.5" title={judul === "NODES" && nilai !== null ? String(statistik.nodes) : undefined}>
                                  <span className="text-[9px] font-bold uppercase leading-none tracking-wide text-foregroundGrey">{judul}</span>
                                  <span className="text-xs font-semibold leading-tight text-foreground">{nilai || "—"}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5 text-foregroundGrey">
                          <button
                            type="button"
                            className={`${ikon} !h-7 !w-7 ${tampilPanah ? "text-backgroundBoxBoxHighlighted" : ""}`}
                            onClick={() => onTampilPanah?.(!tampilPanah)}
                            disabled={!analisa.baris.length}
                            aria-pressed={tampilPanah}
                            aria-label={label("tandaiLangkah")}
                            title={label("tandaiLangkah")}
                          >
                            <Target size={14} />
                          </button>
                          <button
                            type="button"
                            className={`${ikon} !h-7 !w-7 ${sematkan ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
                            onClick={() => setSematkan((v) => !v)}
                            disabled={!analisa.baris.length}
                            aria-pressed={sematkan}
                            aria-label={label("sematkanEngine")}
                            title={label("sematkanEngine")}
                          >
                            <Pin size={14} />
                          </button>
                          <button
                            type="button"
                            className={`${ikon} !h-7 !w-7 ${sub === "setting" ? "bg-backgroundBoxBoxHover text-foreground" : ""}`}
                            onClick={() => setSub("setting")}
                            aria-pressed={sub === "setting"}
                            aria-label={label("pengaturanEngine")}
                            title={label("pengaturanEngine")}
                          >
                            <Settings size={14} />
                          </button>
                          <button
                            type="button"
                            className={`${ikon} !h-7 !w-7`}
                            onClick={() => setMenuOpsi((v) => !v)}
                            aria-expanded={menuOpsi}
                            aria-label={label("opsiLain")}
                            title={label("opsiLain")}
                          >
                            <span className="text-base leading-none">⋮</span>
                          </button>
                        </div>
                        {menuOpsi && (
                          <div
                            role="menu"
                            aria-label={label("opsiLain")}
                            className="absolute right-2 top-full z-20 w-48 rounded border border-border bg-backgroundDropdown p-1 text-[12px] shadow-lg"
                          >
                            {[
                              ["salinFen", async () => { await salinTeks(posisi.fen); beriPesan(label("tersalin")); }],
                              ["salinJalur", salinJalur],
                              ["salinPgn", async () => { await salinTeks(saringPgn(eksporInfoPgn(riwayat, headers), opsiPgn)); beriPesan(label("tersalin")); }],
                            ].map(([kunci, aksi]) => (
                              <button
                                key={kunci}
                                type="button"
                                role="menuitem"
                                disabled={kunci === "salinJalur" && !analisa.baris.length}
                                onClick={async () => { setMenuOpsi(false); await aksi(); }}
                                className="flex w-full items-center rounded px-2 py-1.5 text-left text-foreground transition-colors hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {label(kunci)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {analisa.baris.length > 0 ? (
                        <div className="max-h-[170px] w-full overflow-auto px-3 py-2 text-left" data-uji="baris-analisis">
                          <table className="w-full text-left text-[11.5px]" aria-label={label("analisis")}>
                            <thead><tr className="text-foregroundGrey"><th scope="col" className="sticky top-0 z-10 w-5 bg-backgroundBox" aria-hidden="true"></th><th scope="col" className="sticky top-0 z-10 bg-backgroundBox pr-2 text-left">{label("langkahHdr")}</th><th scope="col" className="sticky top-0 z-10 bg-backgroundBox pr-2 text-left">{label("evaluasiHdr")}</th><th scope="col" className="sticky top-0 z-10 bg-backgroundBox pr-2 text-left">{label("balasan")}</th><th scope="col" className="sticky top-0 z-10 bg-backgroundBox text-right">{label("kedalamanHdr")}</th></tr></thead>
                            <tbody>{analisa.baris.map((baris) => {
                              // Baris belum dinilai (nilaiCp null) tidak boleh
                              // tampil merah penuh — titik kuning netral.
                              const mutu = baris.nilaiCp == null || analisa.baris[0]?.nilaiCp == null
                                ? "mi"
                                : kualitasBaris(baris.nilaiCp, analisa.baris[0].nilaiCp);
                              return (
                                <tr key={baris.peringkat} className="border-t border-border" title={baris.teks}
                                  onMouseEnter={() => onHoverBaris?.(baris)}
                                  onMouseLeave={() => onHoverBaris?.(null)}>
                                  <td><span role="img" aria-label={label(`kualitas_${mutu}`)} title={label(`kualitas_${mutu}`)} className={`inline-block size-2.5 rounded-full align-middle ${mutu === "ok" ? "bg-green-500" : mutu === "mi" ? "bg-yellow-500" : "bg-red-500"}`} /></td>
                                  <td><button type="button" className="py-1 font-mono font-semibold text-foreground disabled:cursor-default disabled:opacity-70" disabled={!onLangkahAnalisis || !!editor || !baris.langkah} onClick={() => onLangkahAnalisis?.(baris.langkah)} onFocus={() => onHoverBaris?.(baris)} onBlur={() => onHoverBaris?.(null)}>{baris.langkah || "—"}</button></td>
                                  <td className="pr-2 font-mono text-foreground">{baris.skor || "—"}</td>
                                  <td className="pr-2 font-mono text-foregroundGrey">{baris.balasan || "—"}</td>
                                  <td className="text-right font-mono text-foregroundGrey">{baris.kedalaman || analisa.kedalaman || "?"}</td>
                                </tr>
                              );
                            })}</tbody>
                          </table>
                        </div>
                      ) : (
                        <div
                          className="grid min-h-[88px] place-items-center px-3 text-center text-[13px] text-foregroundGrey"
                          title={analisa.galat || undefined}
                        >
                          {engineMemuat
                            ? label("engineMemuat")
                            : !engineSiap
                              ? label("engineIsi")
                              : analisa.menghitung
                                ? label("menghitung")
                                : analisa.galat
                                  ? label("galatAnalisis")
                                  : label("belumLangkah")}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className={`${tombol} h-[34px] flex-1 gap-2`}
                        onClick={onKelolaEngine}
                        disabled={!onKelolaEngine}
                        title={onKelolaEngine ? label("kelolaEngine") : unavailable}
                      >
                        <Settings size={14} />
                        {label("kelolaEngine")}
                      </button>
                      <button
                        type="button"
                        className="m-px flex h-[32px] w-6 shrink-0 flex-col overflow-hidden rounded-[3px] border border-border bg-backgroundBoxBox text-foregroundGrey transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted [@media(pointer:coarse)]:h-14 [@media(pointer:coarse)]:w-9"
                        onClick={() => setDaftarEngine((v) => !v)}
                        aria-haspopup="menu"
                        aria-expanded={daftarEngine}
                        aria-label={label("pilihEngine")}
                        title={label("pilihEngine")}
                      >
                        <span className="flex flex-1 items-center justify-center border-b border-border hover:bg-backgroundBoxBoxHover"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-3 [@media(pointer:coarse)]:size-4" aria-hidden="true"><path d="m18 15-6-6-6 6" /></svg></span>
                        <span className="flex flex-1 items-center justify-center hover:bg-backgroundBoxBoxHover"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-3 [@media(pointer:coarse)]:size-4" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></span>
                      </button>
                    </div>
                    {daftarEngine && (
                      <div role="menu" aria-label={label("pilihEngine")} className="max-h-40 shrink-0 overflow-y-auto rounded-[6px] border border-border bg-backgroundDropdown py-1 shadow-lg">
                        {DAFTAR_ENGINE.map((entri) => {
                          const aktif = entri.id === (mesin?.idEngine ?? cariEngine().id);
                          return (
                            <button
                              key={entri.id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={aktif}
                              disabled={!mesin}
                              onClick={() => {
                                mesin?.gantiEngine(entri.id);
                                setDaftarEngine(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[13px] transition-colors hover:bg-backgroundDropdownHover disabled:cursor-not-allowed disabled:opacity-50 ${
                                aktif ? "bg-backgroundDropdownHover font-semibold text-foreground" : "text-foregroundGrey"
                              }`}
                            >
                              <span className="truncate">{entri.label}</span>
                              <span className="shrink-0 font-mono text-[11px] text-foregroundGrey">{entri.elo}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {sub === "setting" && (
                  <div className="flex shrink-0 flex-col gap-3.5 rounded-[6px] border border-borderKartu bg-backgroundKartuIsi p-3" data-uji="pengaturan-mesin-panel">
                    {/* Pilih mode pencarian — gaya select dengan border aksen */}
                    <label className="relative flex w-full items-center sm:w-[46%]">
                      <select
                        value={opsiMode}
                        onChange={(event) => gantiModeCari(event.target.value)}
                        disabled={!ubahOpsi}
                        aria-label={t("analisa.pengaturan.modeCari")}
                        title={!ubahOpsi ? unavailable : undefined}
                        className="h-8 w-full cursor-pointer appearance-none rounded-[4px] border border-backgroundBoxBoxHighlighted bg-backgroundBoxDarker pl-2 pr-7 text-[11px] text-foreground outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <option value="kedalaman">{t("analisa.pengaturan.modeKedalaman")}</option>
                        <option value="waktu">{t("analisa.pengaturan.modeWaktu")}</option>
                        <option value="node">{t("analisa.pengaturan.modeNode")}</option>
                      </select>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-2 size-3 text-foregroundGrey" aria-hidden="true">
                        <polyline points="7 15 12 20 17 15" />
                        <polyline points="7 9 12 4 17 9" />
                      </svg>
                    </label>
                    {/* Number of lines */}
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 text-[12px] font-semibold leading-4 text-foregroundMuted">{label("baris")}</span>
                      <SegKonsol
                        nilai={linesAktif}
                        aria={label("baris")}
                        onPilih={(n) => ubahOpsi?.({ multiPv: n })}
                        pilihan={[1, 2, 3, 4, 5].map((n) => ({ nilai: n, teks: String(n), nonaktif: !ubahOpsi }))}
                      />
                    </div>
                    {/* Number of threads — build ini single-thread, terkunci 1 */}
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 text-[12px] font-semibold leading-4 text-foregroundMuted">{label("utas")}</span>
                      <SegKonsol
                        nilai={1}
                        aria={label("utas")}
                        pilihan={[
                          { nilai: 1, teks: "1", nonaktif: true, judul: t("analisa.papanAnalisis.utasTerkunci") },
                          { nilai: 2, teks: "2", nonaktif: true, judul: t("analisa.papanAnalisis.utasTerkunci") },
                        ]}
                      />
                    </div>
                    {/* Size of Hash — slider; commit ke engine saat lepas */}
                    <div className="flex items-center justify-between gap-3">
                      <span className="min-w-0 text-[12px] font-semibold leading-4 text-foregroundMuted">{label("hash")}</span>
                      <div className="flex w-[55%] min-w-0 shrink-0 items-center gap-2">
                        <input
                          type="range"
                          min={HASH_MIN}
                          max={HASH_MAKS}
                          step={16}
                          value={hashGeser}
                          disabled={!ubahOpsi}
                          aria-label={label("hash")}
                          onChange={(event) => setHashGeser(Number(event.target.value))}
                          onPointerUp={terapkanHash}
                          onKeyUp={terapkanHash}
                          onBlur={terapkanHash}
                          className="hash-slider"
                          style={{ "--isi-hash": `${persenHash}%` }}
                        />
                        <span className="w-7 shrink-0 text-right font-mono text-[11px] text-foregroundGrey tabular-nums">{hashGeser}</span>
                      </div>
                    </div>
                  </div>
                )}

                {sub === "report" && (
                  <>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className={`${tombol} h-[34px] min-w-0 flex-1 gap-2`}
                        onClick={() => (laporanJalan ? laporan?.batal?.() : laporan?.jalankan?.())}
                        disabled={!laporan || (!laporanJalan && (!engineSiap || riwayat.length < 2))}
                        title={
                          engineSiap
                            ? riwayat.length < 2
                              ? label("belumLangkah")
                              : label("buatReport")
                            : label("engineIsi")
                        }
                        aria-label={laporanJalan ? label("batalLaporan") : label("buatReport")}
                        data-uji="buat-report"
                      >
                        {laporanJalan ? <X size={14} /> : <Search size={14} />}
                        {laporanJalan ? label("batalLaporan") : label("buatReport")}
                      </button>
                      {laporanJalan && (
                        <span role="status" className="shrink-0 font-mono text-[11px] text-foregroundGrey">
                          {keadaanLaporan.selesai}/{keadaanLaporan.total}
                        </span>
                      )}
                    </div>
                    {laporanJalan && (
                      <p className="text-[11.5px] text-foregroundGrey">{label("progresLaporan")}</p>
                    )}
                    {keadaanLaporan?.status === "gagal" && (
                      <p role="alert" className="text-[11.5px] text-foregroundGrey">
                        {label("laporanGalat")}
                      </p>
                    )}
                    <div className="grid shrink-0 grid-cols-2 gap-2" data-uji="kartu-akurasi">
                        {[
                          ["putih", akurasiLive?.putih],
                          ["hitam", akurasiLive?.hitam],
                        ].map(([kunci, sisi]) => (
                          <div key={kunci} className={`${kartu} flex flex-col gap-0.5 p-2.5`}>
                            <span className="text-[11px] font-bold uppercase tracking-wide text-foreground">
                              {label(kunci)}
                            </span>
                            <span className="text-lg font-bold leading-tight text-foreground">
                              {Number.isFinite(sisi?.akurasi) ? `${sisi.akurasi.toFixed(1)}%` : "—"}
                            </span>
                            <span className="text-[11px] text-foregroundGrey">
                              {Number.isFinite(sisi?.acpl) ? sisi.acpl.toFixed(1) : "—"} ACPL
                              {` · ${Number.isFinite(sisi?.jumlah) ? sisi.jumlah : "—"} ${label("langkahDinilai")}`}
                            </span>
                          </div>
                        ))}
                    </div>
                    <div className={`${kartu} flex shrink-0 flex-col gap-2 p-2.5`}>
                      <div className="inline-flex w-fit rounded border border-border bg-backgroundBoxBox p-0.5">
                        {[
                          ["cp", "CP"],
                          ["wdl", "WDL"],
                        ].map(([v, teks]) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setGrafik(v)}
                            aria-pressed={grafik === v}
                            className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              grafik === v
                                ? "bg-backgroundBoxDarker text-foreground"
                                : "text-foregroundGrey hover:text-foreground"
                            }`}
                          >
                            {teks}
                          </button>
                        ))}
                      </div>
                      <GrafikLaporan
                        deret={grafikLive.map((titik, i) => {
                          const cadangan = dataLaporan?.deret?.[i];
                          const dasar = Number.isFinite(titik.cp) ? titik : cadangan ?? titik;
                          return { ...dasar, wdl: titik.wdl ?? cadangan?.wdl ?? null, nag: riwayat[i]?.nag ?? "" };
                        })}
                        mode={grafik}
                        aktif={indeks}
                        onPilih={navigasi}
                        label={label}
                      />
                      {grafikLive.some((titik) => Number.isFinite(titik.cp)) && (
                        <span className="text-[11px] text-foregroundGrey">{label("grafikPetunjuk")}</span>
                      )}
                    </div>
                    <div className={`${kartu} flex shrink-0 flex-col gap-2 p-3 text-[12.5px]`} data-uji="statistik-nag">
                      {dataLaporan && <p className="text-foregroundGrey">{dataLaporan.penilaian?.filter((entri) => kategoriReport(entri)).length ?? 0}/{riwayat.length - 1} {label("langkahDinilai")}</p>}
                      <div className="grid grid-cols-3 items-center text-center text-[10.5px] uppercase tracking-wide text-foregroundGrey">
                        <span>{label("putih")}</span><span>{label("anotasi")}</span><span>{label("hitam")}</span>
                      </div>
                      {KATEGORI_REPORT.map((kategori) => (
                        <div key={kategori} className="grid grid-cols-3 items-center text-center" data-kategori={kategori}>
                          <span className="font-medium text-foregroundGrey">{dataLaporan ? statistikReport.w[kategori] ?? 0 : "—"}</span>
                          <span className="text-foreground">{labelPenilaian(kategori)}</span>
                          <span className="font-medium text-foregroundGrey">{dataLaporan ? statistikReport.b[kategori] ?? 0 : "—"}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {sub === "log" && (
                  <>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="flex overflow-hidden rounded border border-border bg-backgroundBoxBox">
                        <button
                          type="button"
                          className={`${ikon} h-[26px] w-7 rounded-none`}
                          {...disabled}
                          aria-label={label("segarkanLog")}
                          title={label("segarkanLog")}
                        >
                          <RefreshCw size={14} />
                        </button>
                        <button
                          type="button"
                          className={`${ikon} h-[26px] w-7 rounded-none border-l border-border`}
                          {...disabled}
                          aria-label={label("salinLog")}
                          title={label("salinLog")}
                        >
                          <Copy size={14} />
                        </button>
                      </div>
                      <div className="flex rounded border border-border bg-backgroundBoxBox p-0.5 text-[11px]">
                        {[
                          ["all", label("semua")],
                          ["gui", "GUI"],
                          ["engine", label("engine")],
                        ].map(([v, teks]) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setFilterLog(v)}
                            aria-pressed={filterLog === v}
                            className={`rounded px-2 py-0.5 transition-colors ${
                              filterLog === v
                                ? "bg-backgroundBoxDarker text-foreground"
                                : "text-foregroundGrey hover:text-foreground"
                            }`}
                          >
                            {teks}
                          </button>
                        ))}
                      </div>
                      <div className="relative min-w-[100px] flex-1">
                        <Search
                          size={12}
                          className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-foregroundGrey"
                        />
                        <input
                          readOnly
                          className={`${input} h-[26px] w-full py-0 pl-6 pr-2 text-[11px]`}
                          placeholder={label("filterLog")}
                          aria-label={label("filterLog")}
                        />
                      </div>
                      <select
                        className={`${input} h-[26px] py-0 text-[11px]`}
                        {...disabled}
                        aria-label={label("pilihEngine")}
                      >
                        <option>Stockfish</option>
                      </select>
                    </div>
                    <div className="flex min-h-[180px] flex-1 flex-col items-center justify-center gap-2 text-foregroundGrey">
                      <div className="grid h-8 w-8 place-items-center rounded border border-border">
                        <Terminal size={16} />
                      </div>
                      <span className="text-[12.5px]">{label("logIsi")}</span>
                    </div>
                  </>
                )}
              </div>
              <Strip items={["engine", "report", "setting", "log"]} nilai={sub} pilih={setSub} label={label} />
            </div>
          )}

          {tab === "database" && (
            <div className="flex h-full min-h-[260px]">
              <div className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded border border-border bg-backgroundBox p-0.5 text-[11.5px]">
                    {[
                      ["lokal", "sumberLokal"],
                      ["lichessAll", "lichessAll"],
                      ["lichessMasters", "lichessMasters"],
                    ].map(([v, kunci]) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setSumber(v)}
                        aria-pressed={sumber === v}
                        className={`rounded px-2.5 py-1 transition-colors ${
                          sumber === v
                            ? "bg-backgroundBoxBox text-foreground"
                            : "text-foregroundGrey hover:text-foreground"
                        }`}
                      >
                        {label(kunci)}
                      </button>
                    ))}
                  </div>
                  <fieldset
                    key={sumber}
                    disabled={sumber === "lichessMasters"}
                    title={sumber === "lichessMasters" ? label("filterMastersKet") : undefined}
                    className="min-w-0 disabled:opacity-50"
                  >
                    {sumber === "lokal" ? (
                      <PilihRingkas
                        ariaLabel={label("pilihDatabase")}
                        lebar="w-[160px]"
                        nilai={databaseDipilih}
                        pilihan={[{ id: "", label: label("pilihDatabase") }, { id: "grandmaster", label: "Grandmaster" }, { id: "pembukaan", label: label("pembukaan") }]}
                        onChange={setDatabaseDipilih}
                      />
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <PilihRingkas
                          ariaLabel={label("kecepatan")}
                          lebar="w-[118px]"
                          nilai={kecepatan}
                          pilihan={pilihanKecepatan}
                          onChange={setKecepatan}
                        />
                        <PilihRingkas
                          ariaLabel={label("rating")}
                          lebar="w-[118px]"
                          nilai={ratingFilter}
                          pilihan={pilihanRating}
                          onChange={setRatingFilter}
                        />
                      </span>
                    )}
                  </fieldset>
                  <span className="text-xs text-foregroundGrey">{pembukaanMode ? `${pembukaan.totalGaris} ${label("pembukaanGaris")}` : `${sumber === "lokal" ? (database.data ? `${database.data.ids.length.toLocaleString()} ` : "— ") : (databaseLichess.status === "siap" && databaseLichess.data ? `${databaseLichess.data.total.toLocaleString()} ` : "— ")}${label("pertandingan")}`}</span>
                </div>
                {sumber === "lichessMasters" && <p className="text-xs text-foregroundGrey">{label("filterMastersKet")}</p>}
                {sumber === "lichessAll" && <p className="text-xs text-foregroundGrey">{label("ratingBucketKet")}</p>}
                {sumber === "lokal" && !databaseDipilih ? (
                  <div className="space-y-1 text-[12.5px] text-foreground"><p>{label("databaseIsi")}</p></div>
                ) : sumber === "lokal" && pembukaanMode ? (
                  <TabelPembukaan data={pembukaan} adaLangkah={movesUci.length > 0} onBukaGaris={onBukaPartaiDatabase ? bukaGaris : null} label={label} />
                ) : sumber === "lokal" ? (
                  <>
                    {(database.status === "impor" || database.status === "cari") && <p role="status" className="text-xs text-foregroundGrey">{label(database.status === "impor" ? "databaseIndeks" : "databaseCari")} {database.total ? `${database.selesai.toLocaleString()} / ${database.total.toLocaleString()}` : "…"}</p>}
                    {database.status === "galat" && <p role="alert" className="text-xs text-foregroundGrey">{label("databaseGalat")}: {database.galat}</p>}
                    {database.status === "siap" && database.data && database.cache && <p className="text-xs text-foregroundGrey">{label("databaseCache")}</p>}
                    {database.gagal > 0 && <p className="text-xs text-foregroundGrey">{label("databaseDilewati")}: {database.gagal}</p>}
                    {database.status === "siap" && database.data && dbSub === "statistik" && (
                      <TabelStatistik langkah={database.data.langkah} editor={editor} onLangkah={onLangkahDatabase} label={label} />
                    )}
                    {database.status === "siap" && database.data && dbSub === "partai" && (
                      <div data-uji="database-partai" className="space-y-2">
                        <table className="w-full text-left text-xs"><thead><tr><th>{label("putih")}</th><th>{label("hitam")}</th><th>{label("databaseTanggal")}</th><th>{label("databaseHasil")}</th></tr></thead>
                          <tbody>{database.daftar.map((p) => <tr key={p.id} className="border-t border-border"><td><button type="button" className="py-1.5 text-left underline" onClick={() => database.buka(p.id)}>{p.putih}{p.putihElo ? ` (${p.putihElo})` : ""}</button></td><td>{p.hitam}{p.hitamElo ? ` (${p.hitamElo})` : ""}</td><td>{p.tanggal}</td><td>{p.hasil}</td></tr>)}</tbody>
                        </table>
                        {!database.data.ids.length && <p className="text-xs text-foregroundGrey">{label("databaseKosong")}</p>}
                        <div className="flex items-center gap-2"><button type="button" className={tombol} disabled={database.halaman <= 1} onClick={() => database.ubahHalaman(database.halaman - 1)}>{label("sebelum")}</button><span className="text-xs">{database.halaman} / {Math.max(1, Math.ceil(database.data.ids.length / 20))}</span><button type="button" className={tombol} disabled={database.halaman >= Math.ceil(database.data.ids.length / 20)} onClick={() => database.ubahHalaman(database.halaman + 1)}>{label("sesudah")}</button></div>
                      </div>
                    )}
                    {dbSub === "opsi" && <p className="text-xs text-foregroundGrey">{unavailable}</p>}
                  </>
                ) : (
                  <>
                    {databaseLichess.status === "cari" && <p role="status" className="text-xs text-foregroundGrey">{label("databaseCari")}…</p>}
                    {databaseLichess.status === "galat" && <p role="alert" className="text-xs text-foregroundGrey">{label("databaseGalat")}: {label(databaseLichess.galat === "HTTP 429" ? "lichessBatas" : /^(responsInvalid|filterInvalid|jaringanGagal)$/.test(databaseLichess.galat) ? databaseLichess.galat : "lichessHttpGagal")} {/^HTTP \d{3}$/.test(databaseLichess.galat) ? `(${databaseLichess.galat})` : ""} <button type="button" className={tombol} onClick={databaseLichess.cobaUlang}>{label("databaseCobaUlang")}</button></p>}
                    {/401|403/.test(databaseLichess.galat) && <p role="alert" className="text-xs text-foregroundGrey">{label("lichess401Token")} <a href="https://lichess.org/account/oauth/token" target="_blank" rel="noreferrer" className="underline">lichess.org/account/oauth/token</a></p>}
                    {databaseLichess.status === "siap" && databaseLichess.data && dbSub === "statistik" && (
                      <TabelStatistik langkah={databaseLichess.data.langkah} editor={editor} onLangkah={onLangkahDatabase} label={label} />
                    )}
                    {databaseLichess.status === "siap" && databaseLichess.data && dbSub === "partai" && (
                      <div data-uji="database-partai" className="space-y-2">
                        <table className="w-full text-left text-xs"><thead><tr><th>{label("putih")}</th><th>{label("hitam")}</th><th>{label("databaseTanggal")}</th><th>{label("databaseHasil")}</th></tr></thead>
                          <tbody>{databaseLichess.data.daftar.map((p) => <tr key={p.id} className="border-t border-border"><td><a href={`https://lichess.org/${p.id}`} target="_blank" rel="noreferrer" title={label("lichessPartaiHint")} className="inline-flex items-center gap-1 py-1.5 text-left text-foreground underline">{p.putih}{p.putihElo ? ` (${p.putihElo})` : ""}<ExternalLink size={11} className="shrink-0 text-foregroundGrey" /></a></td><td className="py-1.5 text-foreground">{p.hitam}{p.hitamElo ? ` (${p.hitamElo})` : ""}</td><td className="py-1.5 text-foregroundGrey">{p.tanggal}</td><td className="py-1.5 text-foregroundGrey">{p.hasil}</td></tr>)}</tbody>
                        </table>
                        {!databaseLichess.data.daftar.length && <p className="text-xs text-foregroundGrey">{label("databaseKosong")}</p>}
                        <p className="text-[11px] text-foregroundGrey">{label("lichessPartaiHint")}</p>
                      </div>
                    )}
                    {dbSub === "opsi" && (
                      <div className="space-y-2 text-[12.5px] text-foreground" data-uji="opsi-lichess">
                        <p className="text-xs text-foregroundGrey">{label("sumberLichessKet")}</p>
                        <label htmlFor={`${id}-token-lichess`} className="block text-xs font-medium text-foreground">{label("tokenLichess")}</label>
                        <form className="flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); terapkanToken(tokenInput); }}>
                          <input
                            id={`${id}-token-lichess`}
                            type="password"
                            autoComplete="off"
                            spellCheck={false}
                            value={tokenInput}
                            onChange={(e) => setTokenInput(e.target.value)}
                            onBlur={() => terapkanToken(tokenInput)}
                            placeholder={label("tokenLichessPlaceholder")}
                            aria-label={label("tokenLichess")}
                            className="h-8 min-w-0 flex-1 rounded border border-border bg-background px-2 text-xs text-foreground placeholder:text-foregroundGrey"
                          />
                          <button type="submit" className={tombol}>{label("tokenLichessTerapkan")}</button>
                          {tokenInput && <button type="button" className={tombol} onClick={() => terapkanToken("")}>{label("tokenLichessHapus")}</button>}
                        </form>
                        <p className="text-[11px] leading-snug text-foregroundGrey">{label("tokenLichessHint")}</p>
                        <a href="https://lichess.org/account/oauth/token" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-foreground underline">{label("tokenLichessBuat")}<ExternalLink size={11} className="shrink-0" /></a>
                      </div>
                    )}
                  </>
                )}
              </div>
              {!pembukaanMode && <Strip items={["statistik", "partai", "opsi"]} nilai={dbSub} pilih={setDbSub} label={label} />}
            </div>
          )}

          {tab === "anotasi" && (
            <div className="flex h-full min-h-[260px] flex-col gap-2.5 overflow-y-auto p-3">
              <div className="grid grid-cols-6 gap-1.5">
                {NAG_UTAMA.map(([simbol, warna, kunci]) => {
                  const aktif = nagAktif === simbol;
                  return (
                    <button
                      key={simbol}
                      type="button"
                      onClick={() => ubah({ nag: toggleNag(nagAktif, simbol) })}
                      disabled={!bisaAnotasi}
                      aria-pressed={aktif}
                      aria-label={label(kunci)}
                      title={bisaAnotasi ? label(kunci) : label("belumLangkah")}
                      className={`h-[28px] rounded border font-bold text-[12.5px] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        aktif
                          ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker"
                          : `border-border bg-backgroundBoxBox hover:bg-backgroundBoxBoxHover ${warna}`
                      }`}
                    >
                      {simbol}
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setNagTambahan((v) => !v)}
                  aria-expanded={nagTambahan}
                  aria-label={label("nagTambahan")}
                  title={label("nagTambahan")}
                  className="rounded p-0.5 text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground"
                >
                  <ChevronDown size={14} className={nagTambahan ? "rotate-180 transition-transform" : "transition-transform"} />
                </button>
              </div>
              {nagTambahan && (
                <div className="flex flex-col gap-1.5" data-uji="nag-lanjutan">
                  <div className="grid grid-cols-6 gap-1.5">
                    {NAG_TAMBAHAN.map((simbol) => (
                      <button
                        key={simbol}
                        type="button"
                        onClick={() => ubah({ nag: toggleNag(nagAktif, simbol) })}
                        disabled={!bisaAnotasi}
                        aria-pressed={nagAktif === simbol}
                        aria-label={`${label("anotasi")} ${simbol}`}
                        title={bisaAnotasi ? `${label("anotasi")} ${simbol}` : label("belumLangkah")}
                        className={`${tombol} h-[26px] px-0 text-[11.5px] ${
                          nagAktif === simbol ? "border-backgroundBoxBoxHighlighted text-foreground" : ""
                        }`}
                      >
                        {simbol}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-6 gap-1.5" role="group" aria-label={label("nagLanjutan")}>
                    {NAG_LANJUTAN.map((simbol) => (
                      <button
                        key={simbol}
                        type="button"
                        onClick={() => ubah({ nag: toggleNag(nagAktif, simbol) })}
                        disabled={!bisaAnotasi}
                        aria-pressed={nagAktif === simbol}
                        aria-label={`${label("nagLanjutan")} ${simbol}`}
                        title={bisaAnotasi ? `${label("nagLanjutan")} ${simbol}` : label("belumLangkah")}
                        className={`${tombol} h-[26px] px-0 text-[11.5px] ${
                          nagAktif === simbol ? "border-backgroundBoxBoxHighlighted text-foreground" : ""
                        }`}
                      >
                        {simbol}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className={`${kartu} flex flex-1 flex-col`}>
                <div className="flex flex-wrap items-center gap-1 border-b border-border p-1.5">
                  <div className="flex overflow-hidden rounded border border-border">
                    <button type="button" onClick={() => sisip("**")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center text-[11px] font-bold text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("tebal")} title={label("tebal")}>B</button>
                    <button type="button" onClick={() => sisip("*")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[11px] italic text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("miring")} title={label("miring")}>I</button>
                    <button type="button" onClick={() => sisip("<u>", "</u>")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[11px] text-foreground underline hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("garisBawah")} title={label("garisBawah")}>U</button>
                    <button type="button" onClick={() => sisip("~~")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[11px] text-foreground line-through hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("coret")} title={label("coret")}>S</button>
                    <button type="button" onClick={buangFormat} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[11px] text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("hapusFormat")} title={label("hapusFormat")}>Tx</button>
                  </div>
                  <div className="flex overflow-hidden rounded border border-border">
                    {["H1", "H2", "H3", "H4"].map((h, i) => (
                      <button key={h} type="button" onClick={() => sisip(`${"#".repeat(i + 1)} `, "", true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[10px] font-semibold text-foreground first:border-l-0 hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={h}>{h}</button>
                    ))}
                  </div>
                  <div className="flex overflow-hidden rounded border border-border">
                    <button type="button" onClick={() => sisip("> ", "", true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center text-[12px] text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("kutipan")} title={label("kutipan")}>❝</button>
                    <button type="button" onClick={() => sisip("\n---\n")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[12px] text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("pemisah")} title={label("pemisah")}>—</button>
                    <button type="button" onClick={() => sisip("- ", "", true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("daftarPoin")} title={label("daftarPoin")}><List size={12} /></button>
                    <button type="button" onClick={() => sisip("1. ", "", true)} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-[10px] font-semibold text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("daftarNomor")} title={label("daftarNomor")}>1.</button>
                  </div>
                  <div className="flex overflow-hidden rounded border border-border">
                    <button type="button" onClick={() => sisip("[", "](https://)")} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("tautan")} title={label("tautan")}><Share2 size={12} /></button>
                    <button type="button" onClick={buangFormat} disabled={!bisaAnotasi} className="grid h-6 w-6 place-items-center border-l border-border text-foreground hover:bg-backgroundBoxBoxHover disabled:cursor-not-allowed disabled:opacity-50" aria-label={label("lepasTautan")} title={label("lepasTautan")}><X size={12} /></button>
                  </div>
                </div>
                <textarea
                  ref={refKomentar}
                  value={posisi?.komentar ?? ""}
                  onChange={(e) => ubah({ komentar: e.target.value })}
                  disabled={!bisaAnotasi}
                  className="min-h-[140px] flex-1 resize-none bg-transparent p-3 text-[13px] text-foreground placeholder:text-foregroundGrey focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  placeholder={bisaAnotasi ? label("tulisKomentar") : label("petunjuk")}
                  aria-label={label("tulisKomentar")}
                  data-uji="komentar-langkah"
                />
              </div>
            </div>
          )}

          {tab === "info" && (
            <div className="flex h-full min-h-[260px] flex-col gap-3 overflow-y-auto p-3">
              <div className="grid grid-cols-2 gap-2">
                {["White", "Black", "WhiteElo", "BlackElo", "Event", "Site", "Date", "Round"].map((key) => (
                  <label key={key} className="flex min-w-0 flex-col gap-1 text-xs text-foregroundGrey">
                    {label(`info${key}`)}
                    <input className={`${input} w-full`} value={headers[key] ?? ""} onChange={(e) => onHeaders?.({ ...headers, [key]: e.target.value })} />
                  </label>
                ))}
                <label className="flex flex-col gap-1 text-xs text-foregroundGrey">{label("infoResult")}
                  <select className={input} value={headers.Result ?? "*"} onChange={(e) => onHeaders?.({ ...headers, Result: e.target.value })}>
                    {["*", "1-0", "0-1", "1/2-1/2"].map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1 text-xs text-foregroundGrey">FEN
                <input aria-label="FEN" className={`${input} w-full font-mono`} value={fenDraftInfo} onChange={(e) => setFenDraftInfo(e.target.value)} />
              </label>
              <div className="flex gap-2">
                <button type="button" className={tombol} disabled={fenDraftInfo === posisi.fen} onClick={() => terapkanInfo("fen")}>{label("perbarui")}</button>
                <button type="button" className={ikon} onClick={() => salinTeks(fenDraftInfo)} aria-label={label("salinFen")}><Copy size={14} /></button>
              </div>
              {galatInfo && <p role="alert" className="text-xs text-foreground">{galatInfo}</p>}
              <div className="flex flex-1 flex-col gap-2">
                <h3 className="text-[13px] font-bold text-foreground">PGN</h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  {["komentar", "glif", "markupTambahan"].map((kunci) => (
                    <label key={kunci} className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={opsiPgn[kunci]}
                        onChange={(e) => setOpsiPgn((kini) => ({ ...kini, [kunci]: e.target.checked }))}
                        className="accent-backgroundBoxBoxHighlighted"
                      />
                      <span className="text-foreground">{label(kunci)}</span>
                    </label>
                  ))}
                </div>
                <div className="relative flex-1">
                  <button
                    type="button"
                    className={`${ikon} absolute right-2 top-2 h-7 w-7`}
                    onClick={() => salinTeks(pgnDraftInfo)}
                    aria-label={label("salinPgn")}
                    title={label("salinPgn")}
                  >
                    <Copy size={14} />
                  </button>
                  <textarea aria-label="PGN" className={`${input} min-h-[160px] w-full resize-y whitespace-pre-wrap pr-10 font-mono text-xs`} value={pgnDraftInfo} onChange={(e) => setPgnDraftInfo(e.target.value)} />
                  <button type="button" className={tombol} disabled={pgnDraftInfo === pgnInfo} onClick={() => terapkanInfo("pgn")}>{label("perbarui")}</button>
                  <p className="mt-2 text-xs text-foregroundGrey">{label("totalLangkah")}: {riwayat.length - 1} · {label("kedalamanMaks")}: {riwayat.length - 1}</p>
                  <p className="text-xs text-foregroundGrey">{label("infoJalurTunggal")}</p>
                </div>
              </div>
            </div>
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
                  onClick={() => salinTeks(editor.teks)}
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
