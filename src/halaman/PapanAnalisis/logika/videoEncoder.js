/** MediaRecorder untuk ekspor canvas video; browser/codec tetap menjadi batas. */
import { buatLinimasaVideo, normalisasiOpsiVideo, parseResolusiVideo } from "./videoData.js";
import { gambarVideoFrame, paletVideo, siapkanAsetVideo } from "./videoRenderer.js";

export const MIME_VIDEO = Object.freeze([
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm",
]);

export function pilihMimeVideo(MediaRecorderClass = globalThis.MediaRecorder) {
  if (!MediaRecorderClass) return null;
  if (typeof MediaRecorderClass.isTypeSupported !== "function") return MIME_VIDEO[0];
  return MIME_VIDEO.find((mime) => {
    try { return MediaRecorderClass.isTypeSupported(mime); } catch { return false; }
  }) ?? null;
}

export function ekstensiVideo(mime) {
  return String(mime ?? "").toLowerCase().includes("mp4") ? "mp4" : "webm";
}

export function namaBerkasVideo(mime) {
  return `maestro-chess.${ekstensiVideo(mime)}`;
}

function abortError() {
  const error = new Error("Ekspor video dibatalkan.");
  error.name = "AbortError";
  return error;
}

function waktuMonotonic() {
  return globalThis.performance?.now?.() ?? Date.now();
}

function mintaFrameCanvas(stream) {
  for (const track of stream?.getVideoTracks?.() ?? []) {
    if (typeof track.requestFrame !== "function") continue;
    try { track.requestFrame(); } catch { /* track sudah dihentikan */ }
  }
}

function tungguDefault(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(abortError()); return; }
    const timer = setTimeout(() => {
      signal?.removeEventListener?.("abort", padaAbort);
      resolve();
    }, ms);
    function padaAbort() {
      clearTimeout(timer);
      reject(abortError());
    }
    signal?.addEventListener?.("abort", padaAbort, { once: true });
  });
}

function buatRecorder(stream, MediaRecorderClass) {
  const didukung = typeof MediaRecorderClass.isTypeSupported === "function"
    ? MIME_VIDEO.filter((mime) => {
      try { return MediaRecorderClass.isTypeSupported(mime); } catch { return false; }
    })
    : [...MIME_VIDEO];
  let galatTerakhir = null;
  for (const mimeType of didukung) {
    try {
      const recorder = new MediaRecorderClass(stream, { mimeType });
      return { recorder, mimeType: recorder.mimeType || mimeType };
    } catch (error) {
      galatTerakhir = error;
    }
  }
  throw galatTerakhir ?? new Error("Browser tidak mendukung perekaman video.");
}

/**
 * Rekam linimasa secara real-time. `renderFrame`, `tunggu`, dan kelas recorder
 * dapat di-inject untuk pengujian; perilaku produksi tetap memakai canvas +
 * MediaRecorder browser.
 */
export async function rekamVideo({
  kanvas,
  snapshot,
  opsi: opsiMasukan = {},
  audioStream = null,
  audioStreams = [],
  signal,
  MediaRecorderClass = globalThis.MediaRecorder,
  renderFrame,
  onFrameRekam = null,
  daftarTemaPapan = [],
  tunggu = tungguDefault,
  now = waktuMonotonic,
  onProgres = () => {},
  onAudioWarning = () => {},
} = {}) {
  if (!kanvas || typeof kanvas.captureStream !== "function") throw new Error("Canvas tidak dapat direkam di browser ini.");
  if (!MediaRecorderClass) throw new Error("MediaRecorder tidak tersedia di browser ini.");
  const opsi = normalisasiOpsiVideo(opsiMasukan);
  const { frames } = buatLinimasaVideo(snapshot, opsi);
  if (!frames.length) throw new Error("Rentang video kosong. Pilih setidaknya satu posisi.");
  if (signal?.aborted) return { cancelled: true, frames: 0 };
  const intervalMs = 1000 / opsi.fps;
  const durasiNominalMs = frames.length * intervalMs;

  // captureStream menangkap ukuran canvas saat pembuatan stream. Atur dulu
  // geometri dan gambar frame pertama agar tidak merekam kanvas default 300×150.
  const { lebar, tinggi } = parseResolusiVideo(opsi.resolusi);
  kanvas.width = lebar;
  kanvas.height = tinggi;
  let paletEkspor = null;
  const dapatkanPalet = () => {
    if (!paletEkspor) {
      paletEkspor = paletVideo({ tema: opsi.tema, temaPapan: opsi.temaPapan, daftarTemaPapan, document: globalThis.document });
    }
    return paletEkspor;
  };
  // Siapkan seluruh aset sekali sebelum capture; frame interpolasi hanya
  // memakai cache tersebut dan tidak mengulang traversal snapshot per frame.
  const asetEkspor = await siapkanAsetVideo(snapshot, opsi);
  const render = renderFrame ?? ((frame, palet) => gambarVideoFrame({
    kanvas, snapshot, opsi, frame, daftarTemaPapan, palet, aset: asetEkspor,
  }));
  const gambar = (frame) => render(frame, dapatkanPalet(), asetEkspor);
  try {
    await gambar(frames[0]);
  } catch (error) {
    if (signal?.aborted || error?.name === "AbortError") return { cancelled: true, frames: 0 };
    throw error;
  }
  if (signal?.aborted) return { cancelled: true, frames: 0 };
  // Browser perlu waktu untuk menyelesaikan rasterisasi frame pertama dan
  // inisialisasi capture/codec. Biarkan pekerjaan itu selesai sebelum timestamp
  // rekaman dimulai; Node/test tidak memiliki requestAnimationFrame sehingga
  // tidak menambahkan delay pada pengujian logika. Clock tetap dapat di-inject.
  if (typeof globalThis.requestAnimationFrame === "function") {
    try {
      await tunggu(1500, signal);
    } catch (error) {
      if (error?.name === "AbortError" || signal?.aborted) return { cancelled: true, frames: 0 };
      throw error;
    }
  }
  if (signal?.aborted) return { cancelled: true, frames: 0 };

  const stream = kanvas.captureStream(opsi.fps);
  const sumberAudio = [...new Set([...(audioStream ? [audioStream] : []), ...(Array.isArray(audioStreams) ? audioStreams : [])])];
  for (const sumber of sumberAudio) {
    if (!sumber?.getAudioTracks) continue;
    try {
      for (const track of sumber.getAudioTracks()) stream.addTrack(track);
    } catch (error) {
      onAudioWarning(error);
    }
  }

  let recorder;
  let mimeType;
  try {
    ({ recorder, mimeType } = buatRecorder(stream, MediaRecorderClass));
  } catch (error) {
    for (const track of stream.getTracks?.() ?? []) track.stop?.();
    throw error;
  }
  const chunks = [];
  let recorderError = null;
  let selesai;
  let gagal;
  let recorderSudahMulai = false;
  const stopped = new Promise((resolve, reject) => { selesai = resolve; gagal = reject; });
  // Selalu miliki handler rejection supaya error event tidak menjadi unhandled.
  stopped.catch(() => {});
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data);
  };
  recorder.onerror = (event) => {
    recorderError = event?.error ?? new Error("MediaRecorder mengalami galat.");
    gagal(recorderError);
    try { if (recorder.state !== "inactive") recorder.stop(); } catch { /* cleanup di bawah */ }
  };
  recorder.onstop = () => {
    if (!recorderSudahMulai && !recorderError) {
      recorderError = new Error("MediaRecorder berhenti sebelum event start.");
      gagal(recorderError);
    }
    selesai();
  };
  recorder.onstart = () => {
    recorderSudahMulai = true;
  };

  const waktuMulaiRekam = now();
  try {
    if (signal?.aborted) return { cancelled: true, frames: 0, mimeType };
    // Mulai linimasa setelah recorder.start(), bukan menunggu event start.
    // Frame pertama sudah digambar sebelum capture; setiap frame berikutnya
    // tetap diminta ke track agar encoder tidak kehilangan frame pendek.
    recorder.start(250);
    if (recorderError) throw recorderError;

    for (let i = 0; i < frames.length; i += 1) {
      if (recorderError) throw recorderError;
      if (signal?.aborted) throw abortError();
      const frame = frames[i];
      const mulaiRender = now();
      await gambar(frame);
      const renderMs = Math.max(0, now() - mulaiRender);
      // Abort dapat terjadi selama render yang asinkron. Jangan pernah
      // memanggil callback frame/progres untuk frame yang sudah dibatalkan.
      if (signal?.aborted) throw abortError();
      // requestFrame memaksa encoder menerima frame kanvas meski browser tidak
      // menghasilkan capture otomatis saat rekaman sangat singkat.
      mintaFrameCanvas(stream);
      if (typeof onFrameRekam === "function") {
        Promise.resolve().then(() => {
          if (!signal?.aborted) onFrameRekam(frame);
        }).catch(onAudioWarning);
      }
      onProgres({
        fase: "merekam", frame: i + 1, total: frames.length,
        persen: Math.round(((i + 1) / frames.length) * 100), mimeType,
      });
      // Render terjadi di dalam slot frame, bukan ditambahkan setelah interval.
      await tunggu(Math.max(0, intervalMs - renderMs), signal);
    }
    if (signal?.aborted) throw abortError();
    if (recorderError) throw recorderError;
    // Linimasa sudah selesai. Jika event start masih tertunda, tunda hanya
    // stop agar muxer tidak menerima stop sebelum track benar-benar aktif.
    const batasMulai = Date.now() + 5000;
    while (!recorderSudahMulai) {
      if (recorderError) throw recorderError;
      if (signal?.aborted) throw abortError();
      if (Date.now() >= batasMulai) throw new Error("MediaRecorder tidak mengirim event start.");
      mintaFrameCanvas(stream);
      await tungguDefault(intervalMs, signal);
    }
    if (recorder.state !== "inactive") recorder.stop();
    await stopped;
    if (recorderError) throw recorderError;
    const blob = new Blob(chunks, { type: mimeType });
    if (!blob.size) throw new Error("Browser menghasilkan video kosong.");
    return {
      blob, mimeType, extension: ekstensiVideo(mimeType), namaBerkas: namaBerkasVideo(mimeType),
      frames: frames.length,
      // Clock fake yang tidak advancing tetap mendapat durasi linimasa; pada
      // browser, elapsed aktual mencegah durasi dilaporkan lebih pendek bila
      // render melewati slot interval.
      durationMs: Math.round(Math.max(durasiNominalMs, now() - waktuMulaiRekam)),
    };
  } catch (error) {
    if (error?.name === "AbortError" || signal?.aborted) {
      try { if (recorder.state !== "inactive") recorder.stop(); } catch { /* already stopped */ }
      if (recorderSudahMulai) {
        try { await stopped; } catch { /* error recorder saat cancel diabaikan */ }
      }
      return { cancelled: true, frames: 0, mimeType };
    }
    try { if (recorder.state !== "inactive") recorder.stop(); } catch { /* recorder sudah berhenti */ }
    throw error;
  } finally {
    for (const track of stream.getTracks?.() ?? []) track.stop?.();
  }
}

/**
 * Unduhan browser; false berarti dispatch tidak dapat dilakukan.
 * Bila pemanggil menyerahkan object URL, URL tersebut tetap menjadi milik
 * pemanggil dan tidak direvoke di sini. Ini dipakai banner ekspor video.
 */
export function unduhVideo(blob, nama = namaBerkasVideo(blob?.type), urlMasukan = null) {
  const apiUrl = globalThis.URL;
  const urlDisediakan = typeof urlMasukan === "string" && urlMasukan.length > 0;
  if (typeof document === "undefined" || !blob
    || (!urlDisediakan && typeof apiUrl?.createObjectURL !== "function")) return false;
  let url;
  try {
    url = urlDisediakan ? urlMasukan : apiUrl.createObjectURL(blob);
    const tautan = document.createElement("a");
    tautan.href = url;
    tautan.download = nama;
    tautan.style.display = "none";
    document.body?.appendChild?.(tautan);
    tautan.click();
    tautan.remove?.();
    if (!urlDisediakan) setTimeout(() => apiUrl.revokeObjectURL?.(url), 1000);
    return true;
  } catch {
    if (url && !urlDisediakan) apiUrl.revokeObjectURL?.(url);
    return false;
  }
}
