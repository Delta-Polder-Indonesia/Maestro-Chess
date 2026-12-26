/**
 * Kanal audio ekspor video yang independen dari suara papan interaktif.
 *
 * Efek langkah/capture, narration, dan musik memakai destination Web Audio
 * yang berbeda. Hook opsional tidak di-await oleh perekaman. Browser dapat
 * hanya merekam satu track audio; kanal lain tetap terpisah dan tidak dicampur
 * secara otomatis oleh aplikasi.
 */
import { SUARA, alamatSuara } from "../../../lib/suara.js";

function pesanGalat(error) {
  return String(error?.message ?? error ?? "Audio tidak tersedia");
}

export function buatKanalAudioVideo({
  audioLangkah = true,
  narration = false,
  musik = false,
  onNarration,
  onMusic,
  AudioContextClass,
  fetchImpl,
  onStatus,
} = {}) {
  let context = null;
  const destinations = {};
  let stopped = false;
  let status = "nonaktif";
  const catatan = [];
  const sumber = new Set();
  const nodeSumber = new Set();
  const buffer = new Map();
  const fetchAudio = fetchImpl ?? globalThis.fetch;

  const ubahStatus = (nilai, catatanTambahan = "") => {
    status = nilai;
    if (catatanTambahan) catatan.push(catatanTambahan);
    onStatus?.({ status, catatan: [...catatan] });
  };
  const laporkan = (kanal, error) => {
    status = "audio-gagal";
    catatan.push(`${kanal}: ${pesanGalat(error)}`);
    console.error(`${kanal} video gagal`, error);
    onStatus?.({ status, catatan: [...catatan] });
  };

  function destinationUntuk(kunci) {
    if (!context) return null;
    if (!destinations[kunci]) destinations[kunci] = context.createMediaStreamDestination();
    return destinations[kunci];
  }

  function mulai() {
    if (stopped) return { stream: null, streams: {}, status: "dihentikan", catatan: [...catatan] };
    if (!audioLangkah && !narration && !musik) {
      ubahStatus("nonaktif");
      return { stream: null, streams: {}, status, catatan: [...catatan] };
    }
    const Ctx = AudioContextClass ?? globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Ctx) {
      ubahStatus("tidak-tersedia", "Web Audio tidak tersedia; video tetap diekspor tanpa audio.");
      return { stream: null, streams: {}, status, catatan: [...catatan] };
    }
    try {
      context = new Ctx();
      if (audioLangkah) destinationUntuk("efek");
      if (narration) destinationUntuk("narration");
      if (musik) destinationUntuk("musik");
      if (context.state === "suspended") {
        Promise.resolve(context.resume?.()).catch(() => {});
      }
      ubahStatus("siap");
    } catch (error) {
      context = null;
      for (const kunci of Object.keys(destinations)) delete destinations[kunci];
      ubahStatus("tidak-tersedia", pesanGalat(error));
      return { stream: null, streams: {}, status, catatan: [...catatan] };
    }

    const kanalAktif = [audioLangkah && "efek", narration && "narration", musik && "musik"].filter(Boolean);
    if (kanalAktif.length > 1) {
      catatan.push("Browser dapat hanya merekam satu track audio; kanal lain tetap terpisah dan tidak dicampur otomatis oleh aplikasi.");
    }

    // Hook dijadwalkan, bukan di-await. Kegagalan/hook lambat tidak menahan
    // MediaRecorder ataupun frame canvas berikutnya.
    if (narration) {
      ubahStatus("narration-menunggu");
      const target = destinationUntuk("narration");
      if (typeof onNarration !== "function") {
        catatan.push("Narration: hook belum dipasang; kanal dilewati.");
      } else {
        Promise.resolve().then(() => onNarration({ context, destination: target, kanal: "narration" })).then((hasil) => {
          if (stopped) return;
          hubungkanHasil(hasil, target, "Narration");
          ubahStatus("narration-siap");
        }).catch((error) => laporkan("Narration", error));
      }
    }
    if (musik) {
      ubahStatus("musik-menunggu");
      const target = destinationUntuk("musik");
      if (typeof onMusic !== "function") {
        catatan.push("Musik latar: hook belum dipasang; kanal dilewati.");
      } else {
        Promise.resolve().then(() => onMusic({ context, destination: target, kanal: "musik" })).then((hasil) => {
          if (stopped) return;
          hubungkanHasil(hasil, target, "Musik latar");
          ubahStatus("musik-siap");
        }).catch((error) => laporkan("Musik latar", error));
      }
    }
    const streams = Object.fromEntries(Object.entries(destinations).map(([kunci, destination]) => [kunci, destination.stream]));
    // Track utama tetap tersedia untuk pemanggil lama; streams berisi semua
    // kanal terpisah. Tidak ada mixing tersembunyi di graph Web Audio.
    const stream = destinations.efek?.stream ?? destinations.narration?.stream ?? destinations.musik?.stream ?? null;
    return { stream, streams, status, catatan: [...catatan] };
  }

  function hubungkanHasil(hasil, target, kanal) {
    if (!hasil || !context || !target || stopped) return;
    try {
      const node = hasil.node ?? hasil.audioNode ?? (typeof hasil.connect === "function" ? hasil : null);
      if (node) {
        node.connect(target);
        nodeSumber.add(node);
        return;
      }
      const stream = hasil.stream ?? (typeof hasil.getAudioTracks === "function" ? hasil : null);
      if (stream) {
        const source = context.createMediaStreamSource(stream);
        source.connect(target);
        nodeSumber.add(source);
      }
    } catch (error) {
      laporkan(kanal, error);
    }
  }

  async function muatBuffer(nama) {
    if (buffer.has(nama)) return buffer.get(nama);
    const janji = (async () => {
      if (typeof fetchAudio !== "function" || !context) return null;
      const response = await fetchAudio(alamatSuara(nama));
      if (!response?.ok) throw new Error(`Berkas suara ${nama} tidak dapat dimuat.`);
      const data = await response.arrayBuffer();
      return context.decodeAudioData(data);
    })().catch((error) => {
      laporkan(`Efek suara ${nama}`, error);
      return null;
    });
    buffer.set(nama, janji);
    return janji;
  }

  /** Putar hanya ke destination efek recording, bukan ke speaker papan aktif. */
  async function putarLangkah(langkah = {}) {
    const target = destinations.efek;
    if (!audioLangkah || !target || stopped || !context) return false;
    const capture = Boolean(langkah.capture);
    const nama = capture ? SUARA.makan : String(langkah.sebelumnya ?? "").split(" ")[1] === "w" ? SUARA.langkahSendiri : SUARA.langkahLawan;
    const bufferAudio = await muatBuffer(nama);
    if (!bufferAudio || stopped || !context || !target) return false;
    try {
      const source = context.createBufferSource();
      source.buffer = bufferAudio;
      source.connect(target);
      sumber.add(source);
      source.onended = () => sumber.delete(source);
      source.start(0);
      return true;
    } catch (error) {
      laporkan("Efek suara", error);
      return false;
    }
  }

  function hentikan() {
    stopped = true;
    status = "dihentikan";
    for (const source of sumber) {
      try { source.stop(); } catch { /* source sudah selesai */ }
    }
    sumber.clear();
    for (const node of nodeSumber) {
      try { node.disconnect(); } catch { /* node sudah terputus */ }
    }
    nodeSumber.clear();
    if (context && context.state !== "closed") {
      try {
        const penutupan = context.close?.();
        Promise.resolve(penutupan).catch(() => {});
      } catch { /* konteks sudah ditutup */ }
    }
    context = null;
    for (const kunci of Object.keys(destinations)) delete destinations[kunci];
  }

  return {
    mulai,
    putarLangkah,
    hentikan,
    get status() { return status; },
    get catatan() { return [...catatan]; },
  };
}
