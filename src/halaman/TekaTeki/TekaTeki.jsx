/**
 * Layar Teka-teki — tata letak seperti puzzle En Croissant: papan di kiri,
 * panel latihan di kanan atas, lalu kotak status + daftar langkah dengan
 * navigasi << < > >> di kanan bawah. Pada layar sempit semuanya menumpuk.
 *
 * Preferensi latihan adalah milik fitur ini (bukan pengaturan umum aplikasi):
 * dibaca/disunting di dalam layar lewat tombol gigi pada panel. Warna papan /
 * set bidak / tampilan tetap di Pengaturan umum.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import PanelLayar from "../Analisa/komponen/nav/PanelLayar.jsx";
import useSesiTekaTeki from "./logika/useSesiTekaTeki.js";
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
import LayarPraRush from "./kilat/layarPraRush.jsx";

export default function TekaTeki({ onAnalisa }) {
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
  const [preGameRush, setPreGameRush] = useState(isKilat || isBertahan);
  const [pilihanRush, setPilihanRush] = useState(isBertahan ? "bertahan" : prefs.durasiKilat);
  // Durasi Rush adalah preferensi fitur (`puzzleRushDurasi`), bukan state layar,
  // supaya pilihan 3/5 menit bertahan saat layar dibuka lagi.
  const durasiRush = prefs.durasiKilat;

  useEffect(() => {
    setPreGameRush(isKilat || isBertahan);
    setPilihanRush(isBertahan ? "bertahan" : prefs.durasiKilat);
  }, [isKilat, isBertahan, prefs.durasiKilat]);

  const mulaiRush = useCallback(() => {
    if (pilihanRush === "bertahan") {
      setPreGameRush(false);
      prefs.ubah("mode", "bertahan");
      setKunciMuat((n) => n + 1);
      return;
    }
    prefs.ubah("durasiKilat", pilihanRush);
    prefs.ubah("mode", "kilat");
    setPreGameRush(false);
    setKunciMuat((n) => n + 1);
  }, [pilihanRush, prefs]);

  const sesi = useSesiTekaTeki({
    sumber: sumberEfektif,
    terpakaiTambahan,
    kunciMuat,
    // Jendela rating melebar bertahap bila tidak ada soal pas; soal lama tetap
    // dilewati di setiap tahap perluasan. Kilat memakai kumpulan rating yang
    // sama (240 soal), jadi perluasan itu juga yang menjaganya tidak kosong.
    perluasRating: isRating || isKilat || isBertahan || isRentetan,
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
    // Soal yang sedang dikerjakan bertahan saat tab ditutup/dibuka ulang.
    pulihkanSesi: true,
  });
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
   * Rating hanya dicatat SEKALI untuk tiap soal, dan pada mode rating baru
   * setelah soal benar-benar tuntas (paritas `finish()` pada Rated puzzles).
   * Salah langkah hanya memutar bidak kembali: belum ada hasil rating sampai
   * pemain menuntaskan jalur atau memakai solusi. Penjaga `soalTercatat`
   * memakai id soal, bukan status, supaya meninjau riwayat atau memutar solusi
   * tidak menghitung soal yang sama dua kali.
   */
  const soalTercatat = useRef(null);
  // Cermin riwayat permanen. Mode rating memakainya sebagai sumber kebenaran:
  // layar yang dibuka ulang tidak boleh menggeser rating untuk soal lama.
  const attemptsRef = useRef(attempts);
  attemptsRef.current = attempts;
  useEffect(() => {
    const soal = sesi.soal;
    if (!soal || sesi.status === STATUS_SOAL.BELUM) return;
    // Rated puzzles merekam saat `finish`, bukan begitu langkah salah tampil.
    // Snapback mengembalikan bidak dan status ke giliran, jadi rating masih
    // menunggu: hanya jalur tuntas / solusi yang mengakhiri soal.
    if (isRating && sesi.belumSelesai) return;
    if (isRating) {
      if (attemptsRef.current.some((entri) => entri.id === soal.id)) return;
    } else if (soalTercatat.current === soal.id) return;
    soalTercatat.current = soal.id;
    // `pernahSalah` menggantikan failed=true pada usePuzzle.ts: menyelesaikan
    // jalur setelah satu kesalahan tetap dinilai gagal untuk rating.
    const gagal = isRating && (sesi.pernahSalah || sesi.dibantu);
    const benar = sesi.status === STATUS_SOAL.BENAR && !gagal;
    const sebelum = rating.rating.rating;
    // Petunjuk / lihat solusi menandai soal terbantu dan rating tidak bergerak.
    // Kesalahan biasa TETAP berating: bila pemain salah lalu menuntaskan jalur,
    // hasilnya gagal dan rating turun (paritas failed=true pada Rated puzzles).
    const terhitung = !isRating || !sesi.dibantu;
    const delta = terhitung ? rating.catatHasil(soal, benar) : 0;
    if (isRating) {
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
    }
    // Objek `rating`/`sesi` berubah tiap render, jadi yang dipakai sebagai
    // dependensi hanya field penentu hasil — bukan objeknya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesi.soal?.id, sesi.status, sesi.belumSelesai, sesi.pernahSalah, sesi.dibantu, sesi.cobaanSalah, isRating]);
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
        {(isKilat || isBertahan) && preGameRush ? (
          <LayarPraRush
            t={t}
            pilihanRush={pilihanRush}
            onPilih={setPilihanRush}
            onMulai={mulaiRush}
          />
        ) : (
          <>
            <div ref={wadahPapan} className="flex min-h-[260px] items-start justify-center lg:min-h-0 lg:flex-1">
              <PapanTekaTeki
                fen={fenTampil}
                pihak={sesi.soal?.pihak ?? "w"}
                ukuran={ukuran}
                onLangkah={sesi.mainkan}
                petunjuk={sesi.petunjuk}
                kesalahan={sesi.sorotSalah}
                sorotBenar={sesi.sorotBenar}
                langkahAkhir={langkahAkhir}
                terkunci={terkunci}
              />
            </div>
            <div className="flex min-h-0 w-full flex-col gap-2.5 overflow-y-auto [scrollbar-gutter:stable] lg:min-w-[340px] lg:flex-1">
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
                  onAnalisa={() => onAnalisa?.(pgnDariSoal(sesi.soal))}
                />
              ) : (
                <>
                  {sesi.memuat ? <p className="text-[13px] text-foregroundGrey">{t("tekaTeki.status.memuat")}</p> : null}
                  {!sesi.memuat && !sesi.soal ? (
                    <p className="text-[13px] text-foregroundGrey">{t(`tekaTeki.status.${sesi.pesan === "gagal" ? "gagal" : "kosong"}`)}</p>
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
                    onAnalisa={() => onAnalisa?.(pgnDariSoal(sesi.soal))}
                  />
                  {/* Bertahan, Rentetan, Harian, dan Kesalahan sengaja ringkas:
                      tanpa bilah status/riwayat/navigasi di bawah panel. */}
                  {!sesi.rush && !sesi.bertahan && !sesi.rentetan && !sesi.harian && !sesi.kesalahan ? (
                    <>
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
                    </>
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
