/**
 * Layar Teka-teki — tata letak seperti puzzle En Croissant: papan di kiri,
 * panel latihan di kanan atas, lalu kotak status + daftar langkah dengan
 * navigasi << < > >> di kanan bawah. Pada layar sempit semuanya menumpuk.
 *
 * Preferensi latihan adalah milik fitur ini (bukan pengaturan umum aplikasi):
 * dibaca/disunting di dalam layar lewat tombol gigi pada panel. Warna papan /
 * set bidak / tampilan tetap di Pengaturan umum.
 */
import useSuaraGameSiap from "../../lib/useSuaraGameSiap.js";
import { PanelLayar } from "../../components/ui/index.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import useSesiTekaTeki from "./logika/useSesiTekaTeki.js";
import { bunyikanLangkahOtomatis, bunyikanLangkahPemain } from "./logika/suaraOtomatis.js";
import usePreferensiTekaTeki from "./logika/usePreferensiTekaTeki.js";
import useRatingTekaTeki from "./rating/useRatingTekaTeki.js";
import { rentangEfektif } from "./logika/modeLatihan.js";
import { cariMode } from "./logika/modeTekaTeki.js";
import { tanggalKalenderLokal } from "./harian/modeHarian.js";
import { bacaAttempts, catatAttempt, seenIds } from "./rating/riwayatRating.js";
import { STATUS_SOAL } from "../../modul/tekaTeki/index.js";
import useUkuranPapan from "./logika/useUkuranPapan.js";
import pgnDariSoal from "./logika/pgnDariSoal.js";
import buatJejak from "./logika/jejakLangkah.js";
import PapanTekaTeki from "./papan/papanTekaTeki.jsx";
import PanelTekaTeki from "./komponen/panelTekaTeki.jsx";
import PanelSoalRating from "./rating/PanelSoalRating.jsx";
import RiwayatLangkah from "./komponen/riwayatLangkah.jsx";
import KesalahanKosong from "./kesalahan/KesalahanKosong.jsx";
import LayarPraRush from "./kilat/layarPraRush.jsx";

export default function TekaTeki({ onAnalisa, modeAwal, onMode }) {
  const { t, bahasa: locale } = useI18n();
  const prefs = usePreferensiTekaTeki();
  const rating = useRatingTekaTeki();
  const [sumber, setSumber] = useState("skakmat");
  const [bukaPengaturan, setBukaPengaturan] = useState(false);
  // Riwayat hasil Soal Rating: anti-ulang lintas sesi + tampilan ringkas.
  const [attempts, setAttempts] = useState(() => bacaAttempts());
  const [sertakanSeen, setSertakanSeen] = useState(false);
  const [kunciMuat, setKunciMuat] = useState(0);
  // Indeks jejak yang sedang ditinjau; null = posisi live (langkah terakhir).
  const [tinjau, setTinjau] = useState(null);
  const wadahPapan = useRef(null);

  /*
   * Mode yang dipilih di beranda Papan menentukan rentang soal. Mode "Soal
   * Rating" memakai jendela di sekitar rating pemain — itulah yang membuat
   * latihan ini berguna untuk rating: soal yang jauh lebih mudah atau jauh
   * lebih sulit tidak memberi informasi apa pun. Mode lain memakai rentang
   * tersimpan, dan pengaturan di dalam layar tetap bisa menimpanya (pemain
   * tidak terkunci pada pintu masuk yang dipilihnya).
   */
  const modeEfektif = modeAwal ?? prefs.mode;
  const modeAktif = useMemo(() => cariMode(modeEfektif) ?? null, [modeEfektif]);
  const rentang = useMemo(
    () => rentangEfektif({ mode: modeAktif, ratingPemain: rating.rating.rating, prefs }),
    [modeAktif, rating.rating.rating, prefs],
  );
  const isRating = modeAktif?.kunci === "rating";
  // Mode Kilat (Rush): 3 pukulan, skor = jawaban benar, skor terbaik tersimpan.
  // Sumbernya sama dengan Soal Rating — satu-satunya berkas berkonvensi "lawan
  // membuka" — sehingga bidak lawan bergerak lebih dulu saat soal dibuka.
  const isKilat = modeAktif?.kunci === "kilat";
  // Mode Bertahan (Survival): target rating 600 + n×70, 3 nyawa, tanpa waktu.
  // Bertahan masuk lewat pintu Rush, bukan kartu beranda sendiri.
  const isBertahan = modeAktif?.kunci === "bertahan";
  // Mode yang menetapkan sumbernya sendiri tidak boleh berpindah sumber: pemilih
  // sumber umum bisa memindahkannya ke "harian" yang tanpa rating (rating diam
  // tanpa penjelasan) dan tanpa pembuka lawan.
  // Mode selain Review menetapkan sumbernya sendiri (rating, harian, …);
  // Review tetap memakai pemilih sumber di panel.
  const sumberEfektif = modeAktif?.sumber && modeAktif.kunci !== "review" ? modeAktif.sumber : sumber;
  // Id yang sudah pernah dijawab tidak dipilih lagi, kecuali pemain memilih
  // tombol "sertakan soal lama" pada keadaan kosong.
  const terpakaiTambahan = useMemo(
    () => (isRating && !sertakanSeen ? seenIds(attempts) : []),
    [isRating, sertakanSeen, attempts],
  );
  // Mode Rentetan (Streak): target max(600, rating−300)+n×30, satu salah = game over.
  const isRentetan = modeAktif?.kunci === "rentetan";
  // Mode Harian (Daily): satu soal per hari berdasarkan tanggal kalender.
  const isHarian = modeAktif?.kunci === "harian";
  // Mode Kesalahan (My Mistakes): posisi 2 ply sebelum kesalahan lama, cari
  // langkah terbaik (bukan ulangi kesalahan), satu salah = game over.
  const isKesalahan = modeAktif?.kunci === "kesalahan";
  const tanggalHariIni = tanggalKalenderLokal();
  // Pintu masuk Rush: pemilihan 3 menit / 5 menit / Bertahan sebelum mulai.
  // Transisi di dalam keluarga Rush (3m ↔ 5m ↔ Bertahan saat klik Mulai) tidak
  // boleh membuka ulang layar pra-Rush pada klik pertama.
  const dalamKeluargaRush = isKilat || isBertahan;
  const [preGameRush, setPreGameRush] = useState(dalamKeluargaRush);
  const ukuran = useUkuranPapan(wadahPapan, !preGameRush, 0);
  const [pilihanRush, setPilihanRush] = useState(isBertahan ? "bertahan" : prefs.durasiKilat);
  // Durasi Rush adalah preferensi fitur (`puzzleRushDurasi`), bukan state layar,
  // supaya pilihan 3/5 menit bertahan saat layar dibuka lagi.
  const durasiRush = prefs.durasiKilat;

  useEffect(() => {
    setPreGameRush(dalamKeluargaRush);
  }, [dalamKeluargaRush]);

  useEffect(() => {
    if (preGameRush) {
      setPilihanRush(isBertahan ? "bertahan" : prefs.durasiKilat);
    }
  }, [preGameRush, isBertahan, prefs.durasiKilat]);

  useEffect(() => {
    setTinjau(null);
    setBukaPengaturan(false);
  }, [modeEfektif]);

  /*
   * Mengganti mode berarti mengganti identitas tab, bukan sekadar preferensi
   * tampilan: beri tahu pemilik tab supaya judul tab mengikuti mode baru.
   * Preferensi global tetap ditulis sebagai nilai awal tab baru.
   */
  const gantiMode = useCallback((mode) => {
    if (onMode) onMode(mode);
    prefs.ubah("mode", mode);
  }, [onMode, prefs]);

  const mulaiRush = useCallback(() => {
    if (pilihanRush === "bertahan") {
      setPreGameRush(false);
      gantiMode("bertahan");
      setKunciMuat((n) => n + 1);
      return;
    }
    prefs.ubah("durasiKilat", pilihanRush);
    gantiMode("kilat");
    setPreGameRush(false);
    setKunciMuat((n) => n + 1);
  }, [pilihanRush, prefs, gantiMode]);

  const sesi = useSesiTekaTeki({
    onLangkahOtomatis: bunyikanLangkahOtomatis,
    onLangkahPemain: bunyikanLangkahPemain,
    sumber: sumberEfektif,
    terpakaiTambahan,
    kunciMuat,
    // Jendela rating di sekitar ratingPemain dipakai Soal Rating dan Kilat;
    // Bertahan & Rentetan memakai pemilih berbasis targetRating progresifnya.
    perluasRating: isRating || isKilat,
    ratingMin: rentang.ratingMin, ratingMax: rentang.ratingMax, tema: prefs.tema,
    progresif: rentang.progresif,
    lompatCepat: prefs.lompatCepat,
    catatWaktu: prefs.catatWaktu,
    durasiKilat: durasiRush,
    modeKilat: isKilat && !preGameRush,
    modeBertahan: isBertahan && !preGameRush,
    modeRentetan: isRentetan,
    modeHarian: isHarian,
    modeKesalahan: isKesalahan,
    modeRating: isRating,
    modeSesi: modeAktif?.kunci ?? "review",
    tanggalHarian: isHarian ? tanggalHariIni : "",
    ratingPemain: rating.rating.rating,
    // Soal yang sedang dikerjakan bertahan saat tab ditutup/dibuka ulang
    // untuk mode per-soal (Review, Soal Rating, Harian); mode antrean/run
    // (Kilat, Bertahan, Rentetan, Kesalahan) dan layar pra-Rush selalu memulai
    // run segar tanpa menimpa sesi aktif mode lain.
    pulihkanSesi: !preGameRush && !isKilat && !isBertahan && !isRentetan && !isKesalahan,
  });
  useSuaraGameSiap(`${modeEfektif}:${sumberEfektif}:${sesi.kunciSiap}`, sesi.kunciSiap != null && !sesi.memuat && !sesi.pembukaBerjalan && !preGameRush);

  const pilihanSumber = useMemo(() => [
    { id: "skakmat", label: t("tekaTeki.sumber.skakmat") },
    { id: "video", label: t("tekaTeki.sumber.video") },
    { id: "harian", label: t("tekaTeki.sumber.harian") },
  ], [t]);

  const jejak = useMemo(
    () => buatJejak(sesi.soal, sesi.indeks, sesi.langkahNyata, {
      pembukaDimainkan: sesi.pembukaSelesai,
    }),
    [sesi.soal, sesi.indeks, sesi.langkahNyata, sesi.pembukaSelesai],
  );
  /*
   * Rating Glicko-2 hanya boleh bergerak di mode "Soal Rating" (`isRating`),
   * tercatat SEKALI per soal setelah jalur tuntas, dan diam bila pemain memakai
   * bantuan (petunjuk / lihat solusi). Mode non-rating (Review, Kilat, Bertahan,
   * Rentetan, Harian, Kesalahan) terisolasi penuh dari mutasi rating pemain.
   */
  const soalTercatat = useRef(null);
  const ratingRef = useRef(rating);
  ratingRef.current = rating;
  // Cermin riwayat permanen. Mode rating memakainya sebagai sumber kebenaran:
  // layar yang dibuka ulang tidak boleh menggeser rating untuk soal lama.
  const attemptsRef = useRef(attempts);
  attemptsRef.current = attempts;
  useEffect(() => {
    if (!isRating) return;
    const soal = sesi.soal;
    if (!soal || sesi.status === STATUS_SOAL.BELUM || sesi.belumSelesai) return;
    if (soalTercatat.current === soal.id || attemptsRef.current.some((entri) => entri.id === soal.id)) return;
    soalTercatat.current = soal.id;
    // `pernahSalah` menggantikan failed=true pada usePuzzle.ts: menyelesaikan
    // jalur setelah satu kesalahan tetap dinilai gagal untuk rating.
    const gagal = sesi.pernahSalah || sesi.dibantu;
    const benar = sesi.status === STATUS_SOAL.BENAR && !gagal;
    const sebelum = ratingRef.current.rating.rating;
    // Petunjuk / lihat solusi menandai soal terbantu dan rating tidak bergerak.
    // Kesalahan biasa TETAP berating: bila pemain salah lalu menuntaskan jalur,
    // hasilnya gagal dan rating turun (paritas failed=true pada Rated puzzles).
    const terhitung = !sesi.dibantu;
    const delta = terhitung ? ratingRef.current.catatHasil(soal, benar) : 0;
    setAttempts((lama) => catatAttempt(lama, {
      id: soal.id,
      rating: soal.rating ?? null,
      benar: terhitung ? benar : false,
      terbantu: !terhitung,
      ratingAfter: terhitung ? sebelum + (delta || 0) : sebelum,
      waktu: sesi.waktu,
      waktuTanda: Date.now(),
      // Momen langkah salah dipakai mode Kesalahan sebagai sumber entri.
      momen: sesi.cobaanSalah ?? null,
    }));
  }, [
    isRating,
    sesi.soal,
    sesi.status,
    sesi.belumSelesai,
    sesi.pernahSalah,
    sesi.dibantu,
    sesi.cobaanSalah,
    sesi.waktu,
  ]);
  // Soal baru menyembunyikan selisih lama.
  useEffect(() => {
    ratingRef.current.lupakanDelta();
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
  // Asal luncuran papan: langkah salah yang sedang ditampilkan (lalu dikembalikan)
  // lebih tepat daripada sorotan langkah terakhir. Sorotan petak tetap memakai
  // `langkahAkhir`, jadi setelah snapback tidak ada petak salah yang tersisa.
  const langkahLuncur = sesi.langkahSalah ?? langkahAkhir;

  function navigasi(arah) {
    let baru;
    if (arah === "awal") baru = 0;
    else if (arah === "sebelum") baru = Math.max(0, tampilIndex - 1);
    else if (arah === "berikut") baru = Math.min(lastIndex, tampilIndex + 1);
    else baru = lastIndex;
    setTinjau(baru >= lastIndex ? null : baru);
  }

  if (isKesalahan && sesi.kesalahan && sesi.kesalahan.daftar.length === 0 && !sesi.memuat) {
    return <PanelLayar kelasKonten="p-0"><KesalahanKosong t={t} onMulai={() => gantiMode("rating")} /></PanelLayar>;
  }

  return (
    <PanelLayar>
      {/* Nama fitur sudah menjadi label tab di bilah atas; kepala penjelasan
          tidak diulang di dalam layar. Judul tetap ada untuk pembaca layar. */}
      <h1 className="sr-only">{t("tekaTeki.judul")}</h1>
      {/* HP memakai satu area scroll; papan dan panel mengikuti lebar konten.
          Margin/gutter khusus panel dua kolom hanya berlaku di desktop. */}
      <div data-uji="teka-layout" className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto lg:-mr-5 lg:flex-row lg:overflow-hidden">
        {(isKilat || isBertahan) && preGameRush ? (
          <LayarPraRush
            t={t}
            pilihanRush={pilihanRush}
            onPilih={setPilihanRush}
            onMulai={mulaiRush}
          />
        ) : (
          <>
            <div ref={wadahPapan} data-uji="teka-wadah-papan" className="flex aspect-square w-full min-w-0 shrink-0 items-start justify-center lg:aspect-auto lg:min-h-0 lg:w-auto lg:flex-1">
              <PapanTekaTeki
                fen={fenTampil}
                pihak={sesi.soal?.pihak ?? "w"}
                ukuran={ukuran}
                onLangkah={sesi.mainkan}
                petunjuk={sesi.petunjuk}
                kesalahan={sesi.sorotSalah}
                sorotBenar={sesi.sorotBenar}
                langkahAkhir={langkahAkhir}
                langkahLuncur={langkahLuncur}
                terkunci={terkunci}
              />
            </div>
            <div data-uji="teka-panel" className="flex w-full min-w-0 shrink-0 flex-col gap-2.5 lg:min-h-0 lg:min-w-[340px] lg:flex-1 lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
              {isRating ? (
                <PanelSoalRating
                  t={t}
                  sesi={sesi}
                  rating={rating}
                  attempts={attempts}
                  bisaSertakanSeen={attempts.length > 0 && !sertakanSeen}
                  onSertakanSeen={() => {
                    setSertakanSeen(true);
                    setKunciMuat((n) => n + 1);
                  }}
                  onAnalisa={() => onAnalisa?.(pgnDariSoal(sesi.soal, {
                    langkahNyata: sesi.langkahNyata,
                    belumSelesai: sesi.belumSelesai,
                    status: sesi.status,
                  }))}
                />
              ) : (
                <>
                  {sesi.memuat ? (
                    <p role="status" aria-live="polite" className="text-[13px] text-foregroundGrey">
                      {t("tekaTeki.status.memuat")}
                    </p>
                  ) : null}
                  {!sesi.memuat && !sesi.soal ? (
                    <p role="status" aria-live="polite" className="text-[13px] text-foregroundGrey">
                      {t(`tekaTeki.status.${sesi.pesan === "gagal" ? "gagal" : "kosong"}`)}
                    </p>
                  ) : null}
                  <PanelTekaTeki
                    t={t}
                    locale={locale}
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
                    onAnalisa={() => onAnalisa?.(pgnDariSoal(sesi.soal, {
                      langkahNyata: sesi.langkahNyata,
                      belumSelesai: sesi.belumSelesai,
                      status: sesi.status,
                    }))}
                  />
                  {/* Bertahan, Rentetan, Harian, dan Kesalahan sengaja ringkas:
                      tanpa bilah status/riwayat/navigasi di bawah panel. */}
                  {!sesi.rush && !sesi.bertahan && !sesi.rentetan && !sesi.harian && !sesi.kesalahan ? (
                    <RiwayatLangkah
                      t={t}
                      jejak={jejak}
                      tinjau={tampilIndex}
                      onTinjau={(i) => setTinjau(i >= lastIndex ? null : i)}
                      onNavigasi={navigasi}
                    />
                  ) : null}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </PanelLayar>
  );
}
