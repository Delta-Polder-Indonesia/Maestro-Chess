"use client";

import { useContext, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Chess } from "chess.js";
import { useI18n } from "../../lib/i18n.jsx";
import { ConfigContext, tulis } from "../../modul/sesi/preferensi.js";
import { KonteksMesin } from "../../modul/sesi/mesin.js";
import { useBoard } from "../../modul/sesi/papan.js";
import { orientasiEfektif } from "../../modul/papan/index.js";
import useSuaraGameSiap from "../../lib/useSuaraGameSiap.js";
import { mainkanSuara, mainkanSuaraLangkah, SUARA } from "../../lib/suara.js";
import { PanelLayar } from "../../components/ui/index.js";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";
import { posisiAwal, tambahLangkah, ubahLangkah } from "./posisi.js";
import { statusPeraturan, evaluasiTerminalJalur, hasilPermainan } from "./logika/peraturan.js";
import { bacaDraft, fenDraft, fenValid, ubahPetak, FEN_KOSONG } from "./logika/editorPosisi.js";
import { panahPv, panahBalasan, useAnalisaPapan } from "./logika/analisaPapan.js";
import { usePenilaianAnak, petaChip, barisUntukPanel } from "./logika/penilaianAnak.js";
import { gabungEvaluasi, ringkasAkurasiPapan, susunGrafik, useLaporanPapan } from "./logika/laporan.js";
// Bilah evaluasi yang sama dengan Report Analisa — dipakai ulang, bukan ditulis
// ulang, supaya tampilan dan arti angkanya identik di kedua layar.
import Evaluation from "../Analisa/komponen/game/evaluation.jsx";
import PanelAnalisis from "./PanelAnalisis.jsx";
import LencanaLangkah from "./komponen/analisis/LencanaLangkah.jsx";
import { laporanJalurCocok, ratingLaporanCocok } from "./logika/lencanaLangkah.js";
import { bacaInfoPgn } from "./logika/infoPartai.js";

export default function PapanAnalisis({ aktif = true, onKelolaEngine, pgnAwal, onBukaPartaiDatabase, onNarrationVideo, onMusicVideo }) {
  const { t } = useI18n();
  const config = useContext(ConfigContext);
  const mesin = useContext(KonteksMesin);
  const statusEngine = mesin?.status ?? "mati";
  const [engineDiizinkan, setEngineDiizinkan] = useState(false);
  const engineSiap = engineDiizinkan && statusEngine === "siap";
  const [imporAwal] = useState(() => {
    if (!pgnAwal) return { riwayat: posisiAwal(), headers: {}, galat: "", peringatan: "" };
    try {
      const data = bacaInfoPgn(pgnAwal);
      return { ...data, galat: "", peringatan: data.variasiDibuang ? "variasiDibuang" : "" };
    } catch {
      return { riwayat: posisiAwal(), headers: {}, galat: "infoTidakValid", peringatan: "" };
    }
  });
  const [kunciGame, setKunciGame] = useState(0);
  const [riwayat, setRiwayat] = useState(imporAwal.riwayat);
  const [headers, setHeaders] = useState(imporAwal.headers);
  const [galatImpor, setGalatImpor] = useState(imporAwal.galat);
  const [peringatanImpor, setPeringatanImpor] = useState(imporAwal.peringatan);
  useSuaraGameSiap(kunciGame, aktif && !galatImpor, config?.boardSounds?.[0] ?? true);
  function perbaruiPgn(teks) {
    const data = bacaInfoPgn(teks);
    setRiwayat(data.riwayat);
    setKunciGame((n) => n + 1);
    setHeaders(data.headers);
    setIndeks(0);
    setPilihanNag({});
    setEvaluasiLive({});
    setEvaluasiStabil({});
    setEditor(null);
    setGalatImpor("");
    setPeringatanImpor(data.variasiDibuang ? "variasiDibuang" : "");
  }
  function perbaruiFen(teks) {
    if (!fenValid(teks)) throw new Error("fenTidakValid");
    const game = new Chess(teks);
    setKunciGame((n) => n + 1);
    setRiwayat([{ fen: game.fen(), san: null, from: null, to: null, nag: "", komentar: "" }]);
    setHeaders((lama) => ({ ...lama, Result: "*" }));
    setGalatImpor("");
    setPeringatanImpor("");
    setIndeks(0);
    setPilihanNag({});
    setEvaluasiLive({});
    setEvaluasiStabil({});
    setEditor(null);
  }
  const [indeks, setIndeks] = useState(0);
  const [orientasi, setOrientasi] = useState("w");
  const orientasiVisual = orientasiEfektif(config?.boardOrientation?.[0], orientasi);
  const [editor, setEditor] = useState(null);
  const [kedalaman] = useBoard().depth;
  const multiPv = mesin?.opsi?.multiPv ?? 3;
  const opsi = mesin?.opsi;
  const kunciPengaturan = JSON.stringify([mesin?.idEngine, kedalaman, opsi?.mode, opsi?.movetime, opsi?.nodes, opsi?.hash, opsi?.threads, opsi?.skill, opsi?.limitStrength, opsi?.elo, multiPv]);
  // Panah Berantai & sakelar panah lain: tab Pengaturan → Panah; Move Feedback:
  // tab Pengaturan → Langkah (semuanya tersimpan di localStorage). panahBerantai
  // = rantai panah jalur engine terbaik bila bidak yang sama bergerak lagi
  // (gaya En Croissant Consecutive Arrows); tujuanBidak = paket PeshkaChess
  // (chip eval petak tujuan, tooltip, tabel semua langkah legal, panah
  // balasan) vs Mode Normal (MultiPV saja).
  // Tampil/sembunyikannya panah saran DAN sakelar panah balasan saat hover
  // memakai preferensi tersimpan yang sama dengan tab Panah — tombol panel
  // "Tandai Langkah" menulis showArrows, bukan state sesi yang terpisah.
  const panahBerantai = config?.panahBerantai?.[0] ?? false;
  const tujuanBidak = config?.tujuanBidak?.[0] ?? true;
  const panahBalasanAktif = config?.panahBalasan?.[0] ?? true;
  const tampilPanah = config?.showArrows?.[0] ?? true;
  const tampilLencana = config?.showMoveBadge?.[0] ?? true;
  const tampilBilahEvaluasi = config?.showEvaluationBar?.[0] ?? true;
  const setTampilPanah = useCallback((baru) => {
    const nilai = typeof baru === "boolean" ? baru : !tampilPanah;
    tulis("showArrows", String(Number(nilai)));
    config?.showArrows?.[1]?.(nilai);
  }, [config, tampilPanah]);
  const [tampilkanBidak, setTampilkanBidak] = useState(true);
  const refPapan = useRef(null);
  const ukuran = useUkuranPapan(refPapan, aktif, 0);
  const posisi = riwayat[indeks];
  const peraturan = useMemo(() => statusPeraturan(riwayat, indeks), [riwayat, indeks]);
  const akhirDibunyikan = useRef(new Set());
  useEffect(() => { akhirDibunyikan.current.clear(); }, [kunciGame]);
  useEffect(() => {
    if (!aktif || editor || !hasilPermainan(peraturan)) return;
    const kunci = `${kunciGame}:${indeks}:${posisi.fen}`;
    if (akhirDibunyikan.current.has(kunci)) return;
    // Batas defensif: pengguna dapat berulang kali mengganti kelanjutan/
    // mengimpor game panjang dalam satu sesi.
    if (akhirDibunyikan.current.size >= 64) {
      akhirDibunyikan.current.delete(akhirDibunyikan.current.values().next().value);
    }
    akhirDibunyikan.current.add(kunci);
    if (!(config?.boardSounds?.[0] ?? true)) return;
    mainkanSuara(SUARA.selesai);
  }, [aktif, editor, peraturan, kunciGame, indeks, posisi.fen, config]);
  const giliran = posisi.fen.split(" ")[1] === "b" ? "b" : "w";
  const label = (key) => t(`analisa.papanAnalisis.${key}`);
  // Analisa live dimiliki papan: bilah evaluasi dan panah memakai hasil yang
  // sama dengan baris MultiPV di panel. Tanpa provider mesin hook ini inert.
  const laporan = useLaporanPapan({ riwayat, mesin, aktif: aktif && !editor, kedalaman, kunciPengaturan });
  // Komentar/NAG tidak mengubah posisi dan tidak boleh mengulang pencarian.
  const kunciJalurPenilaian = JSON.stringify(riwayat.map(({ fen, from, to, promotion, klaimDraw }) => ({ fen, from, to, promotion, klaimDraw })));
  const konteksPenilaian = useMemo(() => ({ riwayat: JSON.parse(kunciJalurPenilaian), indeks }), [kunciJalurPenilaian, indeks]);
  const analisa = useAnalisaPapan({ fen: posisi.fen, aktif: aktif && engineSiap && !editor, multiPv, kedalaman, kunciPengaturan, konteksPenilaian: tampilLencana ? konteksPenilaian : undefined });
  // Penilaian SEMUA langkah legal (PeshkaChess evalNext): worker Stockfish
  // kedua, menilai setiap posisi anak satu per satu. Dasar chip angka eval di
  // petak tujuan (saat bidak dipilih), tooltip SAN+eval+titik mutu, panah
  // balasan untuk semua langkah, dan tabel semua langkah di panel.
  const penilaian = usePenilaianAnak({ fen: posisi.fen, aktif: aktif && engineSiap && !editor && tujuanBidak, kedalaman, idEngine: mesin?.idEngine });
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
  const ratingLencana = ratingLaporanCocok(riwayat, indeks, laporan.keadaan.data, kunciPengaturan) ?? analisa.ratingLangkah ?? null;
  const akurasiLive = useMemo(() => engineSiap ? ringkasAkurasiPapan(riwayat, evaluasiAkurasi) : null, [engineSiap, riwayat, evaluasiAkurasi]);
  const riwayatTampil = useMemo(() => {
    const reportCocok = laporanJalurCocok(riwayat, laporan.keadaan.data, kunciPengaturan);
    return riwayat.map((entri, i) => ({
      ...entri,
      penilaianReport: reportCocok ? laporan.keadaan.data?.penilaian?.[i - 1] ?? null : null,
      nag: pilihanNag[`${i}|${entri.fen}`] ?? (entri.nag || (reportCocok ? laporan.keadaan.data?.langkah?.[i - 1]?.nag : "") || ""),
    }));
  }, [riwayat, laporan.keadaan.data, pilihanNag, kunciPengaturan]);
  const chipsPeta = useMemo(() => petaChip(penilaian.baris), [penilaian.baris]);
  const barisSemua = useMemo(() => barisUntukPanel(penilaian.baris, giliran), [penilaian.baris, giliran]);
  // Panel analisa menampilkan SEMUA langkah legal (tabel semua langkah ala
  // PeshkaChess), terurut terbaik dulu. Objek `analisa` yang dikirim ke panel
  // mempertahankan statistik/menghitung/galat/kedalaman dari hook MultiPV.
  const analisaTampil = useMemo(() => (tujuanBidak ? { ...analisa, baris: barisSemua } : analisa), [tujuanBidak, analisa, barisSemua]);
  // Panah jalur terbaik: utamakan baris semua-langkah (PV relatif akar) bila
  // sudah dinilai; selagi menunggu, jatuh balik ke baris MultiPV.
  const terbaikLegacy = analisa.baris[0];
  const terbaikMapped = analisaTampil.baris[0];
  const terbaik = terbaikMapped?.pv?.length ? terbaikMapped : terbaikLegacy;
  // Bilah tetap terpasang saat posisi berganti. Hanya skor sah dari posisi
  // aktif yang boleh menggantikan skor terakhir; baris anak yang belum
  // dinilai atau hasil worker lama tidak boleh menyamar sebagai 0.
  const evaluasiAnak = tujuanBidak && penilaian.fenAkar === posisi.fen
    ? analisaTampil.baris.find((baris) => baris.selesai && baris.evaluasi)?.evaluasi : null;
  const evaluasiBilah = evaluasiAnak ?? analisa.evaluasi?.advantage ?? terbaikLegacy?.evaluasi ?? null;
  const panah = useMemo(
    () => (terbaik && tampilPanah ? panahPv(terbaik.pv, panahBerantai) : []),
    [terbaik, panahBerantai, tampilPanah],
  );
  // Panah balasan lawan (gaya PeshkaChess answerpv): muncul saat hover petak
  // sasaran langkah sah di papan atau baris tabel engine. Hanya dari hasil
  // pencarian posisi yang sedang tampil, bukan baris kedaluwarsa.
  const [balasanHover, setBalasanHover] = useState(null);
  const handleHoverSasaran = useCallback((info) => {
    if (!panahBalasanAktif || !info || analisa.fenStatistik !== posisi.fen) { setBalasanHover(null); return; }
    // Mode PeshkaChess: semua langkah legal (bukan hanya MultiPV) — balasan
    // dari PV posisi anak, gaya answerpv PeshkaChess. Promosi non-ratu → ratu.
    if (tujuanBidak && penilaian.fenAkar === posisi.fen) {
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
  }, [analisa.baris, analisa.fenStatistik, penilaian.baris, penilaian.fenAkar, posisi.fen, tujuanBidak, panahBalasanAktif]);
  const handleHoverBaris = useCallback((baris) => {
    if (!panahBalasanAktif || (baris && analisa.fenStatistik !== posisi.fen)) { setBalasanHover(null); return; }
    setBalasanHover(baris ? panahBalasan(baris) : null);
  }, [analisa.fenStatistik, posisi.fen, panahBalasanAktif]);
  useEffect(() => { setBalasanHover(null); }, [posisi.fen, panahBalasanAktif]);
  const panahBalasanArr = useMemo(() => (panahBalasanAktif && balasanHover ? [balasanHover] : []), [panahBalasanAktif, balasanHover]);

  // PeshkaChess sebagai satu paket untuk klik DAN seret: chip eval + titik
  // sasaran (chips/sasaran di papan) aktif saat bidak dipilih maupun diseret,
  // dan hover petak tujuan (dilaporkan juga selama seret) menggambar panah
  // balasan lawan — tidak ada paket bantuan terpisah.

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
      perbaruiFen(fen);
      return;
    }
    setEditor(null);
  }
  // Mulai: pakai posisi yang sedang disusun lalu tutup editor agar analisis berjalan di posisi itu
  function mulaiDariEditor() {
    if (!editor || !fenValid(editor.teks)) { setEditor((e) => e && ({ ...e, galat: true })); return; }
    const fen = editor.teks.trim().replace(/\s+/g, " ");
    perbaruiFen(fen);
    setEditor(null);
  }
  function jalan(langkah) {
    const hasil = tambahLangkah(riwayat, indeks, langkah);
    if (!hasil) return;
    setRiwayat(hasil.riwayat);
    setIndeks(hasil.riwayat.length - 1);
    setHeaders((sebelum) => ({ ...sebelum, Result: "*" }));
    // A move from the middle replaces every later position. Discard explicit
    // NAG overrides for that removed continuation so an unrelated transposed
    // position cannot inherit them through the FEN+ply lookup key.
    setPilihanNag((sebelum) => Object.fromEntries(
      Object.entries(sebelum).filter(([kunci]) => Number(kunci.split("|", 1)[0]) <= indeks),
    ));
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
  {peringatanImpor && <p role="status" className="p-2 text-sm text-foreground">{label(peringatanImpor)}</p>}
  {galatImpor && <p role="alert" className="p-2 text-sm text-foreground">{label(galatImpor)}</p>}
  <div className="flex min-h-0 w-full flex-1 flex-col gap-3 overflow-y-auto lg:flex-row lg:overflow-hidden" data-uji="papan-analisis">
    <section aria-label={label("papan")} className="flex min-w-0 flex-col items-center justify-center gap-3 lg:min-h-0 lg:flex-1">
      <div
        data-panel-sejajar="true"
        className="group/papan flex aspect-square w-full items-stretch justify-center gap-2 lg:aspect-auto lg:h-full lg:max-h-[640px]"
      >
        <div className="w-9 shrink-0" aria-hidden="true" />
        <div ref={refPapan} className="flex min-w-0 flex-1 items-center justify-center">
          <div className="relative shrink-0" style={{ width: ukuran }}>
            {!editor && engineSiap && tampilBilahEvaluasi && (
              <div className="absolute right-full top-0 mr-2">
                <Evaluation
                  size={ukuran}
                  white={orientasiVisual === "w"}
                  advantage={evaluasiBilah}
                  whiteMoving={giliran === "w"}
                />
              </div>
            )}
            <PapanTekaTeki fen={editor ? fenDraft(editor.draft) : posisi.fen} pihak={orientasi} ukuran={ukuran} onLangkah={jalan} langkahAkhir={!editor && indeks ? posisi : null} langkahLuncur={!editor && indeks ? posisi : null} terkunci={!aktif} panahAnalisis={editor ? [] : panah} panahBalasan={editor ? [] : panahBalasanArr} onHoverSasaran={handleHoverSasaran} chips={editor || !tujuanBidak ? null : chipsPeta} tampilkanBidak={editor ? true : tampilkanBidak}
              editor={editor ? { bidak: editor.bidak, onLetak: (sq, bidak) => aturDraft(ubahPetak(editor.draft, null, sq, bidak)), onPindah: (from, to) => aturDraft(ubahPetak(editor.draft, from, to)) } : null} />
            {!editor && tampilkanBidak && aktif && tampilLencana && <LencanaLangkah petak={posisi.to} rating={ratingLencana} orientasi={orientasiVisual} ukuran={ukuran} label={ratingLencana ? t(`analisa.penilaian.${ratingLencana}`) : ""} />}
          </div>
        </div>
      </div>
    </section>
    <PanelAnalisis
      aktif={aktif}
      headers={headers}
      onHeaders={setHeaders}
      onPerbaruiPgn={perbaruiPgn}
      onPerbaruiFen={perbaruiFen}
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
      onMulaiDariEditor={mulaiDariEditor}
      onJatuhBidakEditor={(bidak, x, y) => {
        const petak = document.elementFromPoint(x, y)?.closest?.("[data-petak]");
        if (petak && refPapan.current?.contains(petak)) aturDraft(ubahPetak(editor.draft, null, petak.dataset.petak, bidak));
      }}
      peraturan={peraturan}
      riwayat={riwayatTampil}
      grafikLive={grafikLive}
      akurasiLive={akurasiLive}
      indeks={indeks}
      navigasi={navigasi}
      onResetPapan={() => perbaruiPgn("*")}
      balik={() => setOrientasi((v) => (v === "w" ? "b" : "w"))}
      onKelolaEngine={onKelolaEngine}
      engineDiizinkan={engineDiizinkan}
      onIzinEngine={setEngineDiizinkan}
      analisa={analisaTampil}
      laporan={laporan}
      kunciPengaturan={kunciPengaturan}
      onUbahLangkah={ubahAnotasi}
      multiPv={multiPv}
      orientasi={orientasiVisual}
      panah={panah}
      panahBalasanArr={panahBalasanArr}
      tampilPanah={tampilPanah}
      onTampilPanah={setTampilPanah}
      tampilkanBidak={tampilkanBidak}
      onTampilkanBidak={setTampilkanBidak}
      onNarrationVideo={onNarrationVideo}
      onMusicVideo={onMusicVideo}
    />
  </div>
  </PanelLayar>;
}
