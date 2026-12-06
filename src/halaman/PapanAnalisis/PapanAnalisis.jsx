"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { useI18n } from "../../lib/i18n.jsx";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { KonteksMesin } from "../../modul/sesi/mesin.js";
import { useBoard } from "../../modul/sesi/papan.js";
import { mainkanSuaraLangkah } from "../../lib/suara.js";
import { PanelLayar } from "../../components/ui/index.js";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";
import { posisiAwal, tambahLangkah, ubahLangkah } from "./posisi.js";
import { panahPv, useAnalisaPapan } from "./logika/analisaPapan.js";
import { gabungEvaluasi, ringkasAkurasiPapan, susunGrafik, useLaporanPapan } from "./logika/laporan.js";
// Bilah evaluasi yang sama dengan Report Analisa — dipakai ulang, bukan ditulis
// ulang, supaya tampilan dan arti angkanya identik di kedua layar.
import Evaluation from "../Analisa/komponen/game/evaluation.jsx";
import PanelAnalisis from "./PanelAnalisis.jsx";

export default function PapanAnalisis({ aktif = true, onKelolaEngine }) {
  const { t } = useI18n();
  const config = useContext(ConfigContext);
  const mesin = useContext(KonteksMesin);
  const statusEngine = mesin?.status ?? "mati";
  const engineSiap = statusEngine === "siap";
  const [riwayat, setRiwayat] = useState(posisiAwal);
  const [indeks, setIndeks] = useState(0);
  const [orientasi, setOrientasi] = useState("w");
  const [kedalaman] = useBoard().depth;
  const multiPv = mesin?.opsi?.multiPv ?? 3;
  const opsi = mesin?.opsi;
  const kunciPengaturan = JSON.stringify([mesin?.idEngine, kedalaman, opsi?.mode, opsi?.movetime, opsi?.nodes, opsi?.hash, opsi?.threads, opsi?.skill, opsi?.limitStrength, opsi?.elo, multiPv]);
  const [panahBerantai, setPanahBerantai] = useState(false);
  const [tampilPanah, setTampilPanah] = useState(true);
  const [tampilkanBidak, setTampilkanBidak] = useState(true);
  const refPapan = useRef(null);
  const ukuran = useUkuranPapan(refPapan, aktif, 0);
  const posisi = riwayat[indeks];
  const giliran = posisi.fen.split(" ")[1] === "b" ? "b" : "w";
  const label = (key) => t(`analisa.papanAnalisis.${key}`);
  // Analisa live dimiliki papan: bilah evaluasi dan panah memakai hasil yang
  // sama dengan baris MultiPV di panel. Tanpa provider mesin hook ini inert.
  const laporan = useLaporanPapan({ riwayat, mesin, aktif, kedalaman, kunciPengaturan });
  const analisa = useAnalisaPapan({ fen: posisi.fen, aktif: aktif && engineSiap, multiPv, kedalaman, kunciPengaturan });
  const [evaluasiLive, setEvaluasiLive] = useState({});
  const [pilihanNag, setPilihanNag] = useState({});
  useEffect(() => { setEvaluasiLive({}); }, [kunciPengaturan]);
  useEffect(() => {
    if (!engineSiap || !analisa.statistik || analisa.fenStatistik !== posisi.fen || analisa.kunciPengaturan !== kunciPengaturan) return;
    setEvaluasiLive((sebelum) => ({ ...sebelum, [posisi.fen]: analisa.statistik }));
  }, [engineSiap, analisa.statistik, analisa.fenStatistik, analisa.kunciPengaturan, kunciPengaturan, posisi.fen]);
  useEffect(() => {
    if (!engineSiap || !aktif) return;
    const game = new Chess(posisi.fen);
    const terminal = game.isCheckmate() ? { mate: 0, wdl: [0, 0, 1000] }
      : game.isDraw() ? { cp: 0, wdl: [0, 1000, 0] } : null;
    if (terminal) setEvaluasiLive((sebelum) => ({ ...sebelum, [posisi.fen]: terminal }));
  }, [aktif, engineSiap, posisi.fen, kunciPengaturan]);
  const grafikLive = useMemo(() => susunGrafik(riwayat, riwayat.map((entri) => evaluasiLive[entri.fen])), [riwayat, evaluasiLive]);
  const evaluasiAkurasi = useMemo(() => gabungEvaluasi(riwayat, evaluasiLive, laporan.keadaan.data?.evaluasi), [riwayat, evaluasiLive, laporan.keadaan.data]);
  const akurasiLive = useMemo(() => engineSiap ? ringkasAkurasiPapan(riwayat, evaluasiAkurasi) : null, [engineSiap, riwayat, evaluasiAkurasi]);
  const riwayatTampil = useMemo(() => riwayat.map((entri, i) => ({
    ...entri, nag: pilihanNag[`${i}|${entri.fen}`] ?? (entri.nag || laporan.keadaan.data?.langkah?.[i - 1]?.nag || ""),
  })), [riwayat, laporan.keadaan.data, pilihanNag]);
  const terbaik = analisa.baris[0];
  const panah = useMemo(
    () => (terbaik && tampilPanah ? panahPv(terbaik.pv, panahBerantai) : []),
    [terbaik, panahBerantai, tampilPanah],
  );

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
  function navigasi(ke) { setIndeks(Math.max(0, Math.min(riwayat.length - 1, ke))); }
  useEffect(() => {
    if (!aktif) return undefined;
    function tekan(e) {
      if (e.defaultPrevented || e.target?.closest?.("input, textarea, select, [contenteditable=true], [role=dialog], [data-petak], [role=tablist]")) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); setIndeks((i) => Math.max(0, i - 1)); }
      else if (e.key === "ArrowRight") { e.preventDefault(); setIndeks((i) => Math.min(riwayat.length - 1, i + 1)); }
    }
    document.addEventListener("keydown", tekan);
    return () => document.removeEventListener("keydown", tekan);
  }, [aktif, riwayat.length]);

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
            {engineSiap && terbaik && (
              <div className="absolute right-full top-0 mr-2">
                <Evaluation
                  size={ukuran}
                  white={orientasi === "w"}
                  advantage={terbaik.evaluasi}
                  whiteMoving={giliran === "w"}
                />
              </div>
            )}
            <PapanTekaTeki fen={posisi.fen} pihak={orientasi} ukuran={ukuran} onLangkah={jalan} langkahAkhir={indeks ? posisi : null} langkahLuncur={indeks ? posisi : null} terkunci={false} panahAnalisis={panah} tampilkanBidak={tampilkanBidak} />
          </div>
        </div>
      </div>
    </section>
    <PanelAnalisis
      label={label}
      riwayat={riwayatTampil}
      grafikLive={grafikLive}
      akurasiLive={akurasiLive}
      indeks={indeks}
      navigasi={navigasi}
      balik={() => setOrientasi((v) => (v === "w" ? "b" : "w"))}
      onKelolaEngine={onKelolaEngine}
      analisa={analisa}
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
    />
  </div>
  </PanelLayar>;
}
