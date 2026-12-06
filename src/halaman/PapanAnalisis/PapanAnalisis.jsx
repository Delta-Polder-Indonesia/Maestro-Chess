"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import { KonteksMesin } from "../../modul/sesi/mesin.js";
import { mainkanSuaraLangkah } from "../../lib/suara.js";
import { PanelLayar } from "../../components/ui/index.js";
import useUkuranPapan from "../../components/chess/useUkuranPapan.js";
import PapanTekaTeki from "../TekaTeki/papan/papanTekaTeki.jsx";
import { posisiAwal, tambahLangkah, ubahLangkah } from "./posisi.js";
import { panahPv, useAnalisaPapan } from "./logika/analisaPapan.js";
import { useLaporanPapan } from "./logika/laporan.js";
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
  const [multiPv, setMultiPv] = useState(3);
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
  const laporan = useLaporanPapan({ riwayat, mesin, aktif });
  // Laporan memakai worker yang sama dengan analisa live, jadi analisa live
  // dijeda selama laporan berjalan (sama seperti Report En Croissant).
  const analisa = useAnalisaPapan({ fen: posisi.fen, aktif: aktif && engineSiap && laporan.keadaan.status !== "jalan", multiPv });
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
      riwayat={riwayat}
      indeks={indeks}
      navigasi={navigasi}
      balik={() => setOrientasi((v) => (v === "w" ? "b" : "w"))}
      onKelolaEngine={onKelolaEngine}
      analisa={analisa}
      laporan={laporan}
      onUbahLangkah={ubahAnotasi}
      multiPv={multiPv}
      onMultiPv={setMultiPv}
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
