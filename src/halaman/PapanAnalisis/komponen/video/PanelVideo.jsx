import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Square, Video } from "lucide-react";
import SakelarPengaturan from "../../../Pengaturan/komponen/sakelarPengaturan.jsx";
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

const selectGaya = "min-w-0 w-full rounded border border-border bg-backgroundBoxBox px-2 py-1.5 text-xs text-foreground focus-visible:outline focus-visible:outline-1 focus-visible:outline-backgroundBoxBoxHighlighted disabled:cursor-not-allowed disabled:opacity-50";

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

function Field({ label, children }) {
  return <label className="flex min-w-0 flex-col gap-1 text-[11px] font-medium text-foregroundGrey">
    <span>{label}</span>{children}
  </label>;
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

/**
 * Controlled data owner tetap di PapanAnalisis. Semua opsi di sini adalah state
 * ekspor lokal dan tidak ditulis kembali ke ConfigContext papan.
 */
export default function PanelVideo({
  aktif = true,
  riwayat = [], headers = {}, indeks = 0, analisa = null, laporan = null,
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
  const [catatanAudio, setCatatanAudio] = useState([]);
  const [formatBrowser, setFormatBrowser] = useState(null);
  const canvasRef = useRef(null);
  const controllerRef = useRef(null);
  const kanalRef = useRef(null);
  const mountedRef = useRef(true);
  const labelPenilaianRef = useRef(labelPenilaian);
  labelPenilaianRef.current = labelPenilaian;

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
    riwayat, headers, indeks, analisa, laporan, grafikLive, panah, panahBalasan,
    peraturan, profil, hasil,
  }), [riwayat, headers, indeks, analisa, laporan, grafikLive, panah, panahBalasan, peraturan, profil, hasil]);
  const framePratinjau = snapshot.langkah.find((entri) => entri.indeks === indeks) ?? snapshot.langkah.at(-1) ?? null;
  const resolusi = parseResolusiVideo(opsi.resolusi);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      kanalRef.current?.hentikan();
    };
  }, []);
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
    setUnduhan(null);
  }
  function ubahRentang(kunci, nilai) {
    setRentang((sebelum) => {
      const angka = Math.trunc(Number(nilai));
      const aman = Number.isFinite(angka) ? Math.max(0, Math.min(jumlahLangkah, angka)) : sebelum[kunci];
      if (kunci === "mulai") return { ...sebelum, mulai: Math.min(aman, sebelum.akhir) };
      return { ...sebelum, akhir: Math.max(aman, sebelum.mulai) };
    });
    setUnduhan(null);
  }

  async function mulaiEkspor() {
    if (proses) return;
    setGalat("");
    setUnduhan(null);
    const snapshotEkspor = buatSnapshotVideo({
      riwayat, headers, indeks, analisa, laporan, grafikLive, panah, panahBalasan,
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
      const kanvas = document.createElement("canvas");
      const hasilRekam = await rekamVideo({
        kanvas, snapshot: snapshotEkspor, opsi: opsiEkspor, daftarTemaPapan,
        audioStream: audio.stream, audioStreams: Object.values(audio.streams ?? {}), signal: controller.signal,
        onProgres: (nilai) => { if (mountedRef.current) setProgres(nilai); },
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
        renderFrame: (frame) => {
          return gambarVideoFrame({
            kanvas, snapshot: snapshotEkspor, opsi: opsiEkspor, frame, daftarTemaPapan,
            labelPenilaian: (kunci) => labelPenilaianRef.current?.(kunci),
          });
        },
      });
      if (hasilRekam.cancelled) {
        if (mountedRef.current) setProgres({ fase: "dibatalkan", persen: 0 });
        return;
      }
      if (!unduhVideo(hasilRekam.blob, hasilRekam.namaBerkas)) throw new Error(label("unduhanGagal"));
      if (mountedRef.current) {
        setUnduhan(hasilRekam);
        setProgres({ fase: "selesai", persen: 100, mimeType: hasilRekam.mimeType });
      }
    } catch (error) {
      console.error("Ekspor video gagal", error);
      if (mountedRef.current && error?.name !== "AbortError") {
        setGalat(error?.message ?? String(error));
        setProgres({ fase: "gagal", persen: 0 });
      }
    } finally {
      kanal?.hentikan();
      kanalRef.current = null;
      controllerRef.current = null;
      if (mountedRef.current) setProses(false);
    }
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

    <fieldset disabled={proses} className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 border-0 p-0">
      <Kelompok judul={label("visualPapan")} kartu={kartu}>
        <div className="grid grid-cols-2 gap-2">
          <Field label={label("setBidak")}><select aria-label={label("setBidak")} className={selectGaya} value={opsi.setBidak} onChange={(e) => ubah("setBidak", e.target.value)}>
            {DAFTAR_SET_BIDAK.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
          </select></Field>
          <Field label={label("temaPapan")}><select aria-label={label("temaPapan")} className={selectGaya} value={opsi.temaPapan} onChange={(e) => ubah("temaPapan", Number(e.target.value))}>
            {(Array.isArray(daftarTemaPapan) ? daftarTemaPapan : []).map((item, index) => <option key={item.kunci} value={index}>{item.label}</option>)}
          </select></Field>
        </div>
        <Field label={label("temaAntarmuka")}><select aria-label={label("temaAntarmuka")} className={selectGaya} value={opsi.tema} onChange={(e) => ubah("tema", e.target.value)}>
          <option value="dark">{label("gelap")}</option><option value="light">{label("terang")}</option><option value="auto">{label("otomatis")}</option>
        </select></Field>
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
        {catatanAudio.length > 0 && <ul className="flex flex-col gap-1 text-[11px] text-foregroundGrey">{catatanAudio.map((catatan, index) => <li key={`${index}-${catatan}`}>{catatan}</li>)}</ul>}
      </Kelompok>

      <Kelompok judul={label("output")} kartu={kartu}>
        <div className="grid grid-cols-2 gap-2">
          <Field label={label("resolusi")}><select aria-label={label("resolusi")} className={selectGaya} value={opsi.resolusi} onChange={(e) => ubah("resolusi", e.target.value)}>
            {RESOLUSI_VIDEO.map((nilai) => <option key={nilai} value={nilai}>{labelResolusi(nilai)}</option>)}
          </select></Field>
          <Field label={label("fps")}><select aria-label={label("fps")} className={selectGaya} value={opsi.fps} onChange={(e) => ubah("fps", Number(e.target.value))}>
            {FPS_VIDEO.map((nilai) => <option key={nilai} value={nilai}>{nilai} FPS</option>)}
          </select></Field>
          <Field label={label("kecepatanPermainan")}><select aria-label={label("kecepatanPermainan")} className={selectGaya} value={opsi.kecepatan} onChange={(e) => ubah("kecepatan", Number(e.target.value))}>
            {KECEPATAN_VIDEO.map((nilai) => <option key={nilai} value={nilai}>{nilai}×</option>)}
          </select></Field>
          <Field label={label("durasiLangkah")}><select aria-label={label("durasiLangkah")} className={selectGaya} value={opsi.durasiLangkah} onChange={(e) => ubah("durasiLangkah", Number(e.target.value))}>
            {DURASI_LANGKAH_VIDEO.map((nilai) => <option key={nilai} value={nilai}>{nilai.toFixed(1)} {label("detik")}</option>)}
          </select></Field>
        </div>
        <div className="flex items-end gap-2">
          <Field label={label("langkahMulai")}><input aria-label={label("langkahMulai")} type="number" min="0" max={jumlahLangkah} value={rentang.mulai} onChange={(e) => ubahRentang("mulai", e.target.value)} className={selectGaya} /></Field>
          <span className="pb-2 text-foregroundGrey">–</span>
          <Field label={label("langkahAkhir")}><input aria-label={label("langkahAkhir")} type="number" min="0" max={jumlahLangkah} value={rentang.akhir} onChange={(e) => ubahRentang("akhir", e.target.value)} className={selectGaya} /></Field>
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
