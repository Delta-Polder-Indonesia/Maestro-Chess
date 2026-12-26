import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import i18n, { i18nReady } from "../../lib/terjemahan/i18nPermainan";
import { db, put } from "../../modul/koleksi/db";
import { sharedEngine } from "../../modul/analisis/uci/engine";
import { PELAJARAN, cariPelajaran, pelajaranBerikutnya } from "./data.js";
import {
  balasanPractice,
  balasanPuzzle,
  buatSesi,
  fenGiliran,
  hintPuzzle,
  jawabPractice,
  jawabPuzzle,
  parseUci,
  solusiPuzzle,
  uciDariLangkah,
} from "./logika.js";

export const KUNCI_PROGRES_LEARN = "maestro-learn-progress-v1";
export const PERISTIWA_PROGRES_LEARN = "maestro:learn-progress";

function storageLokal() {
  try {
    return globalThis.localStorage ?? globalThis.window?.localStorage ?? null;
  } catch {
    return null;
  }
}

function targetPeristiwa() {
  return globalThis.window?.addEventListener ? globalThis.window : globalThis;
}

function barisLokal() {
  const storage = storageLokal();
  if (!storage) return [];
  try {
    const value = JSON.parse(storage.getItem(KUNCI_PROGRES_LEARN) ?? "[]");
    const rows = Array.isArray(value) ? value : value?.rows;
    if (!Array.isArray(rows)) return [];
    return rows.filter((row) => row && typeof row.lessonId === "string" && !row.deleted);
  } catch {
    return [];
  }
}

function tulisLokal(rows) {
  const storage = storageLokal();
  try {
    storage?.setItem(KUNCI_PROGRES_LEARN, JSON.stringify(rows));
  } catch {
    // IndexedDB tetap menjadi sumber utama bila penyimpanan lokal diblokir.
  }
}

function gabungBaris(...kelompok) {
  const olehId = new Map();
  for (const row of kelompok.flat()) {
    if (!row?.lessonId || row.deleted) continue;
    const lama = olehId.get(row.lessonId);
    if (!lama || (row.updatedAt ?? 0) >= (lama.updatedAt ?? 0)) olehId.set(row.lessonId, row);
  }
  return [...olehId.values()];
}

/** Membaca progres dari Dexie dan cermin lokal tanpa membuat tab gagal saat storage diblokir. */
export async function bacaProgres() {
  let dariDb = [];
  try {
    dariDb = await db.lessonProgress.toArray();
  } catch {
    // localStorage di bawah tetap memberi katalog yang dapat dipakai.
  }
  return gabungBaris(dariDb, barisLokal());
}

/** Menyimpan kemajuan monoton: langkah yang sudah dibuka tidak boleh mundur. */
export async function simpanProgres(pelajaran, stepsDone, completed = false) {
  if (!pelajaran?.id) return null;
  const lokal = barisLokal();
  const lokalLama = lokal.find((row) => row.lessonId === pelajaran.id);
  let dbLama = null;
  try {
    dbLama = await db.lessonProgress.get(pelajaran.id);
  } catch {
    // Cermin lokal tetap dapat ditulis.
  }
  const lama = gabungBaris(dbLama ? [dbLama] : [], lokalLama ? [lokalLama] : [])[0];
  const row = {
    ...(lama ?? {}),
    id: pelajaran.id,
    lessonId: pelajaran.id,
    stepsDone: Math.max(Number(stepsDone) || 0, Number(lama?.stepsDone) || 0),
    completed: Boolean(completed || lama?.completed),
    updatedAt: Date.now(),
  };
  try {
    const tersimpan = await put("lessonProgress", row);
    if (tersimpan?.updatedAt) row.updatedAt = tersimpan.updatedAt;
  } catch {
    // Cermin lokal di bawah tetap membuat progres bertahan pada perangkat ini.
  }
  const berikut = gabungBaris(lokal.filter((item) => item.lessonId !== pelajaran.id), [row]);
  tulisLokal(berikut);
  try {
    if (typeof Event === "function") targetPeristiwa().dispatchEvent?.(new Event(PERISTIWA_PROGRES_LEARN));
  } catch {
    // Event adalah optimasi untuk katalog; pembacaan berikutnya tetap berhasil.
  }
  return row;
}

export function normalisasiBahasa(value) {
  const language = String(value ?? "id").toLowerCase().replace("_", "-");
  const dasar = language.split("-")[0];
  return ["id", "en", "es"].includes(dasar) ? dasar : dasar || "id";
}

/**
 * Learn memakai instance i18nPermainan sendiri. Provider Maestro yang hanya
 * mengenal ID/EN tidak menjadi penghalang bagi fallback ES, dan bahasa global
 * tidak diubah saat komponen ini dipasang.
 */
export function useBahasaPelajaran(bahasaProp) {
  const [bahasaInstance, setBahasaInstance] = useState(() => normalisasiBahasa(bahasaProp ?? i18n.language));
  useEffect(() => {
    let aktif = true;
    const ubah = (language) => { if (aktif) setBahasaInstance(normalisasiBahasa(language)); };
    i18n.on("languageChanged", ubah);
    void i18nReady.then(() => { if (aktif) ubah(i18n.language); });
    return () => { aktif = false; i18n.off("languageChanged", ubah); };
  }, []);
  useEffect(() => {
    if (bahasaProp !== undefined) setBahasaInstance(normalisasiBahasa(bahasaProp));
  }, [bahasaProp]);
  const bahasa = normalisasiBahasa(bahasaProp ?? bahasaInstance);
  const t = useMemo(() => {
    const urutan = [...new Set([bahasa, "es", "en", "id"])];
    const penerjemah = urutan.map((language) => i18n.getFixedT(language));
    return (key, options) => {
      for (const translate of penerjemah) {
        const value = translate(key, options);
        if (value !== key) return value;
      }
      return key;
    };
  }, [bahasa]);
  return { t, bahasa };
}

/** Katalog berlangganan pembaruan progres dari player maupun tab lain. */
export function useProgresPelajaran() {
  const [rows, setRows] = useState(() => barisLokal());
  const muat = useCallback(async () => {
    const berikut = await bacaProgres();
    setRows(berikut);
    return berikut;
  }, []);
  useEffect(() => {
    let aktif = true;
    void bacaProgres().then((berikut) => { if (aktif) setRows(berikut); });
    const ubah = () => { void muat(); };
    const target = targetPeristiwa();
    target.addEventListener?.(PERISTIWA_PROGRES_LEARN, ubah);
    return () => {
      aktif = false;
      target.removeEventListener?.(PERISTIWA_PROGRES_LEARN, ubah);
    };
  }, [muat]);
  const olehId = useMemo(() => new Map(rows.map((row) => [row.lessonId, row])), [rows]);
  return {
    rows,
    olehId,
    muat,
    selesai: PELAJARAN.filter((item) => olehId.get(item.id)?.completed).length,
    total: PELAJARAN.length,
  };
}

function engineDari(opsi) {
  if (typeof opsi === "function") return opsi();
  return opsi ?? sharedEngine();
}

/**
 * State player satu pelajaran. `engine` dan `penyimpanan` dapat disuntikkan untuk
 * pengujian; pada aplikasi keduanya memakai engine bersama dan tabel koleksi.
 */
export function usePelajaran(pelajaran, opsi = {}) {
  const indeksAwal = Math.max(0, Math.min(Number(opsi.indeksAwal) || 0, Math.max(0, (pelajaran?.steps.length ?? 1) - 1)));
  const [indeks, setIndeks] = useState(indeksAwal);
  const [attempt, setAttempt] = useState(0);
  const [sesi, setSesi] = useState(() => buatSesi(pelajaran?.steps[indeksAwal] ?? null));
  const [finished, setFinished] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [galatEngine, setGalatEngine] = useState(false);
  const [solusiTampil, setSolusiTampil] = useState([]);
  const [progres, setProgres] = useState(null);
  const round = useRef(0);
  const timer = useRef(null);
  const engineRef = useRef(opsi.engine ?? opsi.engineFactory);
  const penyimpananRef = useRef(opsi.penyimpanan);
  const mounted = useRef(true);
  const tersimpanRef = useRef(new Set());
  const idPelajaranRef = useRef(pelajaran?.id);
  const aktif = opsi.aktif !== false;
  const step = pelajaran?.steps[indeks] ?? null;
  engineRef.current = opsi.engine ?? opsi.engineFactory;
  penyimpananRef.current = opsi.penyimpanan;

  const dapatkanEngine = useCallback(() => engineDari(engineRef.current), []);

  const bersihkanTimer = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      round.current += 1;
      bersihkanTimer();
    };
  }, [bersihkanTimer]);

  useEffect(() => {
    if (idPelajaranRef.current === pelajaran?.id) return;
    idPelajaranRef.current = pelajaran?.id;
    tersimpanRef.current.clear();
    setIndeks(indeksAwal);
    setAttempt(0);
  }, [pelajaran?.id, indeksAwal]);

  useEffect(() => {
    if (aktif) return;
    round.current += 1;
    bersihkanTimer();
    setSesi((value) => value ? buatSesi(value.step) : value);
    setFinished(false);
    setHintLoading(false);
    setGalatEngine(false);
    setSolusiTampil([]);
  }, [aktif, bersihkanTimer]);

  // Setiap langkah/retry mempunyai generasi sendiri; respons lama tidak boleh
  // menimpa papan yang sudah direset.
  useEffect(() => {
    round.current += 1;
    bersihkanTimer();
    setSesi(buatSesi(step));
    setFinished(false);
    setHintLoading(false);
    setGalatEngine(false);
    setSolusiTampil([]);
    if (step?.kind === "practice") {
      try {
        Promise.resolve(dapatkanEngine().newGame?.()).catch(() => undefined);
      } catch {
        // Kegagalan engine ditampilkan saat permintaan berikutnya.
      }
    }
    return () => {
      round.current += 1;
      bersihkanTimer();
    };
  }, [step, attempt, bersihkanTimer, dapatkanEngine]);

  useEffect(() => {
    let aktif = true;
    if (!pelajaran?.id) return undefined;
    void bacaProgres().then((rows) => {
      if (aktif) setProgres(rows.find((row) => row.lessonId === pelajaran.id) ?? null);
    });
    return () => { aktif = false; };
  }, [pelajaran?.id]);

  const simpan = useCallback(async (stepsDone, completed) => {
    const custom = penyimpananRef.current;
    const row = custom?.tulis
      ? await custom.tulis(pelajaran, stepsDone, completed)
      : await simpanProgres(pelajaran, stepsDone, completed);
    if (mounted.current) setProgres(row);
    return row;
  }, [pelajaran]);

  useEffect(() => {
    if (!pelajaran || !sesi || sesi.status !== "stepDone") return;
    const key = `${pelajaran.id}:${indeks}:${attempt}`;
    if (tersimpanRef.current.has(key)) return;
    tersimpanRef.current.add(key);
    const terakhir = indeks === pelajaran.steps.length - 1;
    void simpan(indeks + 1, terakhir).catch(() => undefined);
  }, [sesi, indeks, attempt, pelajaran, simpan]);

  const jadwalBalasan = useCallback((fn, delay = 350) => {
    bersihkanTimer();
    const generasi = round.current;
    timer.current = setTimeout(() => {
      timer.current = null;
      if (generasi === round.current) fn();
    }, delay);
  }, [bersihkanTimer]);

  const balasEngine = useCallback(async (current) => {
    if (!aktif) return;
    const generasi = round.current;
    try {
      const engine = dapatkanEngine();
      const result = await engine.search(current.fen, { movetime: 350, elo: current.step.elo });
      if (generasi !== round.current || !mounted.current || !aktif) return;
      if (!result?.bestmove) {
        setSesi((value) => value?.fen === current.fen ? { ...value, status: "failed", needsEngine: false } : value);
        return;
      }
      setSesi((value) => {
        if (!value || value.fen !== current.fen || value.status !== "thinking") return value;
        return balasanPractice(value, result.bestmove);
      });
    } catch {
      if (generasi === round.current && mounted.current) {
        setGalatEngine(true);
        setSesi((value) => value?.fen === current.fen ? { ...value, status: "failed", needsEngine: false } : value);
      }
    }
  }, [dapatkanEngine, aktif]);

  const onLangkah = useCallback((fromOrMove, to, promotion) => {
    const from = typeof fromOrMove === "object" && fromOrMove !== null ? fromOrMove.from : fromOrMove;
    const tujuan = typeof fromOrMove === "object" && fromOrMove !== null ? fromOrMove.to : to;
    const promo = typeof fromOrMove === "object" && fromOrMove !== null ? fromOrMove.promotion : promotion;
    if (!aktif || !sesi || finished || hintLoading || sesi.status !== "playing") return;
    const berikut = sesi.kind === "puzzle"
      ? jawabPuzzle(sesi, from, tujuan, promo)
      : jawabPractice(sesi, from, tujuan, promo);
    if (berikut.ilegal) return;
    setSesi(berikut);
    setGalatEngine(false);
    if (berikut.status === "thinking" && sesi.kind === "puzzle") {
      jadwalBalasan(() => setSesi((value) => value ? balasanPuzzle(value) : value));
    } else if (berikut.status === "thinking" && sesi.kind === "practice") {
      void balasEngine(berikut);
    }
  }, [aktif, sesi, finished, hintLoading, jadwalBalasan, balasEngine]);

  const hint = useCallback(() => {
    if (!aktif || !sesi || finished || hintLoading || sesi.status !== "playing") return;
    if (sesi.kind === "puzzle") {
      setSesi(hintPuzzle(sesi));
      return;
    }
    const generasi = round.current;
    const asked = sesi.fen;
    setHintLoading(true);
    setGalatEngine(false);
    void (async () => {
      try {
        const result = await dapatkanEngine().search(asked, { depth: 14, elo: sesi.step.elo });
        if (generasi !== round.current || !mounted.current || !aktif || sesi.fen !== asked) return;
        const parsed = result?.bestmove ? parseUci(result.bestmove) : null;
        if (!parsed) throw new Error("No bestmove");
        setSesi((value) => value?.fen === asked ? {
          ...value,
          petunjuk: { from: parsed.from, to: parsed.to },
          digunakanHint: true,
        } : value);
      } catch {
        if (generasi === round.current && mounted.current) setGalatEngine(true);
      } finally {
        if (generasi === round.current && mounted.current) setHintLoading(false);
      }
    })();
  }, [aktif, sesi, finished, hintLoading, dapatkanEngine]);

  const showSolution = useCallback(() => {
    if (!aktif || !sesi || finished || hintLoading) return;
    if (sesi.kind === "puzzle") {
      const berikut = solusiPuzzle(sesi);
      setSolusiTampil(berikut.step.moves.map((uci) => uciDariLangkah(parseUci(uci))));
      setSesi(berikut);
      return;
    }
    const generasi = round.current;
    const asked = sesi.fen;
    setHintLoading(true);
    void (async () => {
      try {
        const result = await dapatkanEngine().search(asked, { depth: 16, elo: sesi.step.elo });
        if (generasi !== round.current || !mounted.current || !aktif || sesi.fen !== asked) return;
        if (!result?.bestmove) throw new Error("No bestmove");
        const parsed = parseUci(result.bestmove);
        setSolusiTampil([result.bestmove]);
        setSesi((value) => value?.fen === asked ? {
          ...value,
          petunjuk: parsed ? { from: parsed.from, to: parsed.to } : null,
          digunakanSolusi: true,
        } : value);
      } catch {
        if (generasi === round.current && mounted.current) setGalatEngine(true);
      } finally {
        if (generasi === round.current && mounted.current) setHintLoading(false);
      }
    })();
  }, [aktif, sesi, finished, hintLoading, dapatkanEngine]);

  const retry = useCallback(() => {
    if (!aktif) return;
    round.current += 1;
    bersihkanTimer();
    setHintLoading(false);
    setGalatEngine(false);
    setSolusiTampil([]);
    setFinished(false);
    setAttempt((value) => value + 1);
  }, [aktif, bersihkanTimer]);

  const next = useCallback(() => {
    if (!aktif || !pelajaran || sesi?.status !== "stepDone") return;
    if (indeks < pelajaran.steps.length - 1) {
      setIndeks((value) => value + 1);
      return;
    }
    setFinished(true);
    opsi.onSelesai?.(pelajaran);
  }, [aktif, pelajaran, sesi, indeks, opsi]);

  const navigasi = useCallback((id) => {
    if (!aktif || !id) return;
    setFinished(false);
    opsi.onNavigasi?.(id);
  }, [aktif, opsi]);

  const nextLesson = pelajaran ? pelajaranBerikutnya(pelajaran.id) : null;
  const status = finished ? "finished" : sesi?.status ?? "playing";
  const terkunci = !aktif || finished || hintLoading || !sesi || sesi.status !== "playing";

  return {
    sesi,
    langkah: sesi,
    indeks,
    attempt,
    totalLangkah: pelajaran?.steps.length ?? 0,
    status,
    finished,
    hintLoading,
    aktif,
    fen: sesi?.fen ?? "",
    orientasi: step ? fenGiliran(step.fen) : "w",
    terkunci,
    petunjuk: sesi?.petunjuk ?? null,
    kesalahan: sesi?.kesalahan ?? null,
    sorotBenar: sesi?.sorotBenar ?? null,
    langkahAkhir: sesi?.lastMove ?? null,
    onLangkah,
    onMove: onLangkah,
    jawab: onLangkah,
    hint,
    tunjukkanPetunjuk: hint,
    showSolution,
    tampilkanSolusi: showSolution,
    retry,
    cobaLagi: retry,
    next,
    langkahBerikutnya: next,
    navigasi,
    nextLesson,
    progres,
    galatEngine,
    solusiTampil,
    dapatLanjut: sesi?.status === "stepDone" && !finished,
  };
}

export function usePelajaranDariId(id, opsi = {}) {
  const pelajaran = cariPelajaran(id);
  return usePelajaran(pelajaran, opsi);
}

export { PELAJARAN };
