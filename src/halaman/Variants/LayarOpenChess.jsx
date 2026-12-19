/**
 * Shell integrasi layar Variants — port 1:1 fitur Variants dari open-chess
 * (GPL-3.0-or-later; lihat kartu ATTRIBUTIONS). Seluruh isi layar berada di
 * `src/openchess/` sebagai salinan hampir verbatim dari repositori sumber;
 * berkas ini hanya menambatkannya ke Maestro: rute HashRouter (sesuai aslinya),
 * init i18n, atribut pada pembungkus, dan Toaster.
 *
 * PENYATUAN PENGATURAN: pembungkus ini tidak lagi membawa pengaturan sendiri
 * (halaman /settings sudah dibuang). Bahasa, tema, warna papan, set bidak,
 * perilaku, dan suara semuanya datang dari pengaturan terpusat Maestro
 * (ConfigContext + I18nProvider) lewat ./jembatanPengaturan, dan atribut
 * data-* di div ini dibentuk LANGSUNG dari nilai terpusat — tanpa flash,
 * tanpa menunggu render pertama.
 */
import { useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { i18nReady, applyLanguage } from "../../openchess/i18n";
import { useSettings } from "../../openchess/settings";
import { ConfigContext, boardThemes } from "../../modul/sesi/preferensi.js";
import { useI18n } from "../../lib/i18n.jsx";
import { Toaster } from "../../openchess/ui/kit";
import { NotFound } from "../../openchess/ui/NotFound";
import VariantsHub from "../../openchess/features/variants/VariantsHub";
import VariantSetup from "../../openchess/features/variants/VariantSetup";
import VariantPlay from "../../openchess/features/variants/VariantPlay";
import { patchVariants, setBidakVarian, warnaPapan } from "./jembatanPengaturan";
import "../../openchess/styles.generated.css";
import "../../openchess/pieces.generated.css";

export default function LayarOpenChess() {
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
      className="openchess-app"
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
