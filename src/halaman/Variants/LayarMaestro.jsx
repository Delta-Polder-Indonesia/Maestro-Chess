/**
 * Shell integrasi layar Variants — port 1:1 fitur Variants dari open-chess
 * (GPL-3.0-or-later; lihat kartu ATTRIBUTIONS). Rak ini hanya berisi produk
 * Variants; komponen, domain umum, terjemahan dan aset memakai area bersama.
 * Berkas ini menghubungkan rute hash per tab, init i18n,
 * atribut pada pembungkus, dan Toaster.
 *
 * PENYATUAN PENGATURAN: pembungkus ini tidak lagi membawa pengaturan sendiri
 * (halaman /settings sudah dibuang). Bahasa, tema, warna papan, set bidak,
 * perilaku, dan suara semuanya datang dari pengaturan terpusat Maestro
 * (ConfigContext + I18nProvider) lewat jembatan sesi, dan atribut
 * data-* di div ini dibentuk LANGSUNG dari nilai terpusat — tanpa flash,
 * tanpa menunggu render pertama.
 */
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { i18nReady, applyLanguage } from "../../lib/terjemahan/i18nPermainan";
import { warnaPapan } from "../../modul/sesi/permainan";
import { ConfigContext, boardThemes } from "../../modul/sesi/preferensi.js";
import { idSetBidak } from "../../components/chess/setBidak.js";
import { GameSoundProvider, sinkronSuara } from "../../lib/suaraPermainan";
import { useI18n } from "../../lib/i18n.jsx";
import { NotFound, Toaster } from "../../components/ui/permainan.js";
import VariantsHub from "./VariantsHub";
import VariantSetup from "./VariantSetup";
import VariantPlay from "./VariantPlay";
import VariantReview from "./VariantReview";
import { hashRoute, isVariantRoute, normalisasiRuteVarian, parseVariantRoute, variantHref, writeVariantHash } from "./links";
import "../../styles/permainan.generated.css";
import "../../styles/bidak.generated.css";

function mediaTema() {
  const kueri = "(prefers-color-scheme: light)";
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") return window.matchMedia(kueri);
  return typeof globalThis.matchMedia === "function" ? globalThis.matchMedia(kueri) : null;
}
const temaTerang = () => Boolean(mediaTema()?.matches);
const temaServer = () => false;
function langganTema(ubah) {
  const media = mediaTema();
  if (media?.addEventListener) {
    media.addEventListener("change", ubah);
    return () => media.removeEventListener?.("change", ubah);
  }
  if (media?.addListener) {
    media.addListener(ubah);
    return () => media.removeListener?.(ubah);
  }
  return () => {};
}

export default function LayarMaestro({ aktif = true, tabId, lokasi, onNavigasi, onPengaturan } = {}) {
  const [siap, setSiap] = useState(false);
  const siapRef = useRef(false);
  const config = useContext(ConfigContext);
  const { bahasa } = useI18n();
  const [themePusat] = config.theme;
  const [boardTheme] = config.boardTheme;
  const [pieceSet] = config.pieceSet;
  const sound = config.boardSounds?.[0] ?? true;
  const volume = config.volume?.[0] ?? 100;
  const collection = config.soundCollection?.[0] ?? "standard";
  const haptics = config.haptics?.[0] ?? true;
  const [lokasiMandiri, setLokasiMandiri] = useState(() => {
    if (!tabId && typeof window !== "undefined") return hashRoute(window.location?.hash ?? "") ?? "/variants";
    return "/variants";
  });
  const path = lokasi ?? lokasiMandiri;
  const rute = useMemo(() => parseVariantRoute(path), [path]);
  const navigasi = useCallback((tujuan, opsi) => {
    const berikut = normalisasiRuteVarian(tujuan);
    if (!berikut) return;
    if (onNavigasi) { onNavigasi(tabId, berikut, opsi); return; }
    setLokasiMandiri(berikut);
    if (!tabId) writeVariantHash(berikut, opsi?.replace ?? false);
  }, [onNavigasi, tabId]);

  // Hanya pemakaian mandiri yang mendengar browser; workspace memiliki satu
  // pemilik listener di AreaKerja. State tab tetap menjadi sumber kebenaran.
  useEffect(() => {
    if (tabId || onNavigasi || !aktif || typeof window === "undefined") return undefined;
    const baca = () => {
      const berikut = hashRoute(window.location?.hash ?? "");
      if (berikut && (isVariantRoute(berikut) || berikut === "/")) setLokasiMandiri(normalisasiRuteVarian(berikut) ?? berikut);
    };
    window.addEventListener?.("hashchange", baca);
    window.addEventListener?.("popstate", baca);
    return () => {
      window.removeEventListener?.("hashchange", baca);
      window.removeEventListener?.("popstate", baca);
    };
  }, [aktif, onNavigasi, tabId]);
  useLayoutEffect(() => {
    if (tabId || onNavigasi || !aktif || typeof window === "undefined") return;
    const berikut = hashRoute(window.location?.hash ?? "");
    if (!berikut || berikut === "/") writeVariantHash(path, true);
  }, [aktif, onNavigasi, path, tabId]);

  // Maestro memakai auto, runtime memakai system; keduanya mengikuti OS secara
  // langsung. Tema hanya menempel pada pembungkus, bukan <html> Maestro.
  const terangSistem = useSyncExternalStore(langganTema, temaTerang, temaServer);
  const tema = themePusat === "auto" || themePusat === "system"
    ? (terangSistem ? "light" : "dark")
    : themePusat;

  // Mesin suara Maestro juga dipakai papan native; sinkronisasi ini idempoten.
  useLayoutEffect(() => { sinkronSuara({ sound, volume, collection }); }, [sound, volume, collection]);

  // Tunggu bahasa provider sebelum render pertama; perubahan ID/EN berikutnya
  // diterapkan sebelum paint tanpa melepas layar atau partai yang sedang berjalan.
  useLayoutEffect(() => {
    if (siapRef.current) {
      void applyLanguage(bahasa);
      return undefined;
    }
    let hidup = true;
    i18nReady
      .then(() => { if (hidup) return applyLanguage(bahasa); })
      .then(() => {
        if (hidup) { siapRef.current = true; setSiap(true); }
      });
    return () => { hidup = false; };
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
      data-pieces={idSetBidak(pieceSet)}
      style={warnaPapan(boardTheme)}
    >
      <GameSoundProvider aktif={aktif} haptics={haptics}>
        {rute.kind === "hub" ? <VariantsHub scope={tabId} onNavigasi={navigasi} /> : null}
        {rute.kind === "setup" ? <VariantSetup scope={tabId} id={rute.id} params={rute.params} aktif={aktif} onNavigasi={navigasi} /> : null}
        {rute.kind === "play" ? <VariantPlay scope={tabId} id={rute.id} params={rute.params} aktif={aktif} onNavigasi={navigasi} onPengaturan={onPengaturan} /> : null}
        {rute.kind === "review" ? <VariantReview id={rute.id} aktif={aktif} onNavigasi={navigasi} /> : null}
        {rute.kind === "notfound" ? <NotFound aktif={aktif} pathname={path} href={variantHref("/")} onHome={() => navigasi("/")} /> : null}
        <Toaster />
      </GameSoundProvider>
    </div>
  );
}
