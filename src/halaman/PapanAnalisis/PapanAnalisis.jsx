"use client";

import { useContext, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Chess } from "chess.js";
import { useI18n } from "../../lib/i18n.jsx";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { KonteksMesin } from "../../modul/sesi/mesin.js";
import { useBoard } from "../../modul/sesi/papan.js";
import { mainkanSuaraLangkah } from "../../lib/suara.js";
import { PanelLayar } from "../../components/ui/index.js";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";
import { posisiAwal, riwayatDariPgn, tambahLangkah, ubahLangkah } from "./posisi.js";
import { statusPeraturan, klaimDraw, evaluasiTerminalJalur } from "./logika/peraturan.js";
import { bacaDraft, fenDraft, fenValid, ubahPetak, FEN_KOSONG } from "./logika/editorPosisi.js";
import { panahPv, panahBalasan, nilaiCpBaris, useAnalisaPapan } from "./logika/analisaPapan.js";
import { usePenilaianAnak, petaChip, barisUntukPanel } from "./logika/penilaianAnak.js";
import { useBantuanSeret } from "./logika/bantuanSeret.js";
import { gabungEvaluasi, ringkasAkurasiPapan, susunGrafik, useLaporanPapan } from "./logika/laporan.js";
// Bilah evaluasi yang sama dengan Report Analisa — dipakai ulang, bukan ditulis
// ulang, supaya tampilan dan arti angkanya identik di kedua layar.
import Evaluation from "../Analisa/komponen/game/evaluation.jsx";
import PanelAnalisis from "./PanelAnalisis.jsx";

export default function PapanAnalisis({ aktif = true, onKelolaEngine, pgnAwal, onBukaPartaiDatabase }) {
  const { t } = useI18n();
  const config = useContext(ConfigContext);
  const mesin = useContext(KonteksMesin);
  const statusEngine = mesin?.status ?? "mati";
  const engineSiap = statusEngine === "siap";
  const [riwayat, setRiwayat] = useState(() => {
    if (!pgnAwal) return posisiAwal();
    try { return riwayatDariPgn(pgnAwal); } catch { return posisiAwal(); }
  });
  const [indeks, setIndeks] = useState(0);
  const [orientasi, setOrientasi] = useState("w");
  const [editor, setEditor] = useState(null);
  const [kedalaman] = useBoard().depth;
  const multiPv = mesin?.opsi?.multiPv ?? 3;
  const opsi = mesin?.opsi;
  const kunciPengaturan = JSON.stringify([mesin?.idEngine, kedalaman, opsi?.mode, opsi?.movetime, opsi?.nodes, opsi?.hash, opsi?.threads, opsi?.skill, opsi?.limitStrength, opsi?.elo, multiPv]);
  const [panahBerantai, setPanahBerantai] = useState(false);
  // Mode PeshkaChess (chip eval petak tujuan, tooltip, tabel semua langkah,
  // panah balasan semua langkah) vs Mode Normal (MultiPV saja, bawaan lama).
  const [modePeshka, setModePeshka] = useState(true);
  const [tampilPanah, setTampilPanah] = useState(true);
  const [tampilkanBidak, setTampilkanBidak] = useState(true);
  const refPapan = useRef(null);
  const ukuran = useUkuranPapan(refPapan, aktif, 0);
  const posisi = riwayat[indeks];
  const peraturan = useMemo(() => statusPeraturan(riwayat, indeks), [riwayat, indeks]);
  const giliran = posisi.fen.split(" ")[1] === "b" ? "b" : "w";
  const label = (key) => t(`analisa.papanAnalisis.${key}`);
  // Analisa live dimiliki papan: bilah evaluasi dan panah memakai hasil yang
  // sama dengan baris MultiPV di panel. Tanpa provider mesin hook ini inert.
  const laporan = useLaporanPapan({ riwayat, mesin, aktif: aktif && !editor, kedalaman, kunciPengaturan });
  const analisa = useAnalisaPapan({ fen: posisi.fen, aktif: aktif && engineSiap && !editor, multiPv, kedalaman, kunciPengaturan });
  // Penilaian SEMUA langkah legal (PeshkaChess evalNext): worker Stockfish
  // kedua, menilai setiap posisi anak satu per satu. Dasar chip angka eval di
  // petak tujuan (saat bidak dipilih), tooltip SAN+eval+titik mutu, panah
  // balasan untuk semua langkah, dan tabel semua langkah di panel.
  const penilaian = usePenilaianAnak({ fen: posisi.fen, aktif: aktif && engineSiap && !editor && modePeshka, kedalaman, idEngine: mesin?.idEngine });
  const [evaluasiLive, setEvaluasiLive] = useState({});
  const [evaluasiStabil, setEvaluasiStabil] = useState({});
  const [pilihanNag, setPilihanNag] = useState({});
  useEffect(() => { setEvaluasiLive({}); setEvaluasiStabil({}); }, [kunciPengaturan]);
  useEffect(() => {
    if (!engineSiap || !analisa.statistik || analisa.fenStatistik !== posisi.fen || analisa.kunciPengaturan !== kunciPengaturan) return;
    setEvaluasiLive((sebelum) => ({ ...sebelum, [posisi.fen]: analisa.statistik }));
  }, [engineSiap, analisa.statistik, analisa.fenStatistik, analisa.kunciPengaturan, kunciPengaturan, posisi.fen]);
  useEffect(() => {
    const skor = analisa.statistik;
    if (!engineSiap || analisa.menghitung || !skor || skor.adaBatas || analisa.fenStatistik !== posisi.fen || analisa.kunciPengaturan !== kunciPengaturan) return;
    if (!Number.isFinite(skor.cp) && !Number.isFinite(skor.mate)) return;
    setEvaluasiStabil((sebelum) => sebelum[posisi.fen] ? sebelum : { ...sebelum, [posisi.fen]: skor });
  }, [engineSiap, analisa.menghitung, analisa.statistik, analisa.fenStatistik, analisa.kunciPengaturan, kunciPengaturan, posisi.fen]);
  // Terminal bergantung pada jalur/rekam klaim, bukan hanya FEN; jangan
  // menyimpannya dalam cache FEN yang dapat dipakai oleh posisi lain.
  const terminal = useMemo(() => evaluasiTerminalJalur(riwayat), [riwayat]);
  // Satu handler untuk menerapkan SAN ke papan (dipakai baris engine dan tabel database).
  const terapkanSanKePapan = (san) => {
    if (editor) return;
    try { const m = new Chess(posisi.fen).move(san); if (m) jalan({ from: m.from, to: m.to, promotion: m.promotion }); } catch { /* posisi telah berubah */ }
  };
  const grafikLive = useMemo(() => susunGrafik(riwayat, riwayat.map((entri, i) => terminal[i] ?? evaluasiLive[entri.fen])), [riwayat, terminal, evaluasiLive]);
  const evaluasiAkurasi = useMemo(() => gabungEvaluasi(riwayat, evaluasiStabil, laporan.keadaan.data?.evaluasi).map((skor, i) => terminal[i] ?? skor), [riwayat, terminal, evaluasiStabil, laporan.keadaan.data]);
  const akurasiLive = useMemo(() => engineSiap ? ringkasAkurasiPapan(riwayat, evaluasiAkurasi) : null, [engineSiap, riwayat, evaluasiAkurasi]);
  const riwayatTampil = useMemo(() => riwayat.map((entri, i) => ({
    ...entri, penilaianReport: laporan.keadaan.data?.penilaian?.[i - 1] ?? null, nag: pilihanNag[`${i}|${entri.fen}`] ?? (entri.nag || laporan.keadaan.data?.langkah?.[i - 1]?.nag || ""),
  })), [riwayat, laporan.keadaan.data, pilihanNag]);
  const chipsPeta = useMemo(() => petaChip(penilaian.baris), [penilaian.baris]);
  const barisSemua = useMemo(() => barisUntukPanel(penilaian.baris, giliran), [penilaian.baris, giliran]);
  // Panel analisa menampilkan SEMUA langkah legal (tabel semua langkah ala
  // PeshkaChess), terurut terbaik dulu. Objek `analisa` yang dikirim ke panel
  // mempertahankan statistik/menghitung/galat/kedalaman dari hook MultiPV.
  const analisaTampil = useMemo(() => (modePeshka ? { ...analisa, baris: barisSemua } : analisa), [modePeshka, analisa, barisSemua]);
  // Panah jalur terbaik: utamakan baris semua-langkah (PV relatif akar) bila
  // sudah dinilai; selagi menunggu, jatuh balik ke baris MultiPV.
  const terbaikLegacy = analisa.baris[0];
  const terbaikMapped = analisaTampil.baris[0];
  const terbaik = terbaikMapped?.pv?.length ? terbaikMapped : terbaikLegacy;
  const evaluasiBilah = terbaikMapped?.selesai && terbaikMapped?.evaluasi ? terbaikMapped.evaluasi : terbaikLegacy?.evaluasi;
  const panah = useMemo(
    () => (terbaik && tampilPanah ? panahPv(terbaik.pv, panahBerantai) : []),
    [terbaik, panahBerantai, tampilPanah],
  );
  // Panah balasan lawan (gaya PeshkaChess answerpv): muncul saat hover petak
  // sasaran langkah sah di papan atau baris tabel engine. Hanya dari hasil
  // pencarian posisi yang sedang tampil, bukan baris kedaluwarsa.
  const [balasanHover, setBalasanHover] = useState(null);
  const handleHoverSasaran = useCallback((info) => {
    if (!info || analisa.fenStatistik !== posisi.fen) { setBalasanHover(null); return; }
    // Mode PeshkaChess: semua langkah legal (bukan hanya MultiPV) — balasan
    // dari PV posisi anak, gaya answerpv PeshkaChess. Promosi non-ratu → ratu.
    if (modePeshka && penilaian.fenAkar === posisi.fen) {
      const kandidat = penilaian.baris.filter((b) => b.from === info.from && b.to === info.to);
      const pilih = kandidat.find((b) => !b.promosi || b.promosi === "q") ?? kandidat[0];
      if (pilih?.selesai && Array.isArray(pilih.pv) && pilih.pv[0]) {
        const uci = pilih.pv[0];
        setBalasanHover({ from: String(uci).slice(0, 2), to: String(uci).slice(2, 4) });
        return;
      }
    }
    const baris = analisa.baris.find((b) => Array.isArray(b?.pv) && b.pv[0]?.startsWith(info.from + info.to));
    setBalasanHover(baris ? panahBalasan(baris) : null);
  }, [analisa.baris, analisa.fenStatistik, penilaian.baris, penilaian.fenAkar, posisi.fen, modePeshka]);
  const handleHoverBaris = useCallback((baris) => {
    if (baris && analisa.fenStatistik !== posisi.fen) { setBalasanHover(null); return; }
    setBalasanHover(baris ? panahBalasan(baris) : null);
  }, [analisa.fenStatistik, posisi.fen]);
  useEffect(() => { setBalasanHover(null); }, [posisi.fen]);
  const panahBalasanArr = useMemo(() => (balasanHover ? [balasanHover] : []), [balasanHover]);

  // Bantuan langkah (assisted play ala ChessClub): sakelar mati bawaan; saat
  // nyala, seret bidak menyorot petak tujuan hijau/kuning/merah dan menggambar
  // panah merah balasan lawan — pencarian kilat di worker Stockfish KEDUA yang
  // dimuat hanya saat dipakai, terpisah dari analisa utama.
  const [bantuanNyala, setBantuanNyala] = useState(false);
  const seretDariRef = useRef(null);
  const nilaiTerbaik = useMemo(() => {
    const s = analisa.statistik;
    return s && analisa.fenStatistik === posisi.fen ? nilaiCpBaris({ cp: s.cp, mate: s.mate }) : null;
  }, [analisa.statistik, analisa.fenStatistik, posisi.fen]);
  const bantuan = useBantuanSeret({ aktif: bantuanNyala && !editor, fen: posisi.fen, nilaiTerbaik, idEngine: mesin?.idEngine });
  const { panggil: panggilBantuan, bersihkan: bersihkanBantuan } = bantuan;
  useEffect(() => { bersihkanBantuan(); }, [posisi.fen, bersihkanBantuan]);
  const lewatiPetak = useCallback((petak) => {
    if (!bantuanNyala || editor) return;
    const dari = seretDariRef.current;
    if (!petak || !dari || petak === dari) { bersihkanBantuan(); return; }
    let sah = false;
    try {
      sah = new Chess(posisi.fen).moves({ square: dari, verbose: true }).some((m) => m.to === petak);
    } catch { sah = false; }
    if (!sah) { bersihkanBantuan(); return; }
    panggilBantuan({ dari, tujuan: petak });
  }, [bantuanNyala, editor, posisi.fen, panggilBantuan, bersihkanBantuan]);

  function mulaiEditor() {
    setEditor({ draft: bacaDraft(posisi.fen), teks: posisi.fen, bidak: null, galat: false });
  }
  function aturDraft(draft) {
    setEditor((e) => e && ({ ...e, draft, teks: fenDraft(draft), galat: false }));
  }
  function teksEditor(teks) {
    setEditor((e) => e && ({ ...e, teks, draft: bacaDraft(teks) ?? e.draft, galat: false }));
  }
  function tutupEditor() {
    if (!editor || !fenValid(editor.teks)) { setEditor((e) => e && ({ ...e, galat: true })); return; }
    const fen = editor.teks.trim().replace(/\s+/g, " ");
    if (fen !== posisi.fen) {
      setRiwayat([{ fen, san: null, from: null, to: null, nag: "", komentar: "" }]);
      setIndeks(0);
      setEvaluasiLive({});
      setEvaluasiStabil({});
      setPilihanNag({});
    }
    setEditor(null);
  }
  function jalan(langkah) {
    const hasil = tambahLangkah(riwayat, indeks, langkah);
    if (!hasil) return;
    setRiwayat(hasil.riwayat);
    setIndeks(hasil.riwayat.length - 1);
    if (config?.boardSounds?.[0] ?? true) mainkanSuaraLangkah(hasil.hasil, hasil.game);
  }
  function ubahAnotasi(patch) {
    if (Object.hasOwn(patch, "nag")) setPilihanNag((sebelum) => ({ ...sebelum, [`${indeks}|${posisi.fen}`]: patch.nag }));
    setRiwayat((kini) => ubahLangkah(kini, indeks, patch));
  }
  function navigasi(ke) { if (!editor) setIndeks(Math.max(0, Math.min(riwayat.length - 1, ke))); }
  useEffect(() => {
    if (!aktif || editor) return undefined;
    function tekan(e) {
      if (e.defaultPrevented || e.target?.closest?.("input, textarea, select, [contenteditable=true], [role=dialog], [data-petak], [role=tablist]")) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); setIndeks((i) => Math.max(0, i - 1)); }
      else if (e.key === "ArrowRight") { e.preventDefault(); setIndeks((i) => Math.min(riwayat.length - 1, i + 1)); }
    }
    document.addEventListener("keydown", tekan);
    return () => document.removeEventListener("keydown", tekan);
  }, [aktif, riwayat.length, editor]);

  return <PanelLayar>
  <div className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-y-auto lg:flex-row lg:overflow-hidden" data-uji="papan-analisis">
    <section aria-label={label("papan")} className="flex min-w-0 flex-col items-center justify-center gap-3 lg:min-h-0 lg:flex-1">
      <div
        data-panel-sejajar="true"
        className="group/papan flex aspect-square w-full items-stretch justify-center gap-2 lg:aspect-auto lg:h-full lg:max-h-[640px]"
      >
        <div className="w-9 shrink-0" aria-hidden="true" />
        <div ref={refPapan} className="flex min-w-0 flex-1 items-center justify-center">
          <div className="relative shrink-0" style={{ width: ukuran }}>
            {!editor && engineSiap && terbaik && (
              <div className="absolute right-full top-0 mr-2">
                <Evaluation
                  size={ukuran}
                  white={orientasi === "w"}
                  advantage={evaluasiBilah}
                  whiteMoving={giliran === "w"}
                />
              </div>
            )}
            <PapanTekaTeki fen={editor ? fenDraft(editor.draft) : posisi.fen} pihak={orientasi} ukuran={ukuran} onLangkah={jalan} langkahAkhir={!editor && indeks ? posisi : null} langkahLuncur={!editor && indeks ? posisi : null} terkunci={false} panahAnalisis={editor ? [] : panah} panahBalasan={editor ? [] : panahBalasanArr} onHoverSasaran={handleHoverSasaran} chips={editor || !modePeshka ? null : chipsPeta} bantuanPetak={bantuanNyala && !editor ? bantuan.petakBantuan : null} bantuanPanah={bantuanNyala && !editor ? bantuan.panahBantuan : null} onLewatiPetak={lewatiPetak} onMulaiSeret={(petak) => { seretDariRef.current = petak; }} tampilkanBidak={editor ? true : tampilkanBidak}
              editor={editor ? { bidak: editor.bidak, onLetak: (sq, bidak) => aturDraft(ubahPetak(editor.draft, null, sq, bidak)), onPindah: (from, to) => aturDraft(ubahPetak(editor.draft, from, to)) } : null} />
          </div>
        </div>
      </div>
    </section>
    <PanelAnalisis
      label={label}
      labelPenilaian={(key) => t(`analisa.penilaian.${key}`)}
      onBukaPartaiDatabase={onBukaPartaiDatabase}
      onLangkahDatabase={terapkanSanKePapan}
      onLangkahAnalisis={terapkanSanKePapan}
      onHoverBaris={handleHoverBaris}
      editor={editor}
      onMulaiEditor={mulaiEditor}
      onTutupEditor={tutupEditor}
      onTeksEditor={teksEditor}
      onDraftEditor={aturDraft}
      onPilihBidakEditor={(bidak) => setEditor((e) => e && ({ ...e, bidak: e.bidak === bidak ? null : bidak }))}
      onResetEditor={(kosong) => aturDraft(bacaDraft(kosong ? FEN_KOSONG : posisiAwal()[0].fen))}
      onJatuhBidakEditor={(bidak, x, y) => {
        const petak = document.elementFromPoint(x, y)?.closest?.("[data-petak]");
        if (petak && refPapan.current?.contains(petak)) aturDraft(ubahPetak(editor.draft, null, petak.dataset.petak, bidak));
      }}
      peraturan={peraturan}
      onKlaimDraw={() => setRiwayat((kini) => klaimDraw(kini, indeks))}
      riwayat={riwayatTampil}
      grafikLive={grafikLive}
      akurasiLive={akurasiLive}
      indeks={indeks}
      navigasi={navigasi}
      balik={() => setOrientasi((v) => (v === "w" ? "b" : "w"))}
      onKelolaEngine={onKelolaEngine}
      analisa={analisaTampil}
      laporan={laporan}
      onUbahLangkah={ubahAnotasi}
      multiPv={multiPv}
      panahBerantai={panahBerantai}
      onPanahBerantai={setPanahBerantai}
      orientasi={orientasi}
      panah={panah}
      tampilPanah={tampilPanah}
      onTampilPanah={setTampilPanah}
      tampilkanBidak={tampilkanBidak}
      onTampilkanBidak={setTampilkanBidak}
      bantuanLangkah={bantuanNyala}
      onBantuanLangkah={setBantuanNyala}
      bantuanStatus={bantuan.status}
      modePeshka={modePeshka}
      onModePeshka={setModePeshka}
    />
  </div>
  </PanelLayar>;
}
