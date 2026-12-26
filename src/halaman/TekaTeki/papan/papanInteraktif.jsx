import { PieceSVG } from "../../../components/svg/index.js";
/**
 * Papan catur interaktif teka-teki — diadopsi dari ChessClub
 * (`src/halaman/TekaTeki/PapanTekaTeki.jsx`), ditulis ulang untuk repo ini dan
 * disambungkan ke aset Maestro (PieceSVG, boardThemes, urlBidak, animasiBidak).
 *
 * Perilaku drag/klik ala chess.com (sumber acuan persis, bukan tebakan):
 *  - Klik bidak → klik petak tujuan (titik langkah sah); klik ulang = batal pilih.
 *  - Seret bidak: "bidak hantu" mengikuti kursor lewat transform DOM langsung
 *    (tanpa re-render → tanpa lag), `setPointerCapture` pada akar papan, slop
 *    5px untuk membedakan klik dari seret, `select-none` + preventDefault non-sentuh.
 *  - Klik kanan saat menyeret = batalkan (bidak kembali ke asal).
 *  - Klik kanan petak = tanda petak; seret klik kanan = panah (Shift/Ctrl/Alt →
 *    merah/hijau/biru); klik kiri = hapus semua tanda.
 *  - Hover petak sasaran langkah sah melapor `onHoverSasaran({from,to}|null)`
 *    (gaya PeshkaChess: induk menggambar panah balasan lawan); `panahBalasan`
 *    digambar pada lapisan panah yang sama, gelap dan transparan. Saat bidak
 *    diseret, petak yang dilintasi dilaporkan lewat jalur yang sama, sehingga
 *    chip eval dan panah balasan berperilaku identik untuk klik dan seret
 *    (satu paket PeshkaChess).
 *  - Luncuran bidak saat FEN berganti (Web Animations API, GESER_ISEPIC).
 *
 * Induk memiliki `terpilih`/`sasaran`; papan hanya melaporkan peristiwa.
 */
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PapanVisual, urlBidak } from "../../../components/chess/index.js";
import { boardThemes } from "../../../modul/sesi/preferensi.js";
import { orientasiEfektif, petakTerang, buatControllerInteraksi, buatControllerAnimasi, petakKeyboard, tangkapPointer, GESER_ISEPIC, durasiGeser, geseranDenganAsalEksplisit, petaBidak } from "../../../modul/papan/index.js";
import {
  daftarPetak,
  WARNA_PANAH,
  WARNA_PETAK,
  warnaDariPeristiwa,
  warnaTeksKoordinat,
} from "./geometriPapan.js";
import { useI18n } from "../../../lib/i18n.jsx";

/** Adapter bidak: karakter FEN → PieceSVG Maestro (tipe + warna, ukuran responsif). */
function BidakPapan({ kode, set }) {
  return PapanVisual.bidak({ piece: kode, set, size: "100%", className: "h-full w-full", adaptif: false, komponen: PieceSVG });
}

const ATRIBUT_PETAK_KOSONG = Object.freeze({});

const Petak = memo(function Petak({
  sq, baris, kolom, bidak, bisaSeret, dipilih, jadiSasaran, jadiTangkap, jadiPetunjuk,
  jadiSalah, jadiSkak, jadiAkhir, sedangDiseret, warnaMark, warnaPapan, setBidak, tampilKoordinat,
  tampilkanBidak = true,
  chip = null,
  atributTambahan = {},
  tabIndex = -1, onTekan, onKlik, onFokus, onTombol,
}) {
  const { t } = useI18n();
  const [chipMuncul, setChipMuncul] = useState(false);
  const terang = petakTerang(kolom, baris);
  const tampilLajur = tampilKoordinat === "tepi" && baris === 7 || tampilKoordinat === "semua";
  const tampilBaris = tampilKoordinat === "tepi" && kolom === 0 || tampilKoordinat === "semua";
  return PapanVisual.petak("button", {
    ...atributTambahan,
    type: "button", tabIndex: atributTambahan.tabIndex ?? tabIndex, "data-petak": sq,
    "aria-pressed": dipilih || undefined,
    "aria-label": t(bidak ? "tekaTeki.ariaPetakBidak" : "tekaTeki.ariaPetakKosong", {
      sq,
      bidak: bidak ? t(`tekaTeki.namaBidak.${bidak.toLowerCase()}`) : "",
      warna: bidak ? t(bidak === bidak.toUpperCase() ? "tekaTeki.warnaPutih" : "tekaTeki.warnaHitam") : "",
    }),
    onPointerDown: (e) => onTekan(e, sq), onClick: () => onKlik(sq),
    onMouseEnter: () => { if (chip) setChipMuncul(true); },
    onMouseLeave: () => { if (chip) setChipMuncul(false); },
    onFocus: () => { onFokus?.(sq); if (chip) setChipMuncul(true); },
    onBlur: () => { if (chip) setChipMuncul(false); },
    onKeyDown: (e) => onTombol?.(e, sq),
    style: { backgroundColor: terang ? warnaPapan.terang : warnaPapan.gelap, touchAction: bisaSeret ? "none" : undefined },
    className: `relative flex items-center justify-center border-0 p-0 outline-none focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500 ${bisaSeret ? "cursor-grab" : ""}`,
  },
    <>
      {PapanVisual.sorotTekaTeki({ akhir: jadiAkhir, petunjuk: jadiPetunjuk, salah: jadiSalah, skak: jadiSkak, dipilih, warnaMark, warnaPetak: WARNA_PETAK })}
      {chip && (
        <span data-chip={chip.teks} aria-hidden="true"
          className="pointer-events-none absolute bottom-[3%] left-1/2 z-10 -translate-x-1/2 rounded bg-black/70 px-1 font-mono text-[10px] font-bold leading-[1.35] text-white">
          {chip.teks}
        </span>
      )}
      {chip && chipMuncul && (
        <span role="tooltip" data-chip-tooltip=""
          className={`pointer-events-none absolute z-30 flex items-center gap-1.5 whitespace-nowrap rounded bg-black/85 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-white shadow-lg ${
            baris === 0 ? "top-full mt-0.5" : "bottom-full mb-0.5"
          } ${kolom === 0 ? "left-0" : kolom === 7 ? "right-0" : "left-1/2 -translate-x-1/2"}`}>
          {chip.mutu && <span aria-hidden="true" className="inline-block size-2 rounded-full" style={{ backgroundColor: chip.mutu === "ok" ? "#008800" : chip.mutu === "mi" ? "#bb8800" : "#bb0000" }} />}
          {chip.san} {chip.teks}
        </span>
      )}
      {tampilLajur && (
        <span data-koordinat="file" className="pointer-events-none absolute bottom-0.5 right-1 text-[9px] md:text-[10px] font-bold leading-none" style={{ color: terang ? warnaPapan.teksTerang : warnaPapan.teksGelap }}>{sq[0]}</span>
      )}
      {tampilBaris && (
        <span data-koordinat="rank" className="pointer-events-none absolute top-0.5 left-1 text-[9px] md:text-[10px] font-bold leading-none" style={{ color: terang ? warnaPapan.teksTerang : warnaPapan.teksGelap }}>{sq[1]}</span>
      )}
      {bidak && !sedangDiseret && tampilkanBidak && (
        <span data-bidak={bidak} className="relative z-10 flex h-[88%] w-[88%] items-center justify-center drop-shadow pointer-events-none">
          <BidakPapan kode={bidak} set={setBidak} />
        </span>
      )}
      {jadiSasaran && !bidak && !jadiTangkap && (
        <span data-bantu-sasaran="1" className="pointer-events-none absolute z-10 h-[30%] w-[30%] rounded-full bg-black/15" aria-hidden="true" />
      )}
      {jadiSasaran && (bidak || jadiTangkap) && (
        <span data-bantu-sasaran="1" data-tangkap={jadiTangkap ? "1" : undefined} className="pointer-events-none absolute inset-[3%] z-10 rounded-full border-4 border-black/30" aria-hidden="true" />
      )}
    </>
  );
});

export default function PapanInteraktif({
  fen,
  pratinjauPromosi = null,
  orientasi: orientasiFallback = "w",
  boardOrientation,
  terpilih = null,
  sasaran = [],
  sasaranTangkap = [],
  petunjuk = null,
  kesalahan = null,
  petakSkak = null,
  langkahAkhir = null,
  langkahLuncur = null,
  tanda = { panah: [], petak: {} },
  panahAnalisis = [],
  panahBalasan = [],
  chips = null,
  onHoverSasaran,
  tampilkanBidak = true,
  atributPetak = null,
  atributPapan = null,
  terkunci = false,
  membeku = false,
  modeEditor = false,
  setBidak = "cburnett",
  tema = 0,
  palet = null,
  tampilKoordinat = "tepi",
  tampilTitikLangkah = true,
  sorotLangkahAkhir = true,
  animasi = true,
  hapusTandaSaatKlik = true,
  onKlik,
  onPilih,
  onJatuh,
  onMulaiSeret,
  onSelesaiSeret,
  onBatalSeret,
  onBatalPilih,
  onHapusBidak,
  onTandaPetak,
  onTandaPanah,
  onHapusTanda,
}) {
  // Orientasi adalah proyeksi visual; FEN, giliran, dan aturan soal tetap
  // memakai nilai aslinya. `auto` mempertahankan fallback pihak/soal.
  const orientasi = orientasiEfektif(boardOrientation, orientasiFallback);
  const peta = useMemo(() => petaBidak(fen), [fen]);
  // Panah balasan lawan saat hover langkah sah (gaya PeshkaChess): induk
  // (PapanAnalisis) yang tahu PV engine, papan hanya melaporkan petak sasaran.
  const sasaranSet = useMemo(() => new Set(sasaran), [sasaran]);
  const onHoverSasaranRef = useRef(onHoverSasaran);
  onHoverSasaranRef.current = onHoverSasaran;
  const terpilihRef = useRef(terpilih);
  terpilihRef.current = terpilih;
  const sasaranSetRef = useRef(sasaranSet);
  sasaranSetRef.current = sasaranSet;
  const hoverPetakRef = useRef(null);
  // Saat seret, hover sasaran dilaporkan dari jalur elementFromPoint (pointer
  // capture menekan mouseover); ref ini menjaga agar laporan hanya keluar saat
  // petak yang dilintasi berubah — satu paket PeshkaChess klik + seret.
  const hoverSeretRef = useRef(null);
  function laporHover(sq) {
    const cb = onHoverSasaranRef.current;
    if (!cb) return;
    const dari = terpilihRef.current;
    cb(sq && dari && sasaranSetRef.current.has(sq) ? { from: dari, to: sq } : null);
  }
  function padaMouseOver(e) {
    // Selama seret, pelaporan hover datang dari jalur elementFromPoint di
    // padaGerak (pointer capture menekan mouseover); jalur ini diam saja.
    if (controller.aktif) return;
    if (!onHoverSasaranRef.current) return;
    const el = typeof e.target?.closest === "function" ? e.target.closest("[data-petak]") : null;
    const sq = el?.getAttribute("data-petak") ?? null;
    if (sq === hoverPetakRef.current) return;
    hoverPetakRef.current = sq;
    laporHover(sq);
  }
  function padaMouseLeave() {
    if (controller.aktif) return;
    if (hoverPetakRef.current == null) return;
    hoverPetakRef.current = null;
    laporHover(null);
  }
  // Pratinjau hanya memengaruhi render; FEN, giliran, aturan dan riwayat
  // tetap memakai posisi asli sampai pemain memilih jenis promosi.
  const petaTampilan = useMemo(() => {
    const from = pratinjauPromosi?.from;
    const to = pratinjauPromosi?.to;
    if (!from || !to || !["P", "p"].includes(peta[from])) return peta;
    const hasil = { ...peta, [to]: peta[from] };
    delete hasil[from];
    return hasil;
  }, [peta, pratinjauPromosi?.from, pratinjauPromosi?.to]);
  const petak = useMemo(() => daftarPetak(orientasi), [orientasi]);
  const setSasaran = useMemo(() => new Set(sasaran), [sasaran]);
  const setSasaranTangkap = useMemo(() => new Set(sasaranTangkap), [sasaranTangkap]);
  const giliran = fen.split(" ")[1] || "w";

  const akar = useRef(null);
  const geometri = useRef({ kiri: 0, atas: 0, kotak: 0 });
  const controllerRef = useRef(null);
  if (!controllerRef.current) controllerRef.current = buatControllerInteraksi();
  const controller = controllerRef.current;
  const [seret, setSeret] = useState(null); // { from } → bidak hantu terpasang
  const [petakFokus, setPetakFokus] = useState("e4");
  const hantuRef = useRef(null);
  const posisiTertahanRef = useRef(null);
  const baruBatalRef = useRef(false);
  const onBatalSeretRef = useRef(onBatalSeret);
  onBatalSeretRef.current = onBatalSeret;
  const batalkanSeretRef = useRef(() => {});
  const padaTekanRef = useRef(null);
  const onTekanPetak = useCallback((e, sq) => padaTekanRef.current(e, sq), []);
  const padaKlikPetakRef = useRef(null);
  const onKlikPetak = useCallback((sq) => padaKlikPetakRef.current(sq), []);
  const onFokusPetak = useCallback((sq) => setPetakFokus(sq), []);
  const padaTombolRef = useRef(null);
  const onTombolPetak = useCallback((e, sq) => padaTombolRef.current?.(e, sq), []);

  const fenSebelumRef = useRef(fen);
  const orientasiSebelumRef = useRef(orientasi);
  const lewatiGeserRef = useRef(null);
  const animasiJalanRef = useRef(null);
  const kananRef = useRef(null);
  const [panahSementara, setPanahSementara] = useState(null);

  function cariPetak(x, y) {
    if (typeof document === "undefined" || typeof document.elementFromPoint !== "function") return null;
    const el = document.elementFromPoint(x, y);
    return el?.closest?.("[data-petak]")?.getAttribute("data-petak") || null;
  }

  function batalkanSeretInternal() {
    if (!controller.aktif) return;
    controller.batal();
    kananRef.current = null;
    setSeret(null);
    setPanahSementara(null);
    if (hoverSeretRef.current != null) { hoverSeretRef.current = null; laporHover(null); }
    controller.tundaKlik();
    baruBatalRef.current = true;
    onBatalSeretRef.current?.();
  }
  batalkanSeretRef.current = batalkanSeretInternal;

  // Gestur tidak boleh menyelesaikan intent terhadap posisi/orientasi lama.
  const kunciInteraksiRef = useRef({ fen, orientasi, terkunci, modeEditor });
  useLayoutEffect(() => {
    const lama = kunciInteraksiRef.current;
    kunciInteraksiRef.current = { fen, orientasi, terkunci, modeEditor };
    if (lama.fen !== fen || lama.orientasi !== orientasi || lama.terkunci !== terkunci || lama.modeEditor !== modeEditor) batalkanSeretRef.current();
  }, [fen, orientasi, terkunci, modeEditor]);
  useEffect(() => () => {
    controller.batal();
  }, [controller]);

  // Klik kanan di seluruh dokumen selama seret → batalkan; telan klik "hantu"
  // pasca-seret HANYA di dalam papan (tombol di luar papan tetap bereaksi).
  useEffect(() => {
    if (terkunci) {
      if (controller.aktif) batalkanSeretRef.current();
      kananRef.current = null;
      setPanahSementara(null);
      if (hoverPetakRef.current != null || hoverSeretRef.current != null) {
        hoverPetakRef.current = null;
        hoverSeretRef.current = null;
        onHoverSasaranRef.current?.(null);
      }
      // Listener pointerup tidak lagi terpasang saat terkunci; jangan bawa
      // flag klik kompatibilitas/gestur lama ke layar yang diaktifkan lagi.
      baruBatalRef.current = false;
      controller.resetKlik();
      return undefined;
    }
    if (typeof document === "undefined") return undefined;
    const dok = document;
    function saatKlikKanan(e) {
      if (!controller.aktif) return;
      e.preventDefault();
      e.stopPropagation();
      batalkanSeretRef.current();
    }
    function onPointerDown(e) {
      if (e.button === 2) saatKlikKanan(e);
      else controller.resetKlik();
    }
    function onMouseDown(e) { if (e.button === 2) saatKlikKanan(e); }
    function onContextMenu(e) { saatKlikKanan(e); }
    function onPointerMove(e) { if (e.buttons & 2) saatKlikKanan(e); }
    function onClick(e) {
      if (!controller.ambilKlik()) return;
      if (!akar.current?.contains?.(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    }
    function onPointerUp() { if (baruBatalRef.current) baruBatalRef.current = false; }
    dok.addEventListener("pointerdown", onPointerDown, true);
    dok.addEventListener("mousedown", onMouseDown, true);
    dok.addEventListener("contextmenu", onContextMenu, true);
    dok.addEventListener("pointermove", onPointerMove, true);
    dok.addEventListener("click", onClick, true);
    dok.addEventListener("pointerup", onPointerUp, true);
    return () => {
      dok.removeEventListener("pointerdown", onPointerDown, true);
      dok.removeEventListener("mousedown", onMouseDown, true);
      dok.removeEventListener("contextmenu", onContextMenu, true);
      dok.removeEventListener("pointermove", onPointerMove, true);
      dok.removeEventListener("click", onClick, true);
      dok.removeEventListener("pointerup", onPointerUp, true);
    };
  }, [controller, terkunci]);

  function bacaGeometri() {
    const rect = akar.current?.getBoundingClientRect();
    if (rect && rect.width > 0) geometri.current = { kiri: rect.left, atas: rect.top, kotak: rect.width / 8 };
    return geometri.current;
  }
  function posisikanHantu(clientX, clientY) {
    posisiTertahanRef.current = { x: clientX, y: clientY };
    const el = hantuRef.current;
    if (!el) return;
    const { kiri, atas, kotak } = geometri.current;
    el.style.transform = `translate3d(${clientX - kiri - kotak / 2}px, ${clientY - atas - kotak / 2}px, 0)`;
  }
  useEffect(() => {
    if (seret && posisiTertahanRef.current) posisikanHantu(posisiTertahanRef.current.x, posisiTertahanRef.current.y);
  }, [seret]);

  /* ------------------------------------------------- animasi geser bidak */
  const sembunyikanBantuPilih = useCallback((sembunyi) => {
    const wadah = akar.current;
    if (!wadah) return;
    for (const el of wadah.querySelectorAll("[data-bantu-pilih], [data-bantu-sasaran]")) el.style.visibility = sembunyi ? "hidden" : "";
  }, []);
  if (!animasiJalanRef.current) animasiJalanRef.current = buatControllerAnimasi({ saatKosong: () => sembunyikanBantuPilih(false) });
  const animasikanBidak = useCallback((el, dx, dy, ghostEl = null) => {
    const durasi = typeof durasiGeser === "function" ? durasiGeser() : GESER_ISEPIC.durasi;
    return animasiJalanRef.current.mulai(el,
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0px, 0px)" }],
      { duration: durasi, easing: GESER_ISEPIC.kurva },
      { zIndex: 20, bersihTambahan: () => ghostEl?.remove?.() });
  }, []);
  const buatGhostTertangkap = useCallback((petakTujuanEl, kode) => {
    const sumber = urlBidak(setBidak, kode);
    if (!sumber || typeof document === "undefined") return null;
    const span = document.createElement("span");
    span.setAttribute("data-tertangkap", kode);
    span.setAttribute("aria-hidden", "true");
    span.className = "absolute z-[5] flex h-[88%] w-[88%] items-center justify-center pointer-events-none";
    const img = document.createElement("img");
    img.src = sumber;
    img.className = "h-full w-full";
    img.draggable = false;
    img.alt = "";
    span.appendChild(img);
    petakTujuanEl.appendChild(span);
    return span;
  }, [setBidak]);
  const hentikanSemuaAnimasi = useCallback(() => {
    animasiJalanRef.current.batalSemua();
    sembunyikanBantuPilih(false);
  }, [sembunyikanBantuPilih]);

  useLayoutEffect(() => {
    const fenLama = fenSebelumRef.current;
    const orientasiLama = orientasiSebelumRef.current;
    fenSebelumRef.current = fen;
    orientasiSebelumRef.current = orientasi;
    if (!animasi || fenLama !== fen) hentikanSemuaAnimasi();
    if (!animasi) return;
    if (orientasiLama !== orientasi) { hentikanSemuaAnimasi(); return; }
    const wadah = akar.current;
    if (!wadah) return;
    // Tanpa langkah yang menghasilkan posisi tampil (posisi awal soal, sesi
    // dikosongkan, soal diulang) tidak ada perpindahan bidak untuk dianimasikan:
    // posisi dipasang apa adanya. Tanpa penjaga ini, mengulang soal di tengah
    // luncuran akan meluncurkan bidak "kembali ke asal" — bukan langkah catur —
    // dan bertumpuk dengan luncuran lama yang masih berjalan.
    // `langkahLuncur` memisahkan asal luncuran (mis. langkah salah yang segera
    // dikembalikan) dari `langkahAkhir` yang tetap menjadi sorotan petak.
    const asalLuncur = langkahLuncur ?? langkahAkhir;
    const geseran = asalLuncur ? geseranDenganAsalEksplisit(fenLama, fen, asalLuncur) : [];
    if (!geseran.length) { if (fenLama !== fen) hentikanSemuaAnimasi(); return; }
    const papanRect = wadah.getBoundingClientRect();
    if (!papanRect.width) return;
    const lewati = lewatiGeserRef.current;
    lewatiGeserRef.current = null;
    const petaLama = petaBidak(fenLama);
    let ada = false;
    for (const g of geseran) {
      if (lewati && lewati.ke === g.ke && Date.now() - lewati.waktu < 1500) continue;
      const petakAsalEl = wadah.querySelector(`[data-petak="${g.dari}"]`);
      const petakTujuanEl = wadah.querySelector(`[data-petak="${g.ke}"]`);
      const bidakEl = petakTujuanEl?.querySelector?.("[data-bidak]");
      if (!petakAsalEl || !petakTujuanEl || !bidakEl) continue;
      const rectAsal = petakAsalEl.getBoundingClientRect();
      const rectTujuan = petakTujuanEl.getBoundingClientRect();
      if (!rectAsal.width || !rectTujuan.width) continue;
      const dx = rectAsal.left - rectTujuan.left;
      const dy = rectAsal.top - rectTujuan.top;
      if (!dx && !dy) continue;
      const tertangkap = petaLama[g.ke];
      const ghostEl = tertangkap && tertangkap !== g.bidak ? buatGhostTertangkap(petakTujuanEl, tertangkap) : null;
      if (animasikanBidak(bidakEl, dx, dy, ghostEl)) ada = true;
      else ghostEl?.remove?.();
    }
    if (ada) sembunyikanBantuPilih(true);
  }, [fen, orientasi, animasi, langkahAkhir, langkahLuncur, animasikanBidak, hentikanSemuaAnimasi, sembunyikanBantuPilih, buatGhostTertangkap]);
  useEffect(() => () => hentikanSemuaAnimasi(), [hentikanSemuaAnimasi]);

  /* -------------------------------------------------------------- seret */
  function mulaiSeret(e, petakAwal) {
    if (e.pointerType !== "touch") e.preventDefault();
    bacaGeometri();
    if (!controller.mulai({ dari: petakAwal, x: e.clientX, y: e.clientY, terpilihSebelumnya: terpilih === petakAwal, pointerId: e.pointerId }, akar.current)) return;
    setSeret({ from: petakAwal });
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => posisikanHantu(e.clientX, e.clientY));
    else posisikanHantu(e.clientX, e.clientY);
    if (onMulaiSeret) onMulaiSeret(petakAwal);
    else onPilih?.(petakAwal);
  }

  function padaTekan(e, petakAwal) {
    if (e.button === 2) {
      if (controller.aktif || baruBatalRef.current) { e.preventDefault(); batalkanSeretInternal(); return; }
      if (membeku) return;
      e.preventDefault();
      const warna = warnaDariPeristiwa(e);
      kananRef.current = { petak: petakAwal, warna };
      // Panah sementara memakai warna modifier yang sama dengan panah permanen,
      // supaya warna tidak berubah saat tombol dilepas.
      setPanahSementara({ from: petakAwal, to: petakAwal, warna });
      tangkapPointer(akar.current, e.pointerId);
      return;
    }
    if (e.button !== 0 || controller.aktif) return;
    if (hapusTandaSaatKlik) onHapusTanda?.();
    if (terkunci) return;
    baruBatalRef.current = false;
    const bidak = peta[petakAwal];
    const warnaBidak = bidak ? (bidak === bidak.toUpperCase() ? "w" : "b") : null;
    if (bidak && (modeEditor || warnaBidak === giliran)) mulaiSeret(e, petakAwal);
  }

  function padaGerak(e) {
    if (controller.aktif) {
      if (e.buttons & 2) { batalkanSeretInternal(); return; }
      if (!controller.gerak({ x: e.clientX, y: e.clientY, pointerId: e.pointerId })) return;
      bacaGeometri();
      posisikanHantu(e.clientX, e.clientY);
      // Petak tujuan yang sedang dilintasi: laporkan sebagai hover sasaran
      // (chip eval + panah balasan lawan, sama seperti mode klik).
      const dilintasi = cariPetak(e.clientX, e.clientY);
      if (dilintasi !== hoverSeretRef.current) {
        hoverSeretRef.current = dilintasi;
        laporHover(dilintasi);
      }
    }
    if (kananRef.current) {
      const kini = cariPetak(e.clientX, e.clientY);
      setPanahSementara((p) => {
        if (!p) return p;
        const tujuan = kini && kini !== p.from ? kini : p.from;
        return { ...p, to: tujuan };
      });
    }
  }

  function padaLepas(e) {
    if (e.button === 0 && controller.aktif) {
      if (controller.aktif.pointerId != null && e.pointerId !== controller.aktif.pointerId) return;
      const petakTujuan = controller.aktif.pindah ? cariPetak(e.clientX, e.clientY) : null;
      const { dari, pindah, tujuan, klikUlang } = controller.lepas({ pointerId: e.pointerId, petak: petakTujuan, editor: modeEditor });
      setSeret(null);
      hoverSeretRef.current = null;
      laporHover(null);
      // Sentuhan memicu klik sintetis setelah pointerup. Pilihan sudah
      // ditangani oleh mulai/selesai seret; klik itu akan membatalkannya lagi.
      if (e.pointerType === "touch") controller.tundaKlik();
      if (pindah && tujuan !== dari) {
        controller.tundaKlik();
        lewatiGeserRef.current = { ke: tujuan, waktu: Date.now() };
      }
      if (onSelesaiSeret) onSelesaiSeret(dari, tujuan, klikUlang);
      else if (pindah && tujuan !== dari) onJatuh?.(dari, tujuan);
      return;
    }
    if (e.button === 2) {
      if (baruBatalRef.current) { kananRef.current = null; setPanahSementara(null); baruBatalRef.current = false; return; }
      if (!kananRef.current) return;
      const { petak: asal, warna } = kananRef.current;
      const tujuan = cariPetak(e.clientX, e.clientY);
      // Warna modifier yang disimpan saat tombol ditekan wajib diteruskan;
      // sebelumnya selalu "bawaan" sehingga Shift/Ctrl/Alt tidak berpengaruh.
      if (tujuan && tujuan !== asal) onTandaPanah?.(asal, tujuan, warna);
      else if (tujuan) onTandaPetak?.(asal, warna);
      kananRef.current = null;
      setPanahSementara(null);
    }
  }

  function padaBatal(e) {
    if (controller.aktif && e?.pointerId != null && e.pointerId !== controller.aktif.pointerId) return;
    const adaSeret = !!controller.batal(e?.pointerId);
    kananRef.current = null;
    setSeret(null);
    setPanahSementara(null);
    if (hoverSeretRef.current != null) { hoverSeretRef.current = null; laporHover(null); }
    if (adaSeret) {
      controller.tundaKlik();
      baruBatalRef.current = true;
      onBatalSeretRef.current?.();
    }
  }

  function padaKlikPetak(sq) {
    if (controller.ambilKlik()) return;
    onKlik?.(sq);
  }
  function padaTombolPetak(e, sq) {
    if (modeEditor && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); onHapusBidak?.(sq); return; }
    if (e.key === "Escape") {
      if (controller.aktif) { e.preventDefault(); batalkanSeretInternal(); return; }
      if (terpilih) {
        e.preventDefault();
        if (onBatalPilih) onBatalPilih();
        else onBatalSeretRef.current?.();
      }
      return;
    }
    const tujuanSq = petakKeyboard(sq, orientasi === "w" ? "w" : "b", e.key, { homeEnd: true });
    if (!tujuanSq) return;
    e.preventDefault();
    setPetakFokus(tujuanSq);
    akar.current?.querySelector?.(`[data-petak="${tujuanSq}"]`)?.focus?.();
  }
  padaTekanRef.current = padaTekan;
  padaKlikPetakRef.current = padaKlikPetak;
  padaTombolRef.current = padaTombolPetak;

  const petakFokusAktif = petak.includes(petakFokus)
    ? petakFokus
    : (terpilih && petak.includes(terpilih) ? terpilih : petak[0]);

  const warnaPapan = useMemo(() => {
    const pilihan = palet ?? boardThemes[tema] ?? boardThemes[0];
    return {
      terang: pilihan.white,
      gelap: pilihan.black,
      teksTerang: warnaTeksKoordinat(pilihan.white, pilihan.black),
      teksGelap: warnaTeksKoordinat(pilihan.black, pilihan.white),
    };
  }, [tema, palet]);

  const lapisanPanah = useMemo(() => PapanVisual.panahTekaTeki({
    panah: tanda.panah, sementara: panahSementara, analisis: panahAnalisis || [], balasan: panahBalasan || [], petunjuk, orientasi, warna: WARNA_PANAH,
  }), [tanda.panah, panahSementara, panahAnalisis, panahBalasan, petunjuk, orientasi]);

  return (
    <div
      ref={akar}
      onPointerMove={padaGerak}
      onPointerUp={padaLepas}
      onPointerCancel={padaBatal}
      onLostPointerCapture={padaBatal}
      onMouseOver={padaMouseOver}
      onMouseLeave={padaMouseLeave}
      onPointerDown={(e) => { if (e.button === 2 && (controller.aktif || baruBatalRef.current)) { e.preventDefault(); batalkanSeretInternal(); } }}
      onContextMenu={(e) => { e.preventDefault(); if (controller.aktif) batalkanSeretInternal(); }}
      className={`relative w-full aspect-square select-none overflow-hidden rounded ring-1 ring-black/10 ${seret ? "cursor-grabbing" : ""}`}
    >
      <PapanVisual {...(atributPapan ?? {})} className="grid grid-cols-8 grid-rows-8 w-full h-full" petak={petak.map((sq, i) => {
          const baris = Math.floor(i / 8);
          const kolom = i % 8;
          const bidak = petaTampilan[sq] || "";
          const warnaBidak = bidak ? (bidak === bidak.toUpperCase() ? "w" : "b") : null;
          const infoPetak = {
            bidak,
            dipilih: terpilih === sq,
            jadiSasaran: tampilTitikLangkah && setSasaran.has(sq),
            jadiTangkap: setSasaranTangkap.has(sq),
            jadiPetunjuk: !!petunjuk && (petunjuk.from === sq || petunjuk.to === sq),
            jadiSalah: !!kesalahan && (kesalahan.from === sq || kesalahan.to === sq),
            jadiSkak: petakSkak === sq,
            jadiAkhir: sorotLangkahAkhir && !!langkahAkhir && (langkahAkhir.from === sq || langkahAkhir.to === sq),
            terkunci,
          };
          return (
            <Petak
              key={sq}
              sq={sq}
              baris={baris}
              kolom={kolom}
              bidak={bidak}
              atributTambahan={atributPetak?.(sq, infoPetak) ?? ATRIBUT_PETAK_KOSONG}
              bisaSeret={!!bidak && (modeEditor || warnaBidak === giliran) && !terkunci}
              dipilih={infoPetak.dipilih}
              jadiSasaran={infoPetak.jadiSasaran}
              jadiTangkap={infoPetak.jadiTangkap}
              jadiPetunjuk={infoPetak.jadiPetunjuk}
              jadiSalah={infoPetak.jadiSalah}
              jadiSkak={infoPetak.jadiSkak}
              jadiAkhir={infoPetak.jadiAkhir}
              sedangDiseret={!!seret && seret.from === sq}
              warnaMark={tanda.petak[sq] || null}
              chip={chips?.[sq] ?? null}
              warnaPapan={warnaPapan}
              setBidak={setBidak}
              tampilKoordinat={tampilKoordinat}
              tampilkanBidak={tampilkanBidak}
              tabIndex={sq === petakFokusAktif ? 0 : -1}
              onTekan={onTekanPetak}
              onKlik={onKlikPetak}
              onFokus={onFokusPetak}
              onTombol={onTombolPetak}
            />
          );
        })} />

      {lapisanPanah}

      {seret && peta[seret.from] && (
        <div ref={hantuRef} className="pointer-events-none absolute left-0 top-0 z-[70] will-change-transform" style={{ width: "12.5%", height: "12.5%" }} aria-hidden="true">
          <div className="h-full w-full scale-110 drop-shadow-2xl">
            <BidakPapan kode={peta[seret.from]} set={setBidak} />
          </div>
        </div>
      )}
    </div>
  );
}
