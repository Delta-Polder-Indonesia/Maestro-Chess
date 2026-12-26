/** MediaRecorder untuk ekspor canvas video; browser/codec tetap menjadi batas. */
import { buatLinimasaVideo, normalisasiOpsiVideo, parseResolusiVideo } from "./videoData.js";
import { gambarVideoFrame, siapkanAsetVideo } from "./videoRenderer.js";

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
  onProgres = () => {},
  onAudioWarning = () => {},
} = {}) {
  if (!kanvas || typeof kanvas.captureStream !== "function") throw new Error("Canvas tidak dapat direkam di browser ini.");
  if (!MediaRecorderClass) throw new Error("MediaRecorder tidak tersedia di browser ini.");
  const opsi = normalisasiOpsiVideo(opsiMasukan);
  const { frames } = buatLinimasaVideo(snapshot, opsi);
  if (!frames.length) throw new Error("Rentang video kosong. Pilih setidaknya satu posisi.");
  if (signal?.aborted) return { cancelled: true, frames: 0 };

  // captureStream menangkap ukuran canvas saat pembuatan stream. Atur dulu
  // geometri dan gambar frame pertama agar tidak merekam kanvas default 300×150.
  const { lebar, tinggi } = parseResolusiVideo(opsi.resolusi);
  kanvas.width = lebar;
  kanvas.height = tinggi;
  const render = renderFrame ?? (async (frame) => {
    await siapkanAsetVideo(snapshot, opsi);
    return gambarVideoFrame({ kanvas, snapshot, opsi, frame, daftarTemaPapan });
  });
  await render(frames[0]);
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
  recorder.onstop = () => selesai();
  recorder.onstart = () => {};

  try {
    if (signal?.aborted) return { cancelled: true, frames: 0, mimeType };
    recorder.start(250);
    for (let i = 0; i < frames.length; i += 1) {
      if (recorderError) throw recorderError;
      if (signal?.aborted) throw abortError();
      const frame = frames[i];
      if (i > 0) await render(frame);
      if (typeof onFrameRekam === "function") {
        Promise.resolve().then(() => onFrameRekam(frame)).catch(onAudioWarning);
      }
      onProgres({
        fase: "merekam", frame: i + 1, total: frames.length,
        persen: Math.round(((i + 1) / frames.length) * 100), mimeType,
      });
      // Tahan frame terakhir juga agar durasi output sesuai linimasa.
      await tunggu(1000 / opsi.fps, signal);
    }
    if (signal?.aborted) throw abortError();
    if (recorderError) throw recorderError;
    if (recorder.state !== "inactive") recorder.stop();
    await stopped;
    if (recorderError) throw recorderError;
    const blob = new Blob(chunks, { type: mimeType });
    if (!blob.size) throw new Error("Browser menghasilkan video kosong.");
    return {
      blob, mimeType, extension: ekstensiVideo(mimeType), namaBerkas: namaBerkasVideo(mimeType),
      frames: frames.length, durationMs: Math.round((frames.length / opsi.fps) * 1000),
    };
  } catch (error) {
    if (error?.name === "AbortError" || signal?.aborted) {
      try { if (recorder.state !== "inactive") recorder.stop(); } catch { /* already stopped */ }
      try { await stopped; } catch { /* error recorder saat cancel diabaikan */ }
      return { cancelled: true, frames: 0, mimeType };
    }
    try { if (recorder.state !== "inactive") recorder.stop(); } catch { /* recorder sudah berhenti */ }
    throw error;
  } finally {
    for (const track of stream.getTracks?.() ?? []) track.stop?.();
  }
}

/** Unduhan browser; false berarti dispatch tidak dapat dilakukan. */
export function unduhVideo(blob, nama = namaBerkasVideo(blob?.type)) {
  const apiUrl = globalThis.URL;
  if (typeof document === "undefined" || typeof apiUrl?.createObjectURL !== "function" || !blob) return false;
  let url;
  try {
    url = apiUrl.createObjectURL(blob);
    const tautan = document.createElement("a");
    tautan.href = url;
    tautan.download = nama;
    tautan.style.display = "none";
    document.body?.appendChild?.(tautan);
    tautan.click();
    tautan.remove?.();
    setTimeout(() => apiUrl.revokeObjectURL(url), 1000);
    return true;
  } catch {
    if (url) apiUrl.revokeObjectURL(url);
    return false;
  }
}
