/**
 * Shell integrasi layar Variants — port 1:1 fitur Variants dari open-chess
 * (GPL-3.0-or-later; lihat kartu ATTRIBUTIONS). Seluruh isi layar berada di
 * `src/openchess/` sebagai salinan hampir verbatim dari repositori sumber;
 * berkas ini hanya menambatkannya ke Maestro: rute HashRouter (sesuai aslinya),
 * init i18n, atribut tema pada pembungkus, dan Toaster.
 */
import { useEffect, useMemo, useState } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import { i18nReady } from "../../openchess/i18n";
import { useSettings } from "../../openchess/settings";
import { Toaster } from "../../openchess/ui/kit";
import { NotFound } from "../../openchess/ui/NotFound";
import VariantsHub from "../../openchess/features/variants/VariantsHub";
import VariantSetup from "../../openchess/features/variants/VariantSetup";
import VariantPlay from "../../openchess/features/variants/VariantPlay";
import SettingsPage from "../../openchess/features/profile/SettingsPage";
import "../../openchess/styles.generated.css";
import "../../openchess/pieces.generated.css";

export default function LayarOpenChess() {
  const [siap, setSiap] = useState(false);
  const s = useSettings();

  // Sama seperti applyDocumentSettings asli, tetapi menempel pada pembungkus
  // ini (bukan <html>) agar tema gelap/terang mereka tidak mengubah Maestro.
  const tema = useMemo(() => {
    if (s.theme !== "system") return s.theme;
    return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }, [s.theme]);

  useEffect(() => {
    let hidup = true;
    i18nReady.then(() => hidup && setSiap(true));
    return () => {
      hidup = false;
    };
  }, []);

  // Render setelah i18n siap agar tidak ada kilasan bahasa salah.
  if (!siap) return null;

  return (
    <div
      className="openchess-app"
      lang={s.lang}
      data-theme={tema}
      data-contrast={s.highContrast ? "high" : "normal"}
      data-board={s.board}
      data-pieces={s.pieces}
    >
      <HashRouter>
        <Routes>
          <Route path="/" element={<VariantsHub />} />
          <Route path="/variants" element={<VariantsHub />} />
          <Route path="/variants/:id" element={<VariantSetup />} />
          <Route path="/variants/:id/play" element={<VariantPlay />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </HashRouter>
    </div>
  );
}
