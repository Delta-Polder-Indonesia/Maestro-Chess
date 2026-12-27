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

function nodeHasil(hasil) {
  return hasil?.node ?? hasil?.audioNode ?? (typeof hasil?.connect === "function" ? hasil : null);
}

function streamHasil(hasil) {
  return hasil?.stream ?? (typeof hasil?.getAudioTracks === "function" ? hasil : null);
}

function hentikanStream(stream) {
  for (const track of stream?.getTracks?.() ?? []) {
    try { track.stop?.(); } catch { /* track sudah berhenti */ }
  }
}

function bersihkanHasil(hasil) {
  const node = nodeHasil(hasil);
  if (node?.disconnect) {
    try { node.disconnect(); } catch { /* node sudah terputus */ }
  }
  hentikanStream(streamHasil(hasil));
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
  const streamSumber = new Set();
  const buffer = new Map();
  const fetchAudio = fetchImpl ?? globalThis.fetch;

  const ubahStatus = (nilai, catatanTambahan = "") => {
    if (stopped && nilai !== "dihentikan") return;
    status = nilai;
    if (catatanTambahan) catatan.push(catatanTambahan);
    onStatus?.({ status, catatan: [...catatan] });
  };
  const laporkan = (kanal, error) => {
    if (stopped) return;
    status = "audio-gagal";
    catatan.push(`${kanal}: ${pesanGalat(error)}`);
    console.error(`${kanal} video gagal`, error);
    onStatus?.({ status, catatan: [...catatan] });
  };

  function jagaGraphAudio(destination) {
    // MediaRecorder pada beberapa browser tidak menulis track video yang valid
    // bila destination audio ada tetapi graph-nya masih benar-benar diam.
    // ConstantSource dengan offset 0 menjaga graph tetap aktif tanpa suara.
    if (typeof context?.createConstantSource !== "function") return;
    let source = null;
    try {
      source = context.createConstantSource();
      if (source.offset) source.offset.value = 0;
      source.connect(destination);
      source.start(0);
      sumber.add(source);
    } catch {
      try { source?.stop(); } catch { /* source belum mulai */ }
      try { source?.disconnect(); } catch { /* graph sudah dilepas */ }
    }
  }

  function destinationUntuk(kunci) {
    if (!context) return null;
    if (!destinations[kunci]) {
      const destination = context.createMediaStreamDestination();
      destinations[kunci] = destination;
      jagaGraphAudio(destination);
    }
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
    const jalankanHook = (kanal, hook, target, label) => {
      if (typeof hook !== "function") {
        catatan.push(`${label}: hook belum dipasang; kanal dilewati.`);
        return;
      }
      Promise.resolve().then(() => {
        if (stopped) return null;
        return hook({ context, destination: target, kanal });
      }).then((hasil) => {
        if (stopped) {
          bersihkanHasil(hasil);
          return;
        }
        const berhasil = hubungkanHasil(hasil, target, label);
        if (berhasil) ubahStatus(`${kanal}-siap`);
      }).catch((error) => {
        if (!stopped) laporkan(label, error);
      });
    };
    if (narration) {
      ubahStatus("narration-menunggu");
      jalankanHook("narration", onNarration, destinationUntuk("narration"), "Narration");
    }
    if (musik) {
      ubahStatus("musik-menunggu");
      jalankanHook("musik", onMusic, destinationUntuk("musik"), "Musik latar");
    }
    const streams = Object.fromEntries(Object.entries(destinations).map(([kunci, destination]) => [kunci, destination.stream]));
    // Track utama tetap tersedia untuk pemanggil lama; streams berisi semua
    // kanal terpisah. Tidak ada mixing tersembunyi di graph Web Audio.
    const stream = destinations.efek?.stream ?? destinations.narration?.stream ?? destinations.musik?.stream ?? null;
    return { stream, streams, status, catatan: [...catatan] };
  }

  function hubungkanHasil(hasil, target, kanal) {
    if (stopped) {
      bersihkanHasil(hasil);
      return false;
    }
    if (!hasil || !context || !target) return true;
    try {
      const node = nodeHasil(hasil);
      if (node) {
        node.connect(target);
        nodeSumber.add(node);
        return true;
      }
      const stream = streamHasil(hasil);
      if (stream) {
        const source = context.createMediaStreamSource(stream);
        source.connect(target);
        nodeSumber.add(source);
        streamSumber.add(stream);
      }
      return true;
    } catch (error) {
      bersihkanHasil(hasil);
      laporkan(kanal, error);
      return false;
    }
  }

  async function muatBuffer(nama) {
    if (buffer.has(nama)) return buffer.get(nama);
    const janji = (async () => {
      const ctx = context;
      if (stopped || typeof fetchAudio !== "function" || !ctx) return null;
      const response = await fetchAudio(alamatSuara(nama));
      if (stopped || context !== ctx) return null;
      if (!response?.ok) throw new Error(`Berkas suara ${nama} tidak dapat dimuat.`);
      const data = await response.arrayBuffer();
      if (stopped || context !== ctx) return null;
      return ctx.decodeAudioData(data);
    })().catch((error) => {
      if (stopped) return null;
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
    for (const stream of streamSumber) hentikanStream(stream);
    streamSumber.clear();
    for (const destination of Object.values(destinations)) hentikanStream(destination.stream);
    buffer.clear();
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
