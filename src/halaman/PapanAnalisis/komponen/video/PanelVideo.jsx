import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Square, Video } from "lucide-react";
import SakelarPengaturan from "../../../Pengaturan/komponen/sakelarPengaturan.jsx";
import PilihRingkas from "../../../../components/ui/pilihRingkas.jsx";
import { DAFTAR_SET_BIDAK } from "../../../../components/chess/setBidak.js";
import { useKartuPemain } from "../../../../modul/profil/index.js";
import {
  DURASI_LANGKAH_VIDEO,
  FPS_VIDEO,
  KECEPATAN_VIDEO,
  RESOLUSI_VIDEO,
  buatLinimasaVideo,
  buatSnapshotVideo,
  normalisasiOpsiVideo,
  normalisasiRentangVideo,
  parseResolusiVideo,
} from "../../logika/videoData.js";
import { gambarVideoFrame } from "../../logika/videoRenderer.js";
import { buatKanalAudioVideo } from "../../logika/videoAudio.js";
import { ekstensiVideo, pilihMimeVideo, rekamVideo, unduhVideo } from "../../logika/videoEncoder.js";
import VideoSorotanBanner from "./VideoSorotanBanner.jsx";

function Kelompok({ judul, children, kartu }) {
  return <section className={`${kartu} flex shrink-0 flex-col gap-2 p-3`}>
    <h3 className="border-b border-border pb-2 text-[11px] font-semibold uppercase tracking-wide text-foregroundGrey">{judul}</h3>
    {children}
  </section>;
}

function BarisToggle({ label, checked, onChange, labelSwitch }) {
  return <div className="flex min-w-0 items-center justify-between gap-3 py-1">
    <span className="min-w-0 text-[12px] font-medium text-foreground">{label}</span>
    <SakelarPengaturan checked={checked} onCheckedChange={onChange} aria-label={labelSwitch || label} />
  </div>;
}

function Field({ label, children, sebagai: Tag = "label", className = "" }) {
  return <Tag className={`flex min-w-0 flex-col gap-1 text-[11px] font-medium text-foregroundGrey ${className}`}>
    <span>{label}</span>{children}
  </Tag>;
}

function PilihField({ label, nilai, pilihan, onChange }) {
  return <Field label={label} sebagai="div">
    <PilihRingkas
      ariaLabel={label}
      lebar="w-full"
      nilai={String(nilai)}
      pilihan={pilihan.map((opsi) => ({ ...opsi, id: String(opsi.id) }))}
      onChange={onChange}
    />
  </Field>;
}

function ChevronAngka({ arah }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-3 [@media(pointer:coarse)]:size-4" aria-hidden="true">
    {arah === "atas" ? <path d="m18 15-6-6-6 6" /> : <path d="m6 9 6 6 6-6" />}
  </svg>;
}

function InputAngkaVideo({ nilai, min = 0, max, onChange, ariaLabel }) {
  const kelasChevron = "flex w-6 [@media(pointer:coarse)]:w-9 flex-1 items-center justify-center text-foregroundGrey transition-colors hover:bg-backgroundBoxBox hover:text-foreground focus-visible:bg-backgroundBoxBox focus-visible:text-foreground focus-visible:outline-none";
  const angka = Number(nilai);
  const dasar = Number.isFinite(angka) ? angka : min;
  const ubah = (baru) => onChange({ target: { value: String(baru) } });
  return <div className="flex h-8 w-full [@media(pointer:coarse)]:h-14 items-stretch overflow-hidden rounded-borderRoundness border border-border bg-backgroundDropdown transition-colors hover:border-foregroundGrey focus-within:border-backgroundBoxBoxHighlightedHover">
    <input
      type="number"
      min={min}
      max={max}
      step={1}
      value={nilai}
      aria-label={ariaLabel}
      inputMode="numeric"
      onChange={onChange}
      className="angka-input min-w-0 flex-1 bg-transparent px-2.5 text-[13px] font-medium [@media(pointer:coarse)]:text-[15px] tabular-nums text-foreground outline-none"
    />
    <div className="m-px flex shrink-0 flex-col overflow-hidden rounded-[3px] border border-border bg-backgroundBoxBox">
      <button type="button" data-stepper="true" aria-label={`${ariaLabel} +`} onClick={() => ubah(Math.min(max, dasar + 1))} className={`${kelasChevron} border-b border-border`}>
        <ChevronAngka arah="atas" />
      </button>
      <button type="button" data-stepper="true" aria-label={`${ariaLabel} −`} onClick={() => ubah(Math.max(min, dasar - 1))} className={kelasChevron}>
        <ChevronAngka arah="bawah" />
      </button>
    </div>
  </div>;
}

function labelResolusi(nilai) {
  const { lebar, tinggi } = parseResolusiVideo(nilai);
  const rasio = lebar === tinggi ? "1:1" : lebar < tinggi ? "9:16" : "16:9";
  return `${rasio} · ${lebar} × ${tinggi}`;
}

function profilDariKartu(kartu, headers, sisi) {
  if (!kartu) return null;
  const meta = headers && typeof headers === "object" ? headers : {};
  const atas = sisi === "putih" ? "White" : "Black";
  return {
    nama: kartu.name ?? meta[atas] ?? null,
    gelar: kartu.title ?? meta[`${atas}Title`] ?? null,
    avatar: kartu.avatar ?? null,
    bendera: kartu.bendera ?? kartu.flag ?? meta[`${atas}Country`] ?? null,
  };
}

function lepaskanUrlVideo(unduhan) {
  const url = unduhan?.url;
  if (!url || typeof globalThis.URL?.revokeObjectURL !== "function") return;
  try { globalThis.URL.revokeObjectURL(url); } catch { /* URL sudah dilepas browser */ }
}

/**
 * Controlled data owner tetap di PapanAnalisis. Semua opsi di sini adalah state
 * ekspor lokal dan tidak ditulis kembali ke ConfigContext papan.
 */
export default function PanelVideo({
  aktif = true,
  riwayat = [], headers = {}, indeks = 0, analisa = null, laporan = null, kunciPengaturan,
  grafikLive = [], panah = [], panahBalasan = [], peraturan = null, hasil = "*",
  orientasi = "w", temaPapan = 0, setBidak = "cburnett", tema = "dark", daftarTemaPapan = [],
  preferensiVideo = {}, label = (kunci) => kunci, labelPenilaian = (kunci) => kunci,
  gaya = {}, onNarration, onMusic,
}) {
  const { kartu = "overflow-hidden rounded border border-border bg-backgroundBox", tombol = "flex h-9 items-center justify-center rounded border border-border bg-backgroundBoxBox px-3 text-xs text-foreground" } = gaya;
  const jumlahLangkah = Math.max(0, (Array.isArray(riwayat) ? riwayat.length : 0) - 1);
  const preferensiAwal = preferensiVideo && typeof preferensiVideo === "object" ? preferensiVideo : {};
  const [opsi, setOpsi] = useState(() => normalisasiOpsiVideo({
    ...preferensiAwal,
    setBidak, temaPapan, tema,
    hitamDiBawah: preferensiAwal.hitamDiBawah ?? orientasi === "b",
  }));
  const [rentang, setRentang] = useState(() => normalisasiRentangVideo(1, jumlahLangkah, jumlahLangkah));
  const [proses, setProses] = useState(false);
  const [progres, setProgres] = useState({ fase: "siap", persen: 0 });
  const [galat, setGalat] = useState("");
  const [unduhan, setUnduhan] = useState(null);
  const [bannerMasuk, setBannerMasuk] = useState(false);
  const unduhanRef = useRef(null);
  const [catatanAudio, setCatatanAudio] = useState([]);
  const [formatBrowser, setFormatBrowser] = useState(null);
  const canvasRef = useRef(null);
  const controllerRef = useRef(null);
  const kanalRef = useRef(null);
  const mountedRef = useRef(true);
  const labelPenilaianRef = useRef(labelPenilaian);
  labelPenilaianRef.current = labelPenilaian;

  function aturUnduhan(nilai) {
    unduhanRef.current = nilai;
    setUnduhan(nilai);
  }

  function lepaskanUnduhan() {
    lepaskanUrlVideo(unduhanRef.current);
    unduhanRef.current = null;
    setUnduhan(null);
  }

  const namaPutih = headers?.White ?? "";
  const namaHitam = headers?.Black ?? "";
  const aktifProfil = aktif && !proses && (opsi.avatar || opsi.gelar || opsi.bendera);
  const kartuPutih = useKartuPemain(namaPutih, aktifProfil);
  const kartuHitam = useKartuPemain(namaHitam, aktifProfil);
  const profil = useMemo(() => ({
    putih: profilDariKartu(kartuPutih, headers, "putih"),
    hitam: profilDariKartu(kartuHitam, headers, "hitam"),
  }), [kartuPutih, kartuHitam, headers]);

  const snapshot = useMemo(() => buatSnapshotVideo({
    riwayat, headers, indeks, analisa, laporan, kunciPengaturan, grafikLive, panah, panahBalasan,
    peraturan, profil, hasil,
  }), [riwayat, headers, indeks, analisa, laporan, kunciPengaturan, grafikLive, panah, panahBalasan, peraturan, profil, hasil]);
  const framePratinjau = snapshot.langkah.find((entri) => entri.indeks === indeks) ?? snapshot.langkah.at(-1) ?? null;
  const resolusi = parseResolusiVideo(opsi.resolusi);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      kanalRef.current?.hentikan();
      lepaskanUrlVideo(unduhanRef.current);
      unduhanRef.current = null;
    };
  }, []);
  useEffect(() => {
    if (!unduhan) {
      setBannerMasuk(false);
      return undefined;
    }
    let hidup = true;
    let frame = null;
    const buka = () => { if (hidup) setBannerMasuk(true); };
    if (typeof globalThis.requestAnimationFrame === "function") {
      frame = globalThis.requestAnimationFrame(buka);
    } else {
      buka();
    }
    return () => {
      hidup = false;
      if (frame !== null && typeof globalThis.cancelAnimationFrame === "function") {
        globalThis.cancelAnimationFrame(frame);
      }
    };
  }, [unduhan]);
  useEffect(() => {
    if (!aktif && proses) controllerRef.current?.abort();
  }, [aktif, proses]);
  useEffect(() => {
    setFormatBrowser(typeof MediaRecorder === "undefined" ? "tidak-tersedia" : pilihMimeVideo());
  }, []);
  useEffect(() => {
    if (!aktif || proses) return;
    setRentang((sebelum) => normalisasiRentangVideo(sebelum.mulai, sebelum.akhir, jumlahLangkah));
  }, [jumlahLangkah, aktif, proses]);
  useEffect(() => {
    let hidup = true;
    if (!aktif || !canvasRef.current || !framePratinjau) return undefined;
    gambarVideoFrame({
      kanvas: canvasRef.current, snapshot, opsi, frame: framePratinjau, daftarTemaPapan,
      labelPenilaian: (kunci) => labelPenilaianRef.current?.(kunci),
    }).catch((error) => {
      console.error("Pratinjau video gagal", error);
      if (hidup) setGalat(error?.message ?? String(error));
    });
    return () => { hidup = false; };
  }, [aktif, snapshot, opsi, framePratinjau, proses, daftarTemaPapan]);

  function ubah(kunci, nilai) {
    setOpsi((sebelum) => normalisasiOpsiVideo({ ...sebelum, [kunci]: nilai }));
    setGalat("");
    lepaskanUnduhan();
  }
  function ubahRentang(kunci, nilai) {
    setRentang((sebelum) => {
      const angka = Math.trunc(Number(nilai));
      const aman = Number.isFinite(angka) ? Math.max(0, Math.min(jumlahLangkah, angka)) : sebelum[kunci];
      if (kunci === "mulai") return { ...sebelum, mulai: Math.min(aman, sebelum.akhir) };
      return { ...sebelum, akhir: Math.max(aman, sebelum.mulai) };
    });
    lepaskanUnduhan();
  }

  async function mulaiEkspor() {
    if (proses) return;
    setGalat("");
    lepaskanUnduhan();
    const snapshotEkspor = buatSnapshotVideo({
      riwayat, headers, indeks, analisa, laporan, kunciPengaturan, grafikLive, panah, panahBalasan,
      peraturan, profil, hasil,
    });
    const opsiEkspor = { ...normalisasiOpsiVideo(opsi), mulai: rentang.mulai, akhir: rentang.akhir };
    if (!buatLinimasaVideo(snapshotEkspor, opsiEkspor).frames.length) {
      setGalat(label("videoTanpaLangkah"));
      return;
    }
    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      setGalat(label("videoGalat"));
      return;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    setProses(true);
    setProgres({ fase: "menyiapkan", persen: 0 });
    setCatatanAudio([]);
    let kanal;
    let kanvasEkspor = null;
    try {
      kanal = buatKanalAudioVideo({
        audioLangkah: opsiEkspor.audioLangkah,
        narration: opsiEkspor.narration,
        musik: opsiEkspor.musik,
        onNarration, onMusic,
        onStatus: ({ catatan }) => { if (mountedRef.current) setCatatanAudio(catatan); },
      });
      kanalRef.current = kanal;
      const audio = kanal.mulai();
      if (audio.catatan.length && mountedRef.current) setCatatanAudio(audio.catatan);
      kanvasEkspor = document.createElement("canvas");
      const { lebar, tinggi } = parseResolusiVideo(opsiEkspor.resolusi);
      // Chromium hanya merekam kanvas detached dengan andal bila kanvas juga
      // ikut compositor. Simpan offscreen agar tidak terlihat oleh pengguna.
      if (kanvasEkspor.style?.setProperty) {
        const gayaKanvas = {
          position: "fixed", left: "-10000px", top: "0",
          width: `${lebar}px`, height: `${tinggi}px`,
          "pointer-events": "none", "z-index": "-1",
        };
        for (const [properti, nilai] of Object.entries(gayaKanvas)) {
          kanvasEkspor.style.setProperty(properti, nilai);
        }
      }
      kanvasEkspor.setAttribute?.("aria-hidden", "true");
      document.body?.appendChild?.(kanvasEkspor);
      const kanvas = kanvasEkspor;
      const kanvasRender = document.createElement("canvas");
      const konteksKanvas = typeof kanvas.getContext === "function" ? kanvas.getContext("2d") : null;
      const hasilRekam = await rekamVideo({
        kanvas, snapshot: snapshotEkspor, opsi: opsiEkspor, daftarTemaPapan,
        audioStream: audio.stream, audioStreams: Object.values(audio.streams ?? {}), signal: controller.signal,
        onProgres: (nilai) => {
          if (!mountedRef.current) return;
          // Jangan memaksa layout React pada setiap frame canvas; recorder
          // tetap menerima seluruh frame meski progres UI di-throttle.
          if (nilai.fase !== "merekam" || nilai.frame === nilai.total || nilai.frame % 10 === 0) {
            setProgres(nilai);
          }
        },
        onFrameRekam: (frame) => {
          if (frame.indeks > 0 && frame.frameDalamLangkah === 0) {
            Promise.resolve(kanal.putarLangkah(frame)).catch((error) => console.error("Efek audio video gagal", error));
          }
        },
        onAudioWarning: (error) => {
          console.error("Kanal audio video gagal", error);
          if (mountedRef.current) setCatatanAudio((sebelum) => [
            ...(Array.isArray(sebelum) ? sebelum : []),
            `Audio: ${error?.message ?? String(error)}`,
          ]);
        },
        renderFrame: async (frame, palet) => {
          const hasil = await gambarVideoFrame({
            kanvas: kanvasRender, snapshot: snapshotEkspor, opsi: opsiEkspor, frame, daftarTemaPapan, palet,
            labelPenilaian: (kunci) => labelPenilaianRef.current?.(kunci),
          });
          if (konteksKanvas && typeof kanvasRender.getContext === "function") {
            konteksKanvas.clearRect(0, 0, kanvas.width, kanvas.height);
            konteksKanvas.drawImage(kanvasRender, 0, 0, kanvas.width, kanvas.height);
          }
          return hasil;
        },
      });
      if (hasilRekam.cancelled) {
        if (mountedRef.current) setProgres({ fase: "dibatalkan", persen: 0 });
        return;
      }
      if (!hasilRekam.blob) throw new Error(label("unduhanGagal"));
      if (mountedRef.current) {
        let url = null;
        try {
          if (typeof globalThis.URL?.createObjectURL === "function") {
            url = globalThis.URL.createObjectURL(hasilRekam.blob);
          }
        } catch {
          // unduhVideo dapat memakai fallback ketika object URL tidak tersedia.
        }
        const namaBerkas = hasilRekam.namaBerkas
          ?? `maestro-chess.${ekstensiVideo(hasilRekam.mimeType)}`;
        aturUnduhan({ ...hasilRekam, namaBerkas, url });
        setProgres({ fase: "selesai", persen: 100, mimeType: hasilRekam.mimeType });
      }
    } catch (error) {
      console.error("Ekspor video gagal", error);
      if (mountedRef.current && error?.name !== "AbortError") {
        setGalat(error?.message ?? String(error));
        setProgres({ fase: "gagal", persen: 0 });
      }
    } finally {
      kanvasEkspor?.remove?.();
      kanal?.hentikan();
      kanalRef.current = null;
      controllerRef.current = null;
      if (mountedRef.current) setProses(false);
    }
  }

  function unduhBannerVideo() {
    const nilai = unduhanRef.current;
    if (!nilai) return;
    if (!unduhVideo(nilai.blob, nilai.namaBerkas, nilai.url)) {
      setGalat(label("unduhanGagal"));
    }
  }

  function tutupBannerVideo() {
    lepaskanUnduhan();
    setProgres({ fase: "siap", persen: 0 });
  }

  function batalEkspor() {
    controllerRef.current?.abort();
  }

  const status = proses
    ? `${label("statusMerekam")} ${progres.mimeType ? `${ekstensiVideo(progres.mimeType).toUpperCase()} · ` : ""}${progres.persen ?? 0}%`
      : galat || (unduhan
      ? `${label("statusSelesai")} ${unduhan.namaBerkas}${unduhan.extension === "webm" ? ` · ${label("videoWebm")}` : ""}`
      : progres.fase === "dibatalkan" ? label("statusDibatalkan") : label("videoSiap"));

  return <div className="flex min-h-0 flex-1 flex-col gap-3" data-uji="panel-video">
    {unduhan && <div
      className="toast-clip fixed right-4 top-4 z-[60] pointer-events-none"
      style={{
        position: "fixed", top: "16px", right: "16px", zIndex: 60, pointerEvents: "none",
        width: "calc(100% - 32px)", maxWidth: 620, padding: 8, overflow: "hidden",
      }}
      data-uji="toast-clip-video"
      aria-live="polite"
    >
      <div
        className={`banner-wrapper pointer-events-auto relative w-full transition-all duration-300 ease-out motion-reduce:transition-none ${bannerMasuk ? "translate-x-0 opacity-100 visible" : "translate-x-full opacity-0 invisible"}`}
        style={{ pointerEvents: "auto" }}
        data-uji="banner-video-sorotan"
        role="region"
        aria-label={label("videoSorotan")}
      >
        <VideoSorotanBanner
          onUnduh={unduhBannerVideo}
          onTutup={tutupBannerVideo}
          namaBerkas={unduhan.namaBerkas}
          format={unduhan.extension ?? ekstensiVideo(unduhan.mimeType)}
          label={label}
        />
      </div>
    </div>}
    <div className="flex shrink-0 items-center justify-between gap-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-foregroundGrey">{label("videoPratinjau")}</h3>
      <span className="font-mono text-[10px] text-foregroundGrey">{resolusi.lebar} × {resolusi.tinggi} · {opsi.fps} FPS</span>
    </div>
    <div className="flex shrink-0 justify-center rounded border border-border bg-backgroundBoxDarker p-2">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label("videoPratinjau")}
        className="block h-auto max-h-[35vh] w-full object-contain"
        style={{ aspectRatio: `${resolusi.lebar} / ${resolusi.tinggi}` }}
      />
    </div>

    {/* Pada panel pendek, tinggi minimum mencegah opsi collapse; kontainer luar menggulir overflow. */}
    <fieldset disabled={proses} className="flex min-h-[120px] min-w-0 flex-1 flex-col gap-3 overflow-y-auto border-0 p-0">
      <Kelompok judul={label("visualPapan")} kartu={kartu}>
        <div className="grid grid-cols-2 gap-2">
          <PilihField
            label={label("setBidak")}
            nilai={opsi.setBidak}
            pilihan={DAFTAR_SET_BIDAK.map((item) => ({ id: item.id, label: item.nama }))}
            onChange={(nilai) => ubah("setBidak", nilai)}
          />
          <PilihField
            label={label("temaPapan")}
            nilai={opsi.temaPapan}
            pilihan={(Array.isArray(daftarTemaPapan) ? daftarTemaPapan : []).map((item, index) => ({ id: index, label: item.label }))}
            onChange={(nilai) => ubah("temaPapan", Number(nilai))}
          />
        </div>
        <PilihField
          label={label("temaAntarmuka")}
          nilai={opsi.tema}
          pilihan={[
            { id: "dark", label: label("gelap") },
            { id: "light", label: label("terang") },
            { id: "auto", label: label("otomatis") },
          ]}
          onChange={(nilai) => ubah("tema", nilai)}
        />
        <BarisToggle label={label("hitamDiBawah")} checked={opsi.hitamDiBawah} onChange={(nilai) => ubah("hitamDiBawah", nilai)} />
        <BarisToggle label={label("highlightLangkah")} checked={opsi.highlightLangkah} onChange={(nilai) => ubah("highlightLangkah", nilai)} />
        <BarisToggle label={label("animasiBidak")} checked={opsi.animasiBidak} onChange={(nilai) => ubah("animasiBidak", nilai)} />
      </Kelompok>

      <Kelompok judul={label("visualAnalisis")} kartu={kartu}>
        <BarisToggle label={label("evaluationBar")} checked={opsi.evaluationBar} onChange={(nilai) => ubah("evaluationBar", nilai)} />
        <BarisToggle label={label("lencanaLangkah")} checked={opsi.lencanaLangkah} onChange={(nilai) => ubah("lencanaLangkah", nilai)} />
        <BarisToggle label={label("saranPanah")} checked={opsi.saranPanah} onChange={(nilai) => ubah("saranPanah", nilai)} />
        <BarisToggle label={label("panahBalasan")} checked={opsi.panahBalasan} onChange={(nilai) => ubah("panahBalasan", nilai)} />
      </Kelompok>

      <Kelompok judul={label("informasiPemain")} kartu={kartu}>
        <BarisToggle label={label("namaPemain")} checked={opsi.nama} onChange={(nilai) => ubah("nama", nilai)} />
        <BarisToggle label={label("avatarProfil")} checked={opsi.avatar} onChange={(nilai) => ubah("avatar", nilai)} />
        <BarisToggle label={label("gelar")} checked={opsi.gelar} onChange={(nilai) => ubah("gelar", nilai)} />
        <BarisToggle label={label("benderaNegara")} checked={opsi.bendera} onChange={(nilai) => ubah("bendera", nilai)} />
        <BarisToggle label={label("bidakDimakan")} checked={opsi.bidakDimakan} onChange={(nilai) => ubah("bidakDimakan", nilai)} />
      </Kelompok>

      <Kelompok judul={label("audio")} kartu={kartu}>
        <BarisToggle label={label("suaraLangkah")} checked={opsi.audioLangkah} onChange={(nilai) => ubah("audioLangkah", nilai)} />
        <BarisToggle label={label("narration")} checked={opsi.narration} onChange={(nilai) => ubah("narration", nilai)} />
        <BarisToggle label={label("musikLatar")} checked={opsi.musik} onChange={(nilai) => ubah("musik", nilai)} />
        <p className="text-[11px] leading-relaxed text-foregroundGrey">{label("audioCatatan")}</p>
        {((opsi.narration && typeof onNarration !== "function") || (opsi.musik && typeof onMusic !== "function")) && (
          <p className="text-[11px] leading-relaxed text-foregroundGrey">{label("audioHookBelumAktif")}</p>
        )}
        {catatanAudio.length > 0 && <ul className="flex flex-col gap-1 text-[11px] text-foregroundGrey">{catatanAudio.map((catatan, index) => <li key={`${index}-${catatan}`}>{catatan}</li>)}</ul>}
      </Kelompok>

      <Kelompok judul={label("output")} kartu={kartu}>
        <div className="grid grid-cols-2 gap-2">
          <PilihField
            label={label("resolusi")}
            nilai={opsi.resolusi}
            pilihan={RESOLUSI_VIDEO.map((nilai) => ({ id: nilai, label: labelResolusi(nilai) }))}
            onChange={(nilai) => ubah("resolusi", nilai)}
          />
          <PilihField
            label={label("fps")}
            nilai={opsi.fps}
            pilihan={FPS_VIDEO.map((nilai) => ({ id: nilai, label: `${nilai} FPS` }))}
            onChange={(nilai) => ubah("fps", Number(nilai))}
          />
          <PilihField
            label={label("kecepatanPermainan")}
            nilai={opsi.kecepatan}
            pilihan={KECEPATAN_VIDEO.map((nilai) => ({ id: nilai, label: `${nilai}×` }))}
            onChange={(nilai) => ubah("kecepatan", Number(nilai))}
          />
          <PilihField
            label={label("durasiLangkah")}
            nilai={opsi.durasiLangkah}
            pilihan={DURASI_LANGKAH_VIDEO.map((nilai) => ({ id: nilai, label: `${nilai.toFixed(1)} ${label("detik")}` }))}
            onChange={(nilai) => ubah("durasiLangkah", Number(nilai))}
          />
        </div>
        <div className="flex items-end gap-2">
          <Field label={label("langkahMulai")} sebagai="div" className="flex-1">
            <InputAngkaVideo
              ariaLabel={label("langkahMulai")}
              min={0}
              max={jumlahLangkah}
              nilai={rentang.mulai}
              onChange={(e) => ubahRentang("mulai", e.target.value)}
            />
          </Field>
          <span className="pb-2 text-foregroundGrey">–</span>
          <Field label={label("langkahAkhir")} sebagai="div" className="flex-1">
            <InputAngkaVideo
              ariaLabel={label("langkahAkhir")}
              min={0}
              max={jumlahLangkah}
              nilai={rentang.akhir}
              onChange={(e) => ubahRentang("akhir", e.target.value)}
            />
          </Field>
        </div>
        <p className="text-[11px] text-foregroundGrey">{label("rentangPetunjuk")}</p>
      </Kelompok>
    </fieldset>

    <div className="flex shrink-0 flex-col gap-2">
      {proses ? <button type="button" className={`${tombol} h-[34px] w-full gap-2`} onClick={batalEkspor} data-uji="batal-video">
        <Square size={14} />{label("batalEkspor")}
      </button> : <button type="button" className={`${tombol} h-[34px] w-full gap-2 bg-backgroundBoxBoxHighlighted text-backgroundBoxDarker hover:bg-backgroundBoxBoxHighlightedHover`} onClick={mulaiEkspor} data-uji="ekspor-video">
        {formatBrowser === "tidak-tersedia" ? <Video size={15} /> : <Download size={15} />}{label("eksporVideo")}
      </button>}
      <div role="status" aria-live="polite" className="text-[11px] leading-relaxed text-foregroundGrey" data-uji="status-video">{status}</div>
      {galat && <p role="alert" className="text-[11px] leading-relaxed text-foregroundDestructive">{galat}</p>}
      {formatBrowser && formatBrowser !== "tidak-tersedia" && <p className="text-[10px] text-foregroundGrey">{label("formatBrowser")}: {ekstensiVideo(formatBrowser).toUpperCase()}</p>}
    </div>
  </div>;
}
