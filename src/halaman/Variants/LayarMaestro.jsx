/**
 * Shell integrasi layar Variants — port 1:1 fitur Variants dari open-chess
 * (GPL-3.0-or-later; lihat kartu ATTRIBUTIONS). Rak ini hanya berisi produk
 * Variants; komponen, domain umum, terjemahan dan aset memakai area bersama.
 * Berkas ini menghubungkan rute HashRouter (sesuai aslinya), init i18n,
 * atribut pada pembungkus, dan Toaster.
 *
 * PENYATUAN PENGATURAN: pembungkus ini tidak lagi membawa pengaturan sendiri
 * (halaman /settings sudah dibuang). Bahasa, tema, warna papan, set bidak,
 * perilaku, dan suara semuanya datang dari pengaturan terpusat Maestro
 * (ConfigContext + I18nProvider) lewat jembatan sesi, dan atribut
 * data-* di div ini dibentuk LANGSUNG dari nilai terpusat — tanpa flash,
 * tanpa menunggu render pertama.
 */
import { useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { i18nReady, applyLanguage } from "../../lib/terjemahan/i18nPermainan";
import { patchVariants, setBidakVarian, useSettings, warnaPapan } from "../../modul/sesi/permainan";
import { ConfigContext, boardThemes } from "../../modul/sesi/preferensi.js";
import { useI18n } from "../../lib/i18n.jsx";
import { NotFound, Toaster } from "../../components/ui/permainan.js";
import VariantsHub from "./VariantsHub";
import VariantSetup from "./VariantSetup";
import VariantPlay from "./VariantPlay";
import "../../styles/permainan.generated.css";
import "../../styles/bidak.generated.css";

export default function LayarMaestro() {
  const [siap, setSiap] = useState(false);
  const config = useContext(ConfigContext);
  const { bahasa } = useI18n();
  const [themePusat] = config.theme;
  const [boardTheme] = config.boardTheme;
  const [pieceSet] = config.pieceSet;

  // Tema mengikuti pilihan terpusat (auto = preferensi sistem) — sama seperti
  // applyDocumentSettings asli, tapi menempel pada pembungkus ini (bukan <html>)
  // agar tema gelap/terang mereka tidak mengubah Maestro.
  const tema = useMemo(() => {
    if (themePusat !== "system") return themePusat;
    return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }, [themePusat]);

  // Satu-satunya penulis oc-settings: proyeksi pengaturan terpusat ke runtime
  // (useLayoutEffect — sebelum paint, jadi konsumen tidak pernah melihat nilai
  // lama). Guard equality supaya render ulang yang tak terkait tak menulis.
  useLayoutEffect(() => {
    const patch = patchVariants(config, bahasa);
    const kini = useSettings.getState();
    if (Object.entries(patch).some(([k, v]) => kini[k] !== v)) useSettings.setState(patch);
  }, [config, bahasa]);

  // Render setelah i18n siap DAN bahasa terpusat sudah diterapkan — tanpa
  // kilasan bahasa salah (i18n awal mengikuti deteksi, bisa berbeda dari
  // pilihan terpusat).
  useEffect(() => {
    let hidup = true;
    i18nReady
      .then(() => applyLanguage(bahasa))
      .then(() => {
        if (hidup) setSiap(true);
      });
    return () => {
      hidup = false;
    };
  }, [bahasa]);

  // Render setelah i18n siap agar tidak ada kilasan bahasa salah.
  if (!siap) return null;

  return (
    <div
      className="maestro-app h-full min-h-0"
      lang={bahasa}
      data-theme={tema}
      data-contrast="normal"
      data-board={boardThemes[boardTheme]?.kunci}
      data-pieces={setBidakVarian(pieceSet)}
      style={warnaPapan(boardTheme)}
    >
      <HashRouter>
        <Routes>
          <Route path="/" element={<VariantsHub />} />
          <Route path="/variants" element={<VariantsHub />} />
          <Route path="/variants/:id" element={<VariantSetup />} />
          <Route path="/variants/:id/play" element={<VariantPlay />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </HashRouter>
    </div>
  );
}
