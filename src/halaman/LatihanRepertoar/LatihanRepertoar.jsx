/**
 * Layar Latihan Repertoar — total rebuild mengikuti tab Train/Build panel
 * praktik En Croissant (GPL-3.0: ide/aturan saja; seluruh kode ditulis
 * ulang untuk repo ini, menyesuaikan komponen & token Maestro).
 *
 * Susunan layar: kepala (pemilih repertoar + buat baru), papan kiri
 * (adapter PapanTekaTeki), panel kanan bertab Latihan/Bangun dengan rel tab
 * di tepi kanan. Penyimpanan: IndexedDB baru `maestro_repertoar_v2`
 * (pohon + deck posisi + log per rekaman) — data lama ditinggalkan.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { useI18n } from "../../lib/i18n.jsx";
import { PanelLayar } from "../../components/ui/index.js";
import SelectDaftar from "../../components/ui/SelectDaftar.jsx";
import Notifikasi from "../../components/ui/Notifikasi.jsx";
import {
  IkonJelajahi,
  IkonTambah,
  RepertoarBack,
} from "../../components/svg/index.js";
import PapanLatihan from "./komponen/PapanLatihan.jsx";
import PanelLatihan from "./komponen/PanelLatihan.jsx";
import PanelBangun from "./komponen/PanelBangun.jsx";
import DialogRepertoarBaru from "./komponen/DialogRepertoarBaru.jsx";
import {
  FEN_AWAL,
  anakPada,
  buatPohon,
  cariFen,
  langkahTerakhir,
  nodePada,
  tambahLangkah,
} from "./logika/pohonRepertoar.js";
import {
  bangunDeck,
  indeksKartuTinjau,
  perbaruiKartu,
  sinkronDeck,
  statistikDeck,
} from "./logika/deckLogika.js";
import {
  semuaRepertoar,
  simpanRepertoar,
} from "./logika/penyimpananRepertoar.js";

/** Keadaan sesi awal — meniru reset practiceState/sessionStats EC. */
const SESI_AWAL = {
  fase: "siap", // siap | menunggu | benar | salah
  mode: null, // anki | penuh
  indeks: null,
  fenKartu: null,
  jawab: null,
  waktu: null,
  sisa: [],
  benar: 0,
  salah: 0,
  rentetan: 0,
  rentetanTerbaik: 0,
  mulai: 0,
};

export default function LatihanRepertoar({ aktif = true, onKembali, onJelajah }) {
  const { t, bahasa } = useI18n();
  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [galatMuat, setGalatMuat] = useState(false);
  const [repertoar, setRepertoar] = useState(null);
  const [lintasan, setLintasan] = useState([]);
  const [tab, setTab] = useState("latihan");
  const [sesi, setSesi] = useState(SESI_AWAL);
  const [pesan, setPesan] = useState(null);
  const [dialogBaru, setDialogBaru] = useState(false);

  const repertoarRef = useRef(null);
  const lintasanRef = useRef([]);
  const sesiRef = useRef(SESI_AWAL);
  const timerJawab = useRef(null);
  repertoarRef.current = repertoar;
  lintasanRef.current = lintasan;
  sesiRef.current = sesi;

  const bersihkanTimer = useCallback(() => {
    if (timerJawab.current) {
      clearTimeout(timerJawab.current);
      timerJawab.current = null;
    }
  }, []);
  useEffect(() => bersihkanTimer, [bersihkanTimer]);

  // --- muat awal: urut terbaru dipilih; kosong → dialog buat baru ---
  const muatAwal = useCallback(async () => {
    setMemuat(true);
    setGalatMuat(false);
    try {
      const semua = await semuaRepertoar();
      const urut = [...semua].sort((a, b) => (b.diubah ?? 0) - (a.diubah ?? 0));
      setDaftar(urut);
      if (urut.length === 0) {
        setRepertoar(null);
        setLintasan([]);
        setDialogBaru(true);
      } else {
        setRepertoar(urut[0]);
        setLintasan([]);
        setSesi(SESI_AWAL);
      }
    } catch {
      setGalatMuat(true);
      setDaftar([]);
      setDialogBaru(true);
      setPesan({ kode: "gagalMuat" });
    } finally {
      setMemuat(false);
    }
  }, []);
  useEffect(() => {
    if (!aktif) return undefined;
    muatAwal();
    return undefined;
  }, [aktif, muatAwal]);

  const terapkanRekaman = useCallback((rek) => {
    setRepertoar(rek);
    setDaftar((lama) =>
      lama.some((r) => r.id === rek.id)
        ? lama.map((r) => (r.id === rek.id ? rek : r))
        : [rek, ...lama],
    );
  }, []);

  const simpanRekaman = useCallback(
    async (rek) => {
      try {
        await simpanRepertoar(rek);
        terapkanRekaman(rek);
        return true;
      } catch {
        setPesan({ kode: "gagalSimpan" });
        return false;
      }
    },
    [terapkanRekaman],
  );

  const buatBaru = useCallback(async (nama, warna) => {
    const rek = {
      id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      nama,
      warna,
      awal: null,
      pohon: buatPohon(),
      posisi: [],
      log: [],
      dibuat: Date.now(),
      diubah: Date.now(),
    };
    try {
      await simpanRepertoar(rek);
    } catch {
      return false;
    }
    setDaftar((lama) => [rek, ...lama]);
    setRepertoar(rek);
    setLintasan([]);
    setSesi(SESI_AWAL);
    setTab("latihan");
    return true;
  }, []);

  const pilihRepertoar = useCallback(
    (id) => {
      const rek = daftar.find((r) => r.id === id);
      if (!rek) return;
      bersihkanTimer();
      setRepertoar(rek);
      setLintasan([]);
      setSesi(SESI_AWAL);
    },
    [daftar, bersihkanTimer],
  );

  // --- turunan ---
  const statis = useMemo(
    () =>
      repertoar
        ? statistikDeck(repertoar.posisi, new Date())
        : { belum: 0, jatuhTempo: 0, dilatih: 0, berikutnya: null, total: 0 },
    [repertoar],
  );
  const fenPapan = repertoar
    ? nodePada(repertoar.pohon, lintasan)?.fen ?? repertoar.pohon.fen
    : FEN_AWAL;
  const langkahAkhir = repertoar ? langkahTerakhir(repertoar.pohon, lintasan) : null;
  const pindahPosisi =
    tab === "latihan" && sesi.fase === "menunggu" && Boolean(repertoar) && fenPapan !== sesi.fenKartu;

  const papanTerkunci = !(
    repertoar &&
    (tab === "bangun" || sesi.fase === "siap" || sesi.fase === "menunggu")
  );

  /** Muat kartu ke papan: sinkronkan lintasan ke fen kartu + sesi menunggu. */
  function muatKartu(sesiPanggilan, indeks) {
    const rek = repertoarRef.current;
    const fen = rek?.posisi?.[indeks]?.fen;
    if (!fen) {
      setSesi({
        ...sesiPanggilan,
        fase: "siap",
        mode: null,
        indeks: null,
        fenKartu: null,
        sisa: [],
        jawab: null,
        waktu: null,
      });
      return;
    }
    const jalur = cariFen(rek.pohon, fen) ?? [];
    setLintasan(jalur);
    setSesi({
      ...sesiPanggilan,
      fase: "menunggu",
      indeks,
      fenKartu: fen,
      mulai: Date.now(),
      jawab: null,
      waktu: null,
    });
  }

  /** Terapkan pohon baru (bangun langkah / preset) + sinkron deck + simpan. */
  const terapkanPohon = useCallback(
    async (pohonBaru, jalurBaru, tambahan = {}) => {
      const rekLama = repertoarRef.current;
      if (!rekLama) return;
      // Awal terbaru (mis. preset mengatur `awal`) dipakai saat sinkron deck.
      const awalBaru = tambahan.awal ?? rekLama.awal ?? [];
      const sinkron = sinkronDeck(rekLama.posisi, pohonBaru, rekLama.warna, awalBaru);
      const rek = {
        ...rekLama,
        ...tambahan,
        pohon: pohonBaru,
        posisi: sinkron.posisi,
        diubah: Date.now(),
      };
      setLintasan(jalurBaru);
      await simpanRekaman(rek);
      if (sinkron.ditambah > 0 || sinkron.dihapus > 0) {
        const bagian = [];
        if (sinkron.ditambah > 0) {
          bagian.push(t("repertoar.latihan.sinkronTambah", { jumlah: sinkron.ditambah }));
        }
        if (sinkron.dihapus > 0) {
          bagian.push(t("repertoar.latihan.sinkronHapus", { jumlah: sinkron.dihapus }));
        }
        setPesan({ kode: "sinkron", bagian: bagian.join(" · ") });
      }
    },
    [simpanRekaman, t],
  );

  // --- langkah di papan ---
  const onLangkah = useCallback(
    (niat) => {
      const rek = repertoarRef.current;
      if (!rek || !aktif || memuat) return;
      const catur = new Chess(fenPapan);
      let langkah = null;
      try {
        langkah = catur.move({
          from: niat.from,
          to: niat.to,
          promotion: niat.promotion || "q",
        });
      } catch {
        return;
      }
      if (!langkah) return;
      const uci = `${niat.from}${niat.to}${niat.promotion || ""}`;
      const sesiKini = sesiRef.current;

      if (tab === "latihan" && sesiKini.fase === "menunggu") {
        const kartu = rek.posisi.find((p) => p.fen === fenPapan);
        if (!kartu) return;
        const waktu = Date.now() - (sesiKini.mulai || Date.now());
        if (langkah.san === kartu.answer) {
          const iJawab = anakPada(rek.pohon, lintasanRef.current).findIndex(
            (a) => a.san === langkah.san,
          );
          const jalurBaru =
            iJawab >= 0 ? [...lintasanRef.current, iJawab] : lintasanRef.current;
          setLintasan(jalurBaru);
          setSesi((s) => ({
            ...s,
            fase: "benar",
            fenKartu: catur.fen(),
            waktu,
            benar: s.mode === "penuh" ? s.benar + 1 : s.benar,
            rentetan: s.mode === "penuh" ? s.rentetan + 1 : s.rentetan,
            rentetanTerbaik:
              s.mode === "penuh" ? Math.max(s.rentetanTerbaik, s.rentetan + 1) : s.rentetanTerbaik,
          }));
          if (sesiKini.mode === "penuh") {
            bersihkanTimer();
            timerJawab.current = setTimeout(() => {
              timerJawab.current = null;
              const s = sesiRef.current;
              if (s.fase !== "benar" || s.mode !== "penuh") return;
              const sisa = s.sisa.slice(1);
              if (sisa.length === 0) {
                setSesi({
                  ...s,
                  fase: "siap",
                  mode: null,
                  indeks: null,
                  fenKartu: null,
                  sisa: [],
                  jawab: null,
                  waktu: null,
                });
              } else {
                muatKartu({ ...s, sisa }, sisa[0]);
              }
            }, 300);
          }
        } else {
          if (sesiKini.mode === "anki") {
            const hasil = perbaruiKartu(kartu.card, 1, new Date());
            const posisiBaru = rek.posisi.map((p) =>
              p.fen === kartu.fen ? { ...p, card: hasil.kartu } : p,
            );
            const logBaru = [
              ...rek.log,
              { ...hasil.log, fen: kartu.fen, jawab: kartu.answer },
            ];
            void simpanRekaman({
              ...rek,
              posisi: posisiBaru,
              log: logBaru,
              diubah: Date.now(),
            });
          }
          setSesi((s) => ({
            ...s,
            fase: "salah",
            jawab: kartu.answer,
            waktu,
            salah: s.salah + 1,
            rentetan: 0,
          }));
          setPesan({ kode: "langkahBenar", move: kartu.answer });
          // EC:500 ms setelah salah, papan maju ke langkah benar (goToNext).
          bersihkanTimer();
          timerJawab.current = setTimeout(() => {
            timerJawab.current = null;
            const rek2 = repertoarRef.current;
            if (!rek2) return;
            const iJawab = anakPada(rek2.pohon, lintasanRef.current).findIndex(
              (a) => a.san === kartu.answer,
            );
            if (iJawab >= 0) setLintasan([...lintasanRef.current, iJawab]);
          }, 500);
        }
        return;
      }

      if (tab === "bangun" || (tab === "latihan" && sesiKini.fase === "siap")) {
        const hasil = tambahLangkah(rek.pohon, lintasanRef.current, {
          san: langkah.san,
          uci,
          fen: catur.fen(),
        });
        void terapkanPohon(hasil.pohon, hasil.jalur);
      }
    },
    [aktif, fenPapan, memuat, tab, terapkanPohon, simpanRekaman, bersihkanTimer],
  );

  // --- kendali sesi ---
  const onMulai = useCallback(() => {
    const rek = repertoarRef.current;
    if (!rek) return;
    const indeks = indeksKartuTinjau(rek.posisi, new Date());
    if (indeks == null) return;
    muatKartu({ ...SESI_AWAL, mode: "anki" }, indeks);
  }, []);

  const onMulaiPenuh = useCallback(() => {
    const rek = repertoarRef.current;
    if (!rek || rek.posisi.length === 0) return;
    muatKartu(
      { ...SESI_AWAL, mode: "penuh", sisa: rek.posisi.map((_, i) => i) },
      0,
    );
  }, []);

  const onBerhenti = useCallback(() => {
    bersihkanTimer();
    setSesi(SESI_AWAL);
  }, [bersihkanTimer]);

  const onNilai = useCallback(
    (nilai) => {
      const s = sesiRef.current;
      if (s.fase !== "benar" || s.mode === "penuh") return;
      const rek = repertoarRef.current;
      if (!rek) return;
      const kartu = rek.posisi[s.indeks];
      if (!kartu) return;
      const now = new Date();
      const hasil = perbaruiKartu(kartu.card, nilai, now);
      const posisiBaru = rek.posisi.map((p) =>
        p.fen === kartu.fen ? { ...p, card: hasil.kartu } : p,
      );
      const logBaru = [...rek.log, { ...hasil.log, fen: kartu.fen, jawab: kartu.answer }];
      void simpanRekaman({ ...rek, posisi: posisiBaru, log: logBaru, diubah: now.getTime() });
      const benar = s.benar + 1;
      const rentetan = s.rentetan + 1;
      const dasar = {
        ...s,
        benar,
        rentetan,
        rentetanTerbaik: Math.max(s.rentetanTerbaik, rentetan),
        jawab: null,
        waktu: null,
      };
      const berikut = indeksKartuTinjau(posisiBaru, now);
      if (berikut == null) {
        setSesi({
          ...dasar,
          fase: "siap",
          mode: null,
          indeks: null,
          fenKartu: null,
          sisa: [],
        });
      } else {
        muatKartu(dasar, berikut);
      }
    },
    [simpanRekaman],
  );

  const onLanjut = useCallback(() => {
    const s = sesiRef.current;
    const rek = repertoarRef.current;
    if (s.mode === "penuh") {
      const sisa = s.sisa.slice(1);
      if (sisa.length === 0) {
        setSesi({
          ...s,
          fase: "siap",
          mode: null,
          indeks: null,
          fenKartu: null,
          sisa: [],
          jawab: null,
          waktu: null,
        });
      } else {
        muatKartu({ ...s, sisa }, sisa[0]);
      }
      return;
    }
    const berikut = rek ? indeksKartuTinjau(rek.posisi, new Date()) : null;
    if (berikut == null) {
      setSesi({
        ...s,
        fase: "siap",
        mode: null,
        indeks: null,
        fenKartu: null,
        sisa: [],
        jawab: null,
        waktu: null,
      });
    } else {
      muatKartu(s, berikut);
    }
  }, []);

  const onKembaliPosisi = useCallback(() => {
    const rek = repertoarRef.current;
    if (!rek || !sesiRef.current.fenKartu) return;
    const jalur = cariFen(rek.pohon, sesiRef.current.fenKartu);
    if (jalur) setLintasan(jalur);
  }, []);

  const onPilihPosisi = useCallback((fen) => {
    const rek = repertoarRef.current;
    if (!rek) return;
    const jalur = cariFen(rek.pohon, fen);
    if (jalur) setLintasan(jalur);
  }, []);

  const onReset = useCallback(() => {
    const rek = repertoarRef.current;
    if (!rek) return;
    bersihkanTimer();
    const posisiBaru = bangunDeck(rek.pohon, rek.warna, rek.awal ?? [], new Date());
    void simpanRekaman({ ...rek, posisi: posisiBaru, log: [], diubah: Date.now() });
    setSesi(SESI_AWAL);
  }, [simpanRekaman, bersihkanTimer]);

  // --- kendali tab Bangun ---
  const onPilihJalur = useCallback((jalur) => setLintasan(jalur), []);
  const onKeAwal = useCallback(() => {
    const rek = repertoarRef.current;
    if (rek?.awal) setLintasan(rek.awal);
  }, []);
  const onJadikanAwal = useCallback(() => {
    const rek = repertoarRef.current;
    if (!rek) return;
    void simpanRekaman({ ...rek, awal: [...lintasanRef.current], diubah: Date.now() });
  }, [simpanRekaman]);
  const onPreset = useCallback(
    (langkahPreset) => {
      const rek = repertoarRef.current;
      if (!rek) return;
      const catur = new Chess(rek.pohon.fen);
      let pohon = rek.pohon;
      let jalur = [];
      for (const san of langkahPreset) {
        let gerak = null;
        try {
          gerak = catur.move(san);
        } catch {
          break;
        }
        if (!gerak) break;
        const hasil = tambahLangkah(pohon, jalur, {
          san: gerak.san,
          uci: `${gerak.from}${gerak.to}${gerak.promotion ?? ""}`,
          fen: catur.fen(),
        });
        pohon = hasil.pohon;
        jalur = hasil.jalur;
      }
      if (jalur.length === 0) return;
      void terapkanPohon(pohon, jalur, { awal: jalur });
    },
    [terapkanPohon],
  );

  // --- pintasan papan ketik: 1-4 menilai, spasi lanjut (EC hotkeys) ---
  useEffect(() => {
    if (!aktif || typeof window === "undefined") return undefined;
    const onKey = (event) => {
      const target = event.target;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      const s = sesiRef.current;
      if (s.fase === "benar" && s.mode !== "penuh" && ["1", "2", "3", "4"].includes(event.key)) {
        event.preventDefault();
        onNilai(Number(event.key));
      } else if (s.fase === "salah" && (event.code === "Space" || event.key === " ")) {
        event.preventDefault();
        onLanjut();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aktif, onNilai, onLanjut]);

  const notifikasi = useMemo(() => {
    if (!pesan) return null;
    if (pesan.kode === "sinkron") {
      return { teks: `${t("repertoar.latihan.dekTersinkron")} · ${pesan.bagian}`, jenis: "info" };
    }
    if (pesan.kode === "langkahBenar") {
      return { teks: t("repertoar.latihan.langkahBenar", { move: pesan.move }), jenis: "gagal" };
    }
    if (pesan.kode === "gagalSimpan") {
      return { teks: t("repertoar.umum.gagalSimpan"), jenis: "gagal" };
    }
    return { teks: t("repertoar.umum.gagalMuat"), jenis: "gagal" };
  }, [pesan, t]);

  const opsiRepertoar = daftar.map((r) => ({ nilai: r.id, label: r.nama }));

  return (
    <PanelLayar kelasKonten="p-0">
      <div
        data-uji="latihan-repertoar"
        className="flex min-h-0 flex-1 flex-col text-foreground"
        aria-busy={memuat}
        inert={!aktif || memuat ? true : undefined}
      >
        {/* Kepala: kembali, pemilih repertoar, jelajah, buat baru. */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
          {onKembali && (
            <button
              type="button"
              onClick={onKembali}
              aria-label={t("repertoar.umum.kembali")}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-borderRoundness text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foreground"
            >
              <RepertoarBack className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {daftar.length > 0 && (
            <div className="min-w-0 max-w-[240px] flex-1 sm:flex-none">
              <SelectDaftar
                labelTeks={t("repertoar.pilih")}
                dataUji="pilih-repertoar"
                dataUjiPemicu="pilih-repertoar-pemicu"
                nilai={repertoar?.id ?? ""}
                opsi={opsiRepertoar}
                onPilih={pilihRepertoar}
                disabled={memuat}
              />
            </div>
          )}
          <div className="ml-auto flex items-center gap-2">
            {onJelajah && repertoar && (
              <button
                type="button"
                onClick={onJelajah}
                aria-label={t("repertoar.umum.jelajah")}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-borderRoundness border border-border text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foreground"
              >
                <IkonJelajahi className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              data-uji="buat-repertoar"
              onClick={() => setDialogBaru(true)}
              disabled={memuat}
              className="flex items-center gap-1.5 rounded-borderRoundness border border-border bg-backgroundBox px-3 py-1.5 text-sm font-medium text-foreground hover:bg-backgroundBoxHover disabled:opacity-50"
            >
              <IkonTambah className="h-4 w-4" aria-hidden="true" />
              {t("repertoar.buatRepertoar")}
            </button>
          </div>
        </div>

        {memuat ? (
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <p className="text-sm text-foregroundGrey">{t("repertoar.umum.memuat")}</p>
          </div>
        ) : !repertoar ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-foregroundGrey">
              {galatMuat ? t("repertoar.umum.gagalMuat") : t("repertoar.baru.judul")}
            </p>
            <button
              type="button"
              onClick={() => setDialogBaru(true)}
              className="flex items-center gap-1.5 rounded-borderRoundness bg-primary px-4 py-2 text-sm font-bold text-background hover:bg-primaryHover"
            >
              <IkonTambah className="h-4 w-4" aria-hidden="true" />
              {t("repertoar.buatRepertoar")}
            </button>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
            {/* Papan kiri. */}
            <div className="flex min-h-0 flex-1 items-center justify-center p-3">
              <PapanLatihan
                fen={fenPapan}
                pihak={repertoar.warna}
                aktif={aktif}
                terkunci={papanTerkunci}
                onLangkah={onLangkah}
                langkahAkhir={langkahAkhir}
              />
            </div>

            {/* Panel kanan + rel tab di tepi kanan (EC placement right). */}
            <aside className="flex min-h-0 w-full shrink-0 border-t border-border lg:w-[420px] lg:border-l lg:border-t-0">
              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                {tab === "latihan" ? (
                  <PanelLatihan
                    t={t}
                    bahasa={bahasa}
                    namaRepertoar={repertoar.nama}
                    statis={statis}
                    sesi={sesi}
                    posisi={repertoar.posisi}
                    log={repertoar.log}
                    pindahPosisi={pindahPosisi}
                    onMulai={onMulai}
                    onMulaiPenuh={onMulaiPenuh}
                    onBerhenti={onBerhenti}
                    onNilai={onNilai}
                    onLanjut={onLanjut}
                    onKeBangun={() => setTab("bangun")}
                    onKembaliPosisi={onKembaliPosisi}
                    onPilihPosisi={onPilihPosisi}
                    onReset={onReset}
                  />
                ) : (
                  <PanelBangun
                    t={t}
                    repertoar={repertoar}
                    lintasan={lintasan}
                    fen={fenPapan}
                    onPilihJalur={onPilihJalur}
                    onKeAwal={onKeAwal}
                    onJadikanAwal={onJadikanAwal}
                    onPreset={onPreset}
                  />
                )}
              </div>
              <nav
                aria-label={t("repertoar.pilih")}
                className="flex w-[88px] shrink-0 flex-col border-l border-border bg-backgroundBox"
              >
                {[
                  ["latihan", "tab.latihan"],
                  ["bangun", "tab.bangun"],
                ].map(([kunciTab, kunciLabel]) => (
                  <button
                    key={kunciTab}
                    type="button"
                    data-uji={`tab-${kunciTab}`}
                    aria-current={tab === kunciTab ? "page" : undefined}
                    onClick={() => setTab(kunciTab)}
                    className={`px-2 py-3 text-sm font-medium transition-colors ${
                      tab === kunciTab
                        ? "bg-backgroundBoxHover text-foregroundHighlighted"
                        : "text-foregroundGrey hover:bg-backgroundBoxHover hover:text-foreground"
                    }`}
                  >
                    {t(`repertoar.${kunciLabel}`)}
                  </button>
                ))}
              </nav>
            </aside>
          </div>
        )}

        <DialogRepertoarBaru
          t={t}
          terbuka={dialogBaru}
          onTerbuka={setDialogBaru}
          sibuk={memuat}
          onBuat={buatBaru}
        />
        <Notifikasi
          aktif={aktif}
          pesan={notifikasi}
          onTutup={() => setPesan(null)}
          labelTutup={t("repertoar.umum.tutup")}
        />
      </div>
    </PanelLayar>
  );
}
