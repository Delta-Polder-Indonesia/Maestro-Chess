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
import useRatingTekaTeki from "./logika/useRatingTekaTeki.js";
import { rentangEfektif } from "./logika/modeLatihan.js";
import { cariMode } from "./logika/modeTekaTeki.js";
import { bacaAttempts, catatAttempt, seenIds } from "./logika/riwayatRating.js";
import { STATUS_SOAL } from "../../modul/tekaTeki/index.js";
import useUkuranPapan from "./logika/useUkuranPapan.js";
import pgnDariSoal from "./logika/pgnDariSoal.js";
import buatJejak from "./logika/jejakLangkah.js";
import PapanTekaTeki from "./komponen/papanTekaTeki.jsx";
import PanelTekaTeki from "./komponen/panelTekaTeki.jsx";
import RiwayatLangkah from "./komponen/riwayatLangkah.jsx";

/** Ikon status: centang, silang, raja, atau spinner — satu gaya goresan. */
function IkonStatus({ nama }) {
  const bingkai = "h-6 w-6 shrink-0";
  if (nama === "check") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${bingkai} text-winGreen`} aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="m8 12 2.7 2.7L16 9.5" />
      </svg>
    );
  }
  if (nama === "cross") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${bingkai} text-lossRed`} aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" />
      </svg>
    );
  }
  if (nama === "spinner") {
    return <span className={`${bingkai} animate-spin rounded-full border-2 border-border border-t-foregroundGrey`} aria-hidden="true" />;
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={`${bingkai} text-foregroundGrey`} aria-hidden="true">
      <path d="M5 18h14M7 18v-4h10v4M9 14V8l3-3 3 3v6M9.5 9.5h5" />
    </svg>
  );
}

/**
 * Panel khusus "Soal Rating", mengikuti Rated puzzles (`open-chess-main`):
 * rating pemain + delta di header, satu blok status yang jelas, metadata soal,
 * riwayat ringkas, dan tombol yang berubah sesuai tahap (Petunjuk/Lihat
 * solusi saat bermain; Soal berikutnya/Ulangi/Analisa saat selesai).
 *
 * Panel ini sengaja berbeda dari `PanelTekaTeki` yang dipakai lima mode lain —
 * justru itu yang membuat mode rating mudah dikenali, bukan panel generik yang
 * sama persis untuk semua latihan.
 */
function PanelSoalRating({ t, sesi, rating, attempts, onAnalisa, onSertakanSeen, bisaSertakanSeen }) {
  const {
    soal, status, belumSelesai, dibantu, pesan, memuat, solusiBerjalan,
    pembukaBerjalan, salahSementara, indeks,
  } = sesi;
  // Tombol akhir (Next/Retry/Analyze) hanya muncul setelah soal benar-benar
  // tuntas. Salah langkah pada Rated puzzles bersifat sementara: bidak kembali
  // ke posisi semula dan pemain boleh mencoba lagi, jadi belum "selesai".
  const selesai = !!soal && !belumSelesai;
  const delta = rating.deltaTerakhir;
  const giliran = soal?.pihak === "b" ? t("tekaTeki.panel.giliranHitam") : t("tekaTeki.panel.giliranPutih");

  let statusJudul = t("tekaTeki.rating.status.giliran");
  let statusDetail = t("tekaTeki.rating.status.cari");
  let statusIkon = "raja";
  if (memuat) {
    statusJudul = t("tekaTeki.status.memuat");
    statusDetail = "";
    statusIkon = "spinner";
  } else if (solusiBerjalan) {
    statusJudul = t("tekaTeki.pesan.solusi");
    statusDetail = "";
  } else if (!soal) {
    statusJudul = t(`tekaTeki.status.${pesan === "gagal" ? "gagal" : "kosong"}`);
    statusDetail = "";
    statusIkon = "cross";
  } else if (status === STATUS_SOAL.BENAR) {
    statusJudul = !belumSelesai ? t("tekaTeki.rating.status.selesai") : t("tekaTeki.rating.status.benar");
    statusDetail = !belumSelesai ? t("tekaTeki.rating.status.selesaiDetail") : giliran;
    statusIkon = "check";
  } else if (pembukaBerjalan) {
    statusJudul = t("tekaTeki.rating.status.menunggu");
    statusDetail = t("tekaTeki.rating.status.menungguDetail");
  } else if (status === STATUS_SOAL.SALAH && dibantu) {
    statusJudul = t("tekaTeki.rating.status.terbantu");
    statusDetail = t("tekaTeki.rating.status.terbantuDetail");
    statusIkon = "cross";
  } else if (status === STATUS_SOAL.SALAH && salahSementara) {
    statusJudul = t("tekaTeki.rating.status.salah");
    statusDetail = t("tekaTeki.pesan.salah");
    statusIkon = "cross";
  } else if (status === STATUS_SOAL.SALAH) {
    // Riwayat tetap salah, tetapi bidak sudah kembali: panel membuka giliran
    // lagi seperti `status: 'playing'` pada usePuzzle.ts. Pesan "coba lagi"
    // hanya berlaku sebelum langkah benar pertama — setelah itu jalur sudah
    // maju dan pesannya kembali menjadi "temukan langkah terbaik".
    const sebelumLangkah = indeks <= (soal?.pembuka ? 1 : 0);
    statusJudul = t("tekaTeki.rating.status.giliran");
    statusDetail = sebelumLangkah ? t("tekaTeki.rating.status.cobaLagi") : t("tekaTeki.rating.status.cari");
  }

  const tombolSekunder =
    "h-9 rounded-borderRoundness border border-border bg-backgroundDropdown text-[13px] font-medium text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex shrink-0 flex-col gap-3.5 rounded-borderRoundness border border-border bg-backgroundBoxDarker p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-foreground">{t("tekaTeki.rating.judul")}</p>
          <p className="mt-0.5 text-[11px] leading-4 text-foregroundGrey">{t("tekaTeki.rating.keterangan")}</p>
        </div>
        <div className="flex shrink-0 items-baseline gap-1.5 rounded-full border border-border bg-backgroundBox px-2.5 py-1" aria-label={t("tekaTeki.panel.ratingPemain")}>
          <span className="font-mono text-[15px] font-semibold tabular-nums text-foreground">{rating.rating.rating}</span>
          {delta ? (
            <span aria-live="polite" className={`font-mono text-[11px] font-semibold tabular-nums ${delta > 0 ? "text-winGreen" : "text-lossRed"}`}>
              {delta > 0 ? "+" : "\u2212"}{Math.abs(delta)}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex min-h-[76px] items-center gap-3 rounded-[5px] border border-border bg-backgroundBox px-3.5 py-3">
        <IkonStatus nama={statusIkon} />
        <div className="min-w-0">
          <p aria-live="polite" className="text-[13px] font-semibold text-foreground">{statusJudul}</p>
          {statusDetail ? <p className="mt-0.5 text-[11px] leading-4 text-foregroundGrey">{statusDetail}</p> : null}
        </div>
      </div>

      {soal ? (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-foregroundGrey">
          <span>{t("tekaTeki.rating.ratingSoal")}: <span className="font-mono text-foreground">{soal.rating ?? "\u2014"}</span></span>
          {soal.tema?.length ? <span className="truncate">{"\u00b7"} {soal.tema.slice(0, 4).join(" \u00b7 ")}</span> : null}
        </p>
      ) : null}

      {!soal && !memuat ? (
        <div className="flex flex-col gap-2 rounded-[5px] border border-border bg-backgroundBox px-3 py-3">
          <button type="button" onClick={sesi.soalBaru} className={tombolSekunder}>{t("tekaTeki.panel.soalBaru")}</button>
          {bisaSertakanSeen ? (
            <button type="button" onClick={onSertakanSeen} className="h-9 rounded-borderRoundness border border-border bg-backgroundBox text-[12px] text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground">
              {t("tekaTeki.rating.sertakanSeen")}
            </button>
          ) : null}
        </div>
      ) : null}

      {attempts.length ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-[11px] font-medium text-foregroundGrey">{t("tekaTeki.rating.riwayat")}</p>
          {attempts.slice(0, 4).map((entri) => (
            <div key={entri.id} className="flex items-center justify-between gap-2 rounded-[5px] border border-border bg-backgroundBox px-2.5 py-1.5 text-[11px]">
              <span className={`font-medium ${entri.terbantu ? "text-foregroundGrey" : entri.benar ? "text-winGreen" : "text-lossRed"}`}>
                {entri.terbantu ? "?" : entri.benar ? "\u2713" : "\u2715"} {entri.rating ?? "\u2014"}
              </span>
              <span className="font-mono tabular-nums text-foregroundGrey">{entri.ratingAfter ?? "\u2014"}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="border-t border-border" />

      {soal && selesai ? (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={sesi.soalBaru}
            className="h-10 rounded-borderRoundness border border-border bg-backgroundBoxBoxHighlighted font-bold text-black transition-colors hover:bg-backgroundBoxBoxHighlightedHover"
          >
            {t("tekaTeki.rating.soalBerikutnya")}
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={sesi.ulangSoal} className={tombolSekunder}>{t("tekaTeki.panel.ulangSoal")}</button>
            <button type="button" onClick={onAnalisa} className={tombolSekunder}>{t("tekaTeki.panel.analisaPosisi")}</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={sesi.ambilPetunjuk} disabled={!soal || !belumSelesai || solusiBerjalan} className={tombolSekunder}>{t("tekaTeki.panel.petunjuk")}</button>
          <button type="button" onClick={sesi.lihatSolusi} disabled={!soal || solusiBerjalan} className={tombolSekunder}>{t("tekaTeki.panel.lihatSolusi")}</button>
        </div>
      )}
    </div>
  );
}

export default function TekaTeki({ onAnalisa }) {
  const { t } = useI18n();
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
  // Mode rating memakai sumber ber-rating yang ditetapkan mode. Ini menutup
  // celah lama: pemilih sumber umum bisa memindahkannya ke "harian" yang tanpa
  // rating, sehingga rating diam tanpa penjelasan.
  const sumberEfektif = isRating ? (modeAktif?.sumber || "skakmat") : sumber;
  // Id yang sudah pernah dijawab tidak dipilih lagi, kecuali pemain memilih
  // tombol "sertakan soal lama" pada keadaan kosong.
  const terpakaiTambahan = useMemo(
    () => (isRating && !sertakanSeen ? seenIds(attempts) : []),
    [isRating, sertakanSeen, attempts],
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
  // Pre-game Rush: layar pemilihan durasi sebelum memulai latihan Kilat.
  const [preGameRush, setPreGameRush] = useState(isKilat);
  const [durasiRush, setDurasiRush] = useState(3);

  const mulaiRush = useCallback(() => {
    setPreGameRush(false);
  }, []);

  const sesi = useSesiTekaTeki({
    sumber: sumberEfektif,
    terpakaiTambahan,
    kunciMuat,
    // Jendela rating melebar bertahap bila tidak ada soal pas; soal lama tetap
    // dilewati di setiap tahap perluasan.
    perluasRating: isRating,
    ratingMin: rentang.ratingMin, ratingMax: rentang.ratingMax, tema: prefs.tema,
    progresif: rentang.progresif,
    lompatCepat: prefs.lompatCepat,
    catatWaktu: prefs.catatWaktu,
    modeKilat: isKilat,
    modeBertahan: isBertahan,
    modeRentetan: isRentetan,
    modeHarian: isHarian,
    modeKesalahan: isKesalahan,
    modeRating: isRating,
    tanggalHarian: isHarian ? tanggalHariIni : "",
    ratingPemain: rating.rating.rating,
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
      }));
    }
    // Objek `rating`/`sesi` berubah tiap render, jadi yang dipakai sebagai
    // dependensi hanya field penentu hasil — bukan objeknya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesi.soal?.id, sesi.status, sesi.belumSelesai, sesi.pernahSalah, sesi.dibantu, isRating]);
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
        {isKilat && preGameRush ? (
          <div className="flex min-h-0 flex-1 flex-col bg-[#262421] text-gray-200 font-sans select-none">
            <header className="flex shrink-0 flex-row items-center justify-center gap-5 sm:gap-7 mb-8 sm:mb-12 px-6 sm:px-10">
              <div className="flex-shrink-0 w-16 h-16 sm:w-24 sm:h-24 flex items-center justify-center">
                <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-lg" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 34L32 48L54 34V40L32 54L10 40V34Z" fill="#B84B14"/>
                  <path d="M32 48L54 34V40L32 54V48Z" fill="#9A3B0C"/>
                  <path d="M32 16L54 30L32 44L10 30L32 16Z" fill="#F27927"/>
                  <ellipse cx="21" cy="37" rx="4.5" ry="3" transform="rotate(32 21 37)" fill="#262421"/>
                  <ellipse cx="44" cy="22" rx="4.5" ry="3.2" transform="rotate(32 44 22)" fill="#FF9442"/>
                  <path d="M39.8 22.8C40.5 24.5 43.2 25.6 45.8 25.1C47.2 24.8 48.2 23.8 48.2 22.6V24.5C48.2 26.2 46.2 27.5 43.8 27.3C41.5 27.1 39.8 25.7 39.8 24V22.8Z" fill="#C95618"/>
                  <ellipse cx="21" cy="21.5" rx="4.5" ry="3.2" transform="rotate(-32 21 21.5)" fill="#FF9442"/>
                  <path d="M16.8 22.2C17.2 24.1 19.5 25.3 22.1 24.9C23.8 24.6 25.1 23.6 25.2 22.3V24.2C25.2 25.9 23.2 27.2 20.8 27C18.5 26.8 16.8 25.4 16.8 23.7V22.2Z" fill="#C95618"/>
                  <path d="M11 30L32 16.8L53 30" stroke="#FFA159" strokeWidth={1} strokeOpacity={0.6}/>
                </svg>
              </div>
              <div className="flex flex-col">
                <div className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
                  {t("tekaTeki.rush.judul")}
                </div>
                <p className="text-base sm:text-xl text-[#9e9b95] mt-1.5 sm:mt-2 leading-snug">
                  {t("tekaTeki.rush.tagline")}
                </p>
              </div>
            </header>
            <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
              <div className="w-full max-w-3xl mx-auto">
                <section className="mb-8 sm:mb-12">
                  <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.1em] text-[#9e9b95] mb-4 sm:mb-5">
                    {t("tekaTeki.rush.durasiLabel")}
                  </h2>
                  <div className="grid grid-cols-2 gap-4 sm:gap-7" role="radiogroup" aria-label={t("tekaTeki.rush.durasiLabel")}>
                    {[3, 5].map((menit) => {
                      const aktif = durasiRush === menit;
                      const kelasDasar = "cursor-pointer rounded-xl border-2 px-6 py-8 sm:py-12 flex flex-col items-center justify-center transition-colors duration-150";
                      const kelas = aktif
                        ? kelasDasar + " border-[#81b64c] bg-[#2e3229] text-[#81b64c]"
                        : kelasDasar + " border-[#3c3a36] bg-[#302e2b] text-white hover:border-[#4d4b46] hover:bg-[#363430]";
                      const kelasAngka = aktif
                        ? "text-4xl sm:text-6xl font-extrabold leading-none mb-2 sm:mb-3 text-[#81b64c]"
                        : "text-4xl sm:text-6xl font-extrabold leading-none mb-2 sm:mb-3 text-white";
                      return (
                        <label key={menit} className={kelas}>
                          <input
                            type="radio"
                            name="durasiRush"
                            value={menit}
                            checked={aktif}
                            onChange={() => setDurasiRush(menit)}
                            className="sr-only"
                          />
                          <span className={kelasAngka}>
                            {menit}
                          </span>
                          <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#9e9b95]">
                            {t("tekaTeki.rush.menitSingkat")}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </section>
                <button
                  type="button"
                  onClick={mulaiRush}
                  className="w-full py-5 sm:py-6 px-8 rounded-xl font-extrabold text-lg sm:text-2xl tracking-[0.05em] uppercase bg-[#81b64c] text-[#1e1c18] shadow-[0_6px_0_#5d8734] transition-all duration-120 ease-in hover:bg-[#8ec456] active:translate-y-[3px] active:shadow-[0_3px_0_#5d8734] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#81b64c]/60 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t("tekaTeki.rush.mulai")}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div ref={wadahPapan} className="flex min-h-[260px] shrink-0 items-start justify-center lg:min-h-0 lg:flex-1">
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
                </>
              )}
            </div>
          </>
        )}
      </div>
    </PanelLayar>
  );
}
