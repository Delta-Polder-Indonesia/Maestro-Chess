/*
 * Pemilih rentang tanggal panel "Tinjau partai Anda".
 *
 * Polanya mengikuti blok kalender rentang yang lazim dipakai: daftar preset
 * di kiri, kalender di kanan, dan ujung rentang ditandai "pin" — balok kecil
 * yang keluar dari sel awal/akhir — sehingga awal dan akhir rentang langsung
 * terbaca tanpa harus menebak warna latarnya.
 *
 * Komponen ini dikendalikan penuh dari luar: ia hanya melaporkan
 * `{ preset, dari, sampai }` lewat `onPilih`. Panel tetap pemilik state
 * karena nilai itu juga dipakai tombol "Muat partai" dan pencarian tersimpan.
 *
 * Tanggal tidak boleh melewati hari ini: arsip akun tidak pernah berisi
 * partai besok, dan `muatPartaiAkun` akan membuang permintaan kosong.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../../lib/i18n.jsx";
import {
  bagianTanggal,
  formatTanggal,
  geserBulan,
  hariIniUTC,
  labelHari,
  msDariKunci,
  namaBulan,
  namaHariPendek,
  PRESET_RENTANG,
  rentangPreset,
  susunGridBulan,
} from "./rentangTanggal.js";

const BARIS_GRID = 6;
const KOLOM_GRID = 7;
const SEHARI = 86400000;

/** Awal minggu mengikuti kebiasaan tiap bahasa: Senin (id), Minggu (en). */
function awalMingguUntuk(bahasa) {
  return bahasa === "en" ? 0 : 1;
}

function lokalUntuk(bahasa) {
  return bahasa === "en" ? "en-US" : "id-ID";
}

/** Posisi sebuah hari dalam rentang: "awal", "tengah", "akhir", "tunggal". */
function posisiDalamRentang(kunci, dari, sampai) {
  if (!dari) return null;
  if (!sampai || dari === sampai) return kunci === dari ? "tunggal" : null;
  if (kunci === dari) return "awal";
  if (kunci === sampai) return "akhir";
  return kunci > dari && kunci < sampai ? "tengah" : null;
}

/*
 * Kelas latar sel. Pin diwujudkan dengan `after:` pada SEL, bukan pada
 * tombolnya: tombol diposisikan (`relative z-10`) sehingga angkanya selalu
 * di atas balok pin, sementara sel awal diberi `z-20` agar baloknya tidak
 * tertutup latar sel tengah yang datang kemudian.
 */
const KELAS_POSISI = {
  tunggal: "z-20 rounded-md bg-backgroundBoxBoxHighlighted shadow-sm",
  awal: "z-20 rounded-l-md bg-backgroundBoxBoxHighlighted shadow-sm after:absolute after:inset-y-0 after:right-0 after:w-3 after:bg-backgroundBoxBoxHighlighted/25",
  akhir: "z-10 rounded-r-md bg-backgroundBoxBoxHighlighted shadow-sm after:absolute after:inset-y-0 after:left-0 after:w-3 after:bg-backgroundBoxBoxHighlighted/25",
  tengah: "z-0 bg-backgroundBoxBoxHighlighted/25",
};

const KELAS_ANGKA = {
  tunggal: "text-foregroundBlackDark",
  awal: "text-foregroundBlackDark",
  akhir: "text-foregroundBlackDark",
  tengah: "text-foreground",
};

export default function PemilihRentang({ preset, dari, sampai, onPilih }) {
  const { t, bahasa } = useI18n();
  const hariIni = hariIniUTC();
  const lokal = lokalUntuk(bahasa);
  const awalMinggu = awalMingguUntuk(bahasa);

  const jangkar = sampai || dari || hariIni;
  const [bulan, setBulan] = useState(() => {
    const { tahun, bulan: indeks } = bagianTanggal(jangkar);
    return { tahun, bulan: indeks };
  });
  const [fokus, setFokus] = useState(jangkar);
  const wadahRef = useRef(null);
  /*
   * Fokus tidak boleh dicuri saat panel baru dibuka: layar Akun sengaja
   * membawa fokus ke lapisannya sendiri (dan mengembalikannya saat ditutup).
   * Karena itu tombol hari hanya difokus bila pengguna memang sedang
   * memakai keyboard/klik di dalam kalender ini.
   */
  const paksaFokus = useRef(false);

  // Kalender mengikuti rentang yang sedang dipakai, termasuk saat panel
  // memuat ulang "pencarian tersimpan" atau menekan preset.
  useEffect(() => {
    const { tahun, bulan: indeks } = bagianTanggal(sampai || dari || hariIni);
    setBulan({ tahun, bulan: indeks });
    setFokus(sampai || dari || hariIni);
  }, [dari, sampai, hariIni]);

  // Roving tabindex: satu hari saja yang bisa difokus, lalu panah memindahkan
  // fokus ke tanggal lain tanpa harus memusing-mundurkan Tab.
  useEffect(() => {
    if (!fokus || !paksaFokus.current) return;
    paksaFokus.current = false;
    wadahRef.current?.querySelector(`button[data-tanggal="${fokus}"]`)?.focus();
  }, [fokus, bulan]);

  const sel = useMemo(
    () => susunGridBulan(bulan.tahun, bulan.bulan, awalMinggu),
    [bulan.tahun, bulan.bulan, awalMinggu],
  );
  const namaHari = useMemo(() => namaHariPendek(lokal, awalMinggu), [lokal, awalMinggu]);
  const pekan = useMemo(
    () =>
      Array.from({ length: BARIS_GRID }, (_, b) =>
        sel.slice(b * KOLOM_GRID, b * KOLOM_GRID + KOLOM_GRID),
      ),
    [sel],
  );

  function pilihPreset(nilai) {
    const rentang = rentangPreset(nilai, hariIni);
    if (!rentang) return;
    onPilih?.({ preset: nilai, ...rentang });
  }

  function pilihHari(kunci) {
    if (kunci > hariIni) return;
    // Belum ada awal, atau rentang sudah lengkap → mulai rentang baru.
    // Hari yang lebih awal dari `dari` juga memulai rentang baru, bukan
    // membuat rentang terbalik.
    if (!dari || sampai || kunci < dari) {
      onPilih?.({ preset: "kustom", dari: kunci, sampai: "" });
      return;
    }
    onPilih?.({ preset: "kustom", dari, sampai: kunci });
  }

  function pindahBulan(langkah) {
    setBulan((lama) => geserBulan(lama.tahun, lama.bulan, langkah));
  }

  function geserSatuBulan(kunci, arah) {
    if (arah === "mundur") {
      const { tahun, bulan: indeks } = bagianTanggal(kunci);
      const mundur = geserBulan(tahun, indeks, -1);
      const hari = bagianTanggal(kunci).hari;
      const jumHari = new Date(Date.UTC(mundur.tahun, mundur.bulan + 1, 0)).getUTCDate();
      return `${mundur.tahun}-${String(mundur.bulan + 1).padStart(2, "0")}-${String(Math.min(hari, jumHari)).padStart(2, "0")}`;
    }
    const { tahun, bulan: indeks } = bagianTanggal(kunci);
    const maju = geserBulan(tahun, indeks, 1);
    const hari = bagianTanggal(kunci).hari;
    const jumHari = new Date(Date.UTC(maju.tahun, maju.bulan + 1, 0)).getUTCDate();
    return `${maju.tahun}-${String(maju.bulan + 1).padStart(2, "0")}-${String(Math.min(hari, jumHari)).padStart(2, "0")}`;
  }

  function tekanTombol(acara, kunci) {
    const langkah = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    }[acara.key];

    if (langkah !== undefined) {
      acara.preventDefault();
      paksaFokus.current = true;
      const berikut = Math.min(msDariKunci(hariIni), msDariKunci(kunci) + langkah * SEHARI);
      const kunciBerikut = new Date(berikut).toISOString().slice(0, 10);
      setFokus(kunciBerikut);
      const { tahun, bulan: indeks } = bagianTanggal(kunciBerikut);
      setBulan((lama) => (lama.tahun === tahun && lama.bulan === indeks ? lama : { tahun, bulan: indeks }));
      return;
    }

    if (acara.key === "PageUp" || acara.key === "PageDown") {
      acara.preventDefault();
      paksaFokus.current = true;
      const kunciBerikut = geserSatuBulan(kunci, acara.key === "PageUp" ? "mundur" : "maju");
      setFokus(kunciBerikut);
      const { tahun, bulan: indeks } = bagianTanggal(kunciBerikut);
      setBulan({ tahun, bulan: indeks });
      return;
    }

    if (acara.key === "Home" || acara.key === "End") {
      acara.preventDefault();
      paksaFokus.current = true;
      const geser = (new Date(msDariKunci(kunci)).getUTCDay() - awalMinggu + 7) % 7;
      const geserKe = acara.key === "Home" ? -geser : 6 - geser;
      const berikut = Math.min(
        msDariKunci(hariIni),
        msDariKunci(kunci) + geserKe * SEHARI,
      );
      const kunciBerikut = new Date(berikut).toISOString().slice(0, 10);
      setFokus(kunciBerikut);
      return;
    }

    if (acara.key === "Enter" || acara.key === " ") {
      acara.preventDefault();
      pilihHari(kunci);
    }
  }

  const ringkasan = preset === "semua"
      ? t("analisa.akun.tarik.semuaArsip")
      : dari && sampai
        ? `${formatTanggal(lokal, dari)} - ${formatTanggal(lokal, sampai)}`
        : t("analisa.akun.tarik.pilihRentang");

  return (
    <div className="mt-0 h-full" data-uji="pemilih-rentang">
      <div className="grid h-full grid-cols-1 overflow-hidden rounded-[10px] border border-[#2b2b2b] bg-[#161616] md:grid-cols-[185px_minmax(0,1fr)]">
        <div className="flex flex-row gap-1 overflow-x-auto border-b border-[#2b2b2b] bg-[#141414] p-[10px] md:h-full md:flex-col md:justify-center md:overflow-visible md:border-b-0 md:border-r">
          {PRESET_RENTANG.map((nilai) => (
            <button
              key={nilai}
              type="button"
              onClick={() => pilihPreset(nilai)}
              aria-pressed={preset === nilai}
              data-uji={`preset-${nilai}`}
              className={`cursor-pointer whitespace-nowrap rounded-[6px] px-3 py-2 text-left text-[13px] font-medium transition-all duration-150 md:w-full ${
                preset === nilai
                  ? "bg-[#84b84c] font-semibold text-[#111111]"
                  : "bg-transparent text-[#888888] hover:bg-[#222222] hover:text-white"
              }`}
            >
              {t(`analisa.akun.tarik.${nilai === "semua" ? "semuaArsip" : nilai}`)}
            </button>
          ))}
        </div>

        <div className="flex min-h-0 min-w-0 flex-col bg-[#1b1b1b] p-4" ref={wadahRef}>
          <div className="mb-3 flex items-center justify-between px-1.5">
            <button
              type="button"
              onClick={() => pindahBulan(-1)}
              aria-label={t("analisa.akun.tarik.bulanMundur")}
              data-uji="bulan-mundur"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] text-[#888888] transition-all duration-150 hover:bg-[#2a2a2a] hover:text-white"
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <p className="text-center text-[14px] font-semibold text-white" data-uji="nama-bulan">
              {namaBulan(lokal, bulan.tahun, bulan.bulan)}
            </p>
            <button
              type="button"
              onClick={() => pindahBulan(1)}
              aria-label={t("analisa.akun.tarik.bulanMaju")}
              data-uji="bulan-maju"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] text-[#888888] transition-all duration-150 hover:bg-[#2a2a2a] hover:text-white"
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
            </button>
          </div>

          <div role="grid" aria-label={t("analisa.akun.tarik.rentang")} className="flex min-h-0 flex-1 select-none flex-col">
            <div role="row" className="mb-2 grid grid-cols-7 text-center">
              {namaHari.map((nama) => (
                <div
                  key={nama}
                  role="columnheader"
                  aria-label={nama}
                  className="text-[11px] font-semibold text-[#888888]"
                >
                  {nama}
                </div>
              ))}
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-[6px]">
            {pekan.map((baris, indeksBaris) => {
              const adaRentangBaris = baris.some((h) => !h.luar && posisiDalamRentang(h.kunci, dari, sampai));
              return (
              <div role="row" key={indeksBaris} className={`grid min-h-9 flex-1 grid-cols-7 items-center text-center text-[12px] font-semibold ${adaRentangBaris ? "" : ""}`}>
                {baris.map((hari) => {
                  const posisi = posisiDalamRentang(hari.kunci, dari, sampai);
                  const lewat = hari.kunci > hariIni;
                  const tengah = posisi === "tengah";
                  const ujung = posisi === "awal" || posisi === "akhir" || posisi === "tunggal";
                  return (
                    <div
                      key={hari.kunci}
                      role="gridcell"
                      aria-selected={Boolean(posisi)}
                      data-uji="sel-hari"
                      data-tanggal={hari.kunci}
                      data-posisi={posisi ?? ""}
                      className={`relative flex h-full items-center justify-center ${
                        tengah ? "bg-[#3f5926]" : ""
                      } ${posisi === "awal" && sampai && dari !== sampai ? "bg-[#3f5926] rounded-l-[6px]" : ""} ${posisi === "akhir" && sampai && dari !== sampai ? "bg-[#3f5926] rounded-r-[6px]" : ""}`}
                    >
                      {hari.luar ? (
                        <span className="block h-full w-full" aria-hidden="true" />
                      ) : (
                        <button
                          type="button"
                          tabIndex={fokus === hari.kunci ? 0 : -1}
                          data-tanggal={hari.kunci}
                          data-uji="tombol-hari"
                          disabled={lewat}
                          aria-label={labelHari(lokal, hari.kunci)}
                          aria-current={hari.kunci === hariIni ? "date" : undefined}
                          onClick={() => {
                            paksaFokus.current = true;
                            setFokus(hari.kunci);
                            pilihHari(hari.kunci);
                          }}
                          onKeyDown={(acara) => tekanTombol(acara, hari.kunci)}
                          onFocus={() => setFokus(hari.kunci)}
                          className={`relative z-10 flex h-full w-full cursor-pointer items-center justify-center rounded-[6px] transition-colors duration-150 disabled:cursor-default disabled:text-[#555555] ${
                            ujung
                              ? "bg-[#84b84c] font-bold text-[#111111]"
                              : tengah
                                ? "bg-transparent text-white hover:bg-[#4e6e2f]"
                                : lewat
                                  ? "text-[#555555]"
                                  : "text-white hover:bg-[#2a2a2a]"
                          }`}
                        >
                          {hari.hari}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              );
            })}
            </div>
          </div>
        </div>
      </div>

      <p className="sr-only" data-uji="ringkasan-rentang">
        {ringkasan}
      </p>
    </div>
  );
}
