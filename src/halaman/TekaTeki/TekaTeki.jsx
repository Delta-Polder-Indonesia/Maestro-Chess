/**
 * Layar Teka-teki — tata letak seperti puzzle En Croissant: papan di kiri,
 * panel latihan di kanan atas, lalu kotak status + daftar langkah dengan
 * navigasi << < > >> di kanan bawah. Pada layar sempit semuanya menumpuk.
 *
 * Preferensi latihan adalah milik fitur ini (bukan pengaturan umum aplikasi):
 * dibaca/disunting di dalam layar lewat tombol gigi pada panel. Warna papan /
 * set bidak / tampilan tetap di Pengaturan umum.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import PanelLayar from "../Analisa/komponen/nav/PanelLayar.jsx";
import useSesiTekaTeki from "./logika/useSesiTekaTeki.js";
import usePreferensiTekaTeki from "./logika/usePreferensiTekaTeki.js";
import useRatingTekaTeki from "./logika/useRatingTekaTeki.js";
import { rentangEfektif } from "./logika/modeLatihan.js";
import { cariMode } from "./logika/modeTekaTeki.js";
import { STATUS_SOAL } from "../../modul/tekaTeki/index.js";
import useUkuranPapan from "./logika/useUkuranPapan.js";
import pgnDariSoal from "./logika/pgnDariSoal.js";
import buatJejak from "./logika/jejakLangkah.js";
import PapanTekaTeki from "./komponen/papanTekaTeki.jsx";
import PanelTekaTeki from "./komponen/panelTekaTeki.jsx";
import RiwayatLangkah from "./komponen/riwayatLangkah.jsx";

export default function TekaTeki({ onAnalisa }) {
  const { t } = useI18n();
  const prefs = usePreferensiTekaTeki();
  const rating = useRatingTekaTeki();
  const [sumber, setSumber] = useState("skakmat");
  const [bukaPengaturan, setBukaPengaturan] = useState(false);
  // Indeks jejak yang sedang ditinjau; null = posisi live (langkah terakhir).
  const [tinjau, setTinjau] = useState(null);
  const wadahPapan = useRef(null);
  const ukuran = useUkuranPapan(wadahPapan);

  /*
   * Mode yang dipilih di beranda Papan menentukan rentang soal. Mode "Soal
   * Rating" memakai jendela di sekitar rating pemain — itulah yang membuat
   * latihan ini berguna untuk rating: soal yang jauh lebih mudah atau jauh
   * lebih sulit tidak memberi informasi apa pun. Mode lain memakai rentang
   * tersimpan, dan pengaturan di dalam layar tetap bisa menimpanya (pemain
   * tidak terkunci pada pintu masuk yang dipilihnya).
   */
  const modeAktif = useMemo(() => cariMode(prefs.mode) ?? null, [prefs.mode]);
  const rentang = useMemo(
    () => rentangEfektif({ mode: modeAktif, ratingPemain: rating.rating.rating, prefs }),
    [modeAktif, rating.rating.rating, prefs],
  );
  // Mode Kilat (Rush): 3 pukulan, skor = jawaban benar, skor terbaik tersimpan.
  const isKilat = modeAktif?.kunci === "kilat";
  // Mode Bertahan (Survival): target rating 600 + n×70, satu salah = game over.
  const isBertahan = modeAktif?.kunci === "bertahan";
  // Mode Rentetan (Streak): target max(600, rating−300)+n×30, satu salah = game over.
  const isRentetan = modeAktif?.kunci === "rentetan";
  // Mode Harian (Daily): satu soal per hari berdasarkan tanggal kalender.
  const isHarian = modeAktif?.kunci === "harian";
  // Mode Kesalahan (My Mistakes): posisi 2 ply sebelum kesalahan lama, cari
  // langkah terbaik (bukan ulangi kesalahan), satu salah = game over.
  const isKesalahan = modeAktif?.kunci === "kesalahan";
  const tanggalHariIni = new Date().toISOString().slice(0, 10);

  const sesi = useSesiTekaTeki({
    sumber,
    ratingMin: rentang.ratingMin, ratingMax: rentang.ratingMax, tema: prefs.tema,
    progresif: rentang.progresif,
    lompatCepat: prefs.lompatCepat,
    catatWaktu: prefs.catatWaktu,
    modeKilat: isKilat,
    modeBertahan: isBertahan,
    modeRentetan: isRentetan,
    modeHarian: isHarian,
    modeKesalahan: isKesalahan,
    tanggalHarian: isHarian ? tanggalHariIni : "",
    ratingPemain: rating.rating.rating,
  });
  const pilihanSumber = useMemo(() => [
    { id: "skakmat", label: t("tekaTeki.sumber.skakmat") },
    { id: "video", label: t("tekaTeki.sumber.video") },
    { id: "harian", label: t("tekaTeki.sumber.harian") },
  ], [t]);

  const jejak = useMemo(
    () => buatJejak(sesi.soal, sesi.indeks, sesi.langkahNyata),
    [sesi.soal, sesi.indeks, sesi.langkahNyata],
  );
  /*
   * Rating hanya dicatat SEKALI untuk tiap soal: begitu soal dinilai (benar atau
   * salah), hasilnya menggeser rating; soal baru mengosongkan penanda ini.
   * Penjaga `soalTercatat` memakai id soal, bukan status, supaya meninjau
   * riwayat atau memutar solusi tidak menghitung soal yang sama dua kali.
   */
  const soalTercatat = useRef(null);
  useEffect(() => {
    const soal = sesi.soal;
    if (!soal || sesi.status === STATUS_SOAL.BELUM) return;
    if (soalTercatat.current === soal.id) return;
    soalTercatat.current = soal.id;
    rating.catatHasil(soal, sesi.status === STATUS_SOAL.BENAR);
    // `rating` sengaja tidak jadi dependensi: objeknya berubah tiap render,
    // sedangkan yang menentukan pencatatan hanya soal dan statusnya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesi.soal?.id, sesi.status]);
  // Soal baru membuka kembali pencatatan dan menyembunyikan selisih lama.
  useEffect(() => {
    rating.lupakanDelta();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesi.soal?.id]);
  const lastIndex = Math.max(0, jejak.length - 1);
  // Setiap soal/jalur maju kembali ke tampilan live.
  useEffect(() => { setTinjau(null); }, [sesi.soal, sesi.indeks]);

  const tampilIndex = tinjau === null ? lastIndex : Math.min(tinjau, lastIndex);
  const meninjau = tinjau !== null && tampilIndex < lastIndex;
  const fenTampil = meninjau ? (jejak[tampilIndex]?.fen ?? sesi.fen) : sesi.fen;
  // Selama sumber dimuat papan wajib terkunci: soal sumber lama sudah
  // dibersihkan, tetapi papan tidak boleh menerima langkah sampai soal baru ada.
  // `balasanBerjalan` mengunci papan selama luncuran pemain→balasan berlangsung,
  // supaya langkah berikutnya tidak menimpa rangkaian animasi yang belum selesai.
  const terkunci = meninjau || sesi.memuat || !sesi.soal || !sesi.belumSelesai
    || sesi.solusiBerjalan || sesi.balasanBerjalan;
  // Langkah yang menghasilkan posisi tampil → sorotan + asal luncuran. Diambil
  // dari jejak yang sama dengan daftar langkah dan FEN tampil, jadi sorotan
  // selalu cocok dengan papan — termasuk saat pemain menang lewat jalur
  // alternatif (solusi soal menyebut langkah lain) dan saat meninjau riwayat.
  const entriTampil = jejak[tampilIndex];
  const langkahAkhir = entriTampil?.from ? { from: entriTampil.from, to: entriTampil.to } : null;

  function navigasi(arah) {
    let baru;
    if (arah === "awal") baru = 0;
    else if (arah === "sebelum") baru = Math.max(0, tampilIndex - 1);
    else if (arah === "berikut") baru = Math.min(lastIndex, tampilIndex + 1);
    else baru = lastIndex;
    setTinjau(baru >= lastIndex ? null : baru);
  }

  const pesan = sesi.pesan ? t(`tekaTeki.pesan.${sesi.pesan}`) : "";
  const statusNada = sesi.pesan === "salah" ? "text-lossRed" : sesi.pesan ? "text-winGreen" : "text-foreground";
  const giliran = sesi.soal?.pihak === "w" ? t("tekaTeki.panel.giliranPutih") : t("tekaTeki.panel.giliranHitam");

  return (
    <PanelLayar>
      {/* Nama fitur sudah menjadi label tab di bilah atas; kepala penjelasan
          tidak diulang di dalam layar. Judul tetap ada untuk pembaca layar. */}
      <h1 className="sr-only">{t("tekaTeki.judul")}</h1>
      {/* -mr meniadakan bantalan kanan PanelLayar, sama seperti layar
          Pengaturan, supaya tepi scroll menempel di tepi panel. Gutter cukup
          ada pada panel kanan — kontainer luar tidak perlu menyisihkan ruang. */}
      <div className="-mr-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto sm:-mr-5 lg:flex-row lg:overflow-hidden">
        <div ref={wadahPapan} className="flex min-h-[260px] shrink-0 items-start justify-center lg:min-h-0 lg:flex-1">
          <PapanTekaTeki
            fen={fenTampil}
            pihak={sesi.soal?.pihak ?? "w"}
            ukuran={ukuran}
            onLangkah={sesi.mainkan}
            petunjuk={sesi.petunjuk}
            langkahAkhir={langkahAkhir}
            terkunci={terkunci}
          />
        </div>
        <div className="flex min-h-0 w-full flex-col gap-2.5 overflow-y-auto [scrollbar-gutter:stable] lg:min-w-[340px] lg:flex-1">
          {sesi.memuat ? <p className="text-[13px] text-foregroundGrey">{t("tekaTeki.status.memuat")}</p> : null}
          {!sesi.memuat && !sesi.soal ? (
            <p className="text-[13px] text-foregroundGrey">{t(`tekaTeki.status.${sesi.pesan === "gagal" ? "gagal" : "kosong"}`)}</p>
          ) : null}
          <PanelTekaTeki
            t={t}
            sesi={sesi}
            sumber={sumber}
            onSumber={setSumber}
            prefs={prefs}
            rating={rating}
            // Hanya mode yang menentukan rentangnya sendiri yang diberi
            // keterangan; mode biasa cukup memakai pengaturan pemain.
            modeInfo={rentang.dariMode ? rentang : null}
            bukaPengaturan={bukaPengaturan}
            onTogglePengaturan={() => setBukaPengaturan((b) => !b)}
            pilihanSumber={pilihanSumber}
            onAnalisa={() => onAnalisa?.(pgnDariSoal(sesi.soal))}
          />
          {/* Kotak status: pesan latihan + id soal */}
          <div className="flex h-[52px] shrink-0 items-center justify-between gap-2 rounded-borderRoundness border border-border bg-backgroundBoxDarker px-3.5 text-[12.5px]">
            <span aria-live="polite" className={`truncate font-medium ${statusNada}`}>{pesan || (sesi.soal ? giliran : "")}</span>
            <span className="shrink-0 font-mono text-[11px] text-foregroundGrey">{sesi.soal?.id ?? ""}</span>
          </div>
          <RiwayatLangkah
            t={t}
            jejak={jejak}
            tinjau={tampilIndex}
            onTinjau={(i) => setTinjau(i >= lastIndex ? null : i)}
            onNavigasi={navigasi}
          />
        </div>
      </div>
    </PanelLayar>
  );
}
