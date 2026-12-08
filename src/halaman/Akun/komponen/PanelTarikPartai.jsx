/*
 * Kartu kanan layar Akun: rentang tanggal, filter ringan, lalu tarik partai
 * akun aktif dengan mekanisme yang sama seperti panel "Tarik Data" di layar
 * Database (muatPartaiChessCom / muatPartaiLichess + progres + simpan lokal).
 * Menekan kartu akun di kolom kiri hanya memilih akun; tarikan berjalan saat
 * tombol "Muat partai" di panel ini ditekan.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../components/ui/tabs.jsx";
import { useI18n } from "../../../lib/i18n.jsx";
import { muatPartaiChessCom, muatPartaiLichess } from "../layanan/muatPartaiAkun.js";
import { pesanPenyimpananPartai } from "../../../modul/koleksi/index.js";
import PemilihRentang from "./PemilihRentang.jsx";
import { PRESET_RENTANG, formatTanggal, rentangPreset } from "../logika/rentangTanggal.js";

const MAKS_BAWAAN = 500;
const BATAS_MAKS = 5000;
const KELAS_WAKTU = ["bullet", "blitz", "rapid", "classical", "daily"];

function tanggalSah(nilai) {
  const s = String(nilai || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
}

function pesanArsipGagal(t, hasil) {
  const gagal = hasil?.arsipGagal;
  if (!Array.isArray(gagal) || !gagal.length) return "";
  const bulan = gagal.slice(0, 6).map((a) => `${a.tahun}-${a.bulan}`).join(", ");
  return t("analisa.akun.tarik.arsipParsial", {
    gagal: gagal.length,
    total: hasil.totalArsip,
    bulan: bulan + (gagal.length > 6 ? ", …" : ""),
  });
}

export default function PanelTarikPartai({ akun, abortRef, onSelesai, disabled = false }) {
  const { t, bahasa: locale } = useI18n();
  const akunAktif = akun?.platform && akun?.username ? akun : null;
  const awalPreset = rentangPreset("30hari");

  const [preset, setPreset] = useState("30hari");
  const [dari, setDari] = useState(awalPreset.dari);
  const [sampai, setSampai] = useState(awalPreset.sampai);
  const [waktu, setWaktu] = useState([]);
  const [warna, setWarna] = useState("");
  const [status, setStatus] = useState("semua");
  const [maks, setMaks] = useState(String(MAKS_BAWAAN));
  const [sedang, setSedang] = useState(false);
  const [progres, setProgres] = useState(null);
  const [pesan, setPesan] = useState(null);
  const [perluKonfirmasi, setPerluKonfirmasi] = useState(false);

  const opsiRef = useRef(null);
  opsiRef.current = { preset, dari, sampai, maks, waktu, warna, status };

  // A request belongs to the selected account. Switching accounts (or
  // removing the active one) must cancel it and discard its old UI state.
  useEffect(() => {
    setSedang(false);
    setProgres(null);
    setPesan(null);
    setPerluKonfirmasi(false);
    return () => {
      const kendali = abortRef.current;
      abortRef.current = null;
      kendali?.abort();
    };
  }, [abortRef, akun?.platform, akun?.username]);

  const jalankan = useCallback(
    async ({ nilai, konfirmasi = false } = {}) => {
      if (!akunAktif || disabled) return;
      const opsi = nilai ?? opsiRef.current;
      const dariNilai = tanggalSah(opsi.dari);
      const sampaiNilai = tanggalSah(opsi.sampai);

      if (opsi.preset !== "semua") {
        if (!dariNilai || !sampaiNilai) {
          setPesan({ jenis: "info", teks: t("analisa.akun.tarik.tanggalWajib") });
          return;
        }
        if (dariNilai > sampaiNilai) {
          setPesan({ jenis: "info", teks: t("analisa.akun.tarik.tanggalTerbalik") });
          return;
        }
      }
      if (opsi.preset === "semua" && !konfirmasi) {
        setPerluKonfirmasi(true);
        setPesan({ jenis: "info", teks: t("analisa.akun.tarik.konfirmasiBesar") });
        return;
      }

      const maksAngka = Math.min(BATAS_MAKS, Math.max(1, Number(opsi.maks) || MAKS_BAWAAN));
      const kelasWaktu = Array.isArray(opsi.waktu) ? opsi.waktu : [];
      const warnaDipilih = opsi.warna ? [opsi.warna] : [];
      const statusDipilih = opsi.status === "rated" || opsi.status === "unrated" ? opsi.status : undefined;
      const muat = akunAktif.platform === "lichessOrg" ? muatPartaiLichess : muatPartaiChessCom;

      abortRef.current?.abort();
      const kendali = new AbortController();
      abortRef.current = kendali;
      setSedang(true);
      setPerluKonfirmasi(false);
      setProgres({ current: 0, total: 0, bulan: null });
      setPesan(null);

      try {
        const hasil = await muat(akunAktif.username, {
          dari: dariNilai || undefined,
          sampai: sampaiNilai || undefined,
          maks: maksAngka,
          waktu: kelasWaktu,
          warna: warnaDipilih,
          rated: statusDipilih,
          paksa: true,
          signal: kendali.signal,
          onProgress: (current, total, bulan) => {
            if (abortRef.current === kendali && !kendali.signal.aborted) {
              setProgres({ current, total, bulan });
            }
          },
        });
        if (kendali.signal.aborted) return;

        const jumlah = hasil.partai.length;
        const peringatan = pesanPenyimpananPartai(t, jumlah, hasil.penyimpanan);
        const arsipParsial = pesanArsipGagal(t, hasil);
        const pindaiTerbatas = hasil.pemindaianTerbatas ? t("analisa.akun.tarik.pindaiTerbatas") : "";
        const namaSitus = t(`analisa.format.${akunAktif.platform}`);
        const ringkasan = peringatan || t("analisa.akun.tarik.sukses", {
          n: jumlah, situs: namaSitus, tersimpan: hasil.penyimpanan.tersimpan,
        });
        setPesan({
          jenis: peringatan || arsipParsial || pindaiTerbatas ? "gagal" : "sukses",
          teks: [arsipParsial, pindaiTerbatas, ringkasan].filter(Boolean).join(" "),
        });

        onSelesai?.(jumlah);
      } catch (e) {
        if (e?.name === "AbortError" || kendali.signal.aborted) return;
        setPesan({
          jenis: "gagal",
          teks: pesanArsipGagal(t, e) || (e?.cooldown
            ? t("analisa.akun.tarik.cooldown")
            : t("analisa.akun.tarik.gagal", { pesan: e?.message || "unknown" })),
        });
      } finally {
        if (abortRef.current === kendali) {
          abortRef.current = null;
          setSedang(false);
          setProgres(null);
        }
      }
    },
    [abortRef, akunAktif, disabled, onSelesai, t],
  );

  /* Satu pintu untuk setiap perubahan rentang, baik dari preset maupun dari
   * kalender, supaya `preset`, `dari`, dan `sampai` tidak pernah berbeda
   * langkah — ketiganya dibaca bersama oleh tombol muat. */
  function ubahRentang(nilai) {
    const nilaiPreset = PRESET_RENTANG.includes(nilai.preset) ? nilai.preset : "kustom";
    setPreset(nilaiPreset);
    setDari(tanggalSah(nilai.dari));
    setSampai(tanggalSah(nilai.sampai));
    setPerluKonfirmasi(false);
    setPesan(null);
  }

  function toggleWaktu(kelas) {
    setWaktu((lama) => (lama.includes(kelas) ? lama.filter((x) => x !== kelas) : [...lama, kelas]));
  }


  const ringkasanRentang = preset === "semua"
    ? t("analisa.akun.tarik.semuaArsip")
    : dari && sampai
      ? `${formatTanggal(locale, dari)} - ${formatTanggal(locale, sampai)}`
      : t("analisa.akun.tarik.pilihRentang");

  /*
   * Satu tempat untuk seluruh kabar tarik partai, di kanan ringkasan rentang.
   * Sebelumnya kabar berpindah posisi: "Menarik data..." tampil di kotak
   * progres di BAWAH tombol Muat, sedangkan "Berhasil tarik..." tampil di
   * ATAS tombol — jadi mata pembaca harus melompat saat tarikan selesai.
   * Urutannya: sedang menarik -> berhasil/gagal.
   */
  const teksStatus = sedang
    ? progres?.total > 0
      ? `${t("analisa.akun.tarik.sedang")} ${progres.current}/${progres.total}${progres.bulan ? ` ${progres.bulan.tahun}-${progres.bulan.bulan}` : ""}`
      : progres?.current > 0
        ? `${t("analisa.akun.tarik.sedang")} ${t("analisa.akun.tarik.progresPartai", { n: progres.current })}`
        : t("analisa.akun.tarik.sedang")
    : (pesan?.teks ?? "");

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-y-auto [scrollbar-gutter:stable] pt-2 pl-3 pr-0 pb-3 sm:pt-3 sm:pl-4 sm:pr-0 sm:pb-4">
      <Tabs defaultValue="rentang" className="flex min-h-0 w-full max-w-full flex-1 flex-col">
        <div className="relative flex min-h-0 w-full flex-1 flex-col">
          <svg className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[56px] w-full" viewBox="0 0 660 56" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M16,0 H176 C194,0 198,38 216,38 H434 C452,38 456,0 474,0 H644 A16,16 0 0 1 660,16 V56 H0 V16 A16,16 0 0 1 16,0 Z"
              fill="var(--backgroundKartu)"
              stroke="var(--borderKartu)"
              strokeWidth="4"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M454,48 H618 C632,48 634,34 648,34 H659"
              fill="none"
              stroke="var(--borderKartu)"
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div className="relative z-10 flex h-[56px] items-center justify-between px-5">
            <TabsList className="flex h-auto items-center gap-[6px] bg-transparent p-0">
              <TabsTrigger value="rentang" className="slanted-tab cursor-pointer rounded-[6px] border-none px-[14px] py-[7px] text-[13px] font-semibold !shadow-none outline-none transition-all duration-150 data-[state=active]:!bg-backgroundBoxBoxHighlighted data-[state=active]:!text-foregroundBlackDark data-[state=inactive]:bg-transparent data-[state=inactive]:text-foregroundGrey data-[state=inactive]:hover:text-foreground">Tanggal</TabsTrigger>
              <TabsTrigger value="filter" className="slanted-tab cursor-pointer rounded-[6px] border-none px-[14px] py-[7px] text-[13px] font-semibold !shadow-none outline-none transition-all duration-150 data-[state=active]:!bg-backgroundBoxBoxHighlighted data-[state=active]:!text-foregroundBlackDark data-[state=inactive]:bg-transparent data-[state=inactive]:text-foregroundGrey data-[state=inactive]:hover:text-foreground">Filter</TabsTrigger>
            </TabsList>

            <h2 className="min-w-0 max-w-[42%] truncate pr-8 text-[17px] font-bold tracking-[-0.01em] text-foregroundHighlighted" title={akunAktif ? akunAktif.username : t("analisa.akun.tarik.pilihAkun")}>
              {akunAktif ? akunAktif.username : t("analisa.akun.tarik.pilihAkun")}
            </h2>
          </div>

          <div className="-mt-0.5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-[16px] border-2 border-t-0 border-borderKartu bg-backgroundKartu px-5 pb-5 pt-[14px]">
            <TabsContent value="rentang" forceMount className="mt-0 min-h-0 flex-1 data-[state=inactive]:hidden">
              <PemilihRentang preset={preset} dari={dari} sampai={sampai} onPilih={ubahRentang} />
            </TabsContent>

            <TabsContent value="filter" forceMount className="mt-0 min-h-0 flex-1 data-[state=inactive]:hidden">
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-[14px] rounded-[10px] border border-borderKartu bg-backgroundKartuDasar p-6 text-center">
                <label className="flex w-full max-w-[280px] flex-col gap-1 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-foregroundGrey">
                    {t("analisa.akun.tarik.maksPartai")}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={BATAS_MAKS}
                    step={50}
                    value={maks}
                    onChange={(e) => setMaks(e.currentTarget.value)}
                    className="w-full rounded-[6px] border border-borderKartu bg-backgroundKartuIsian px-3 py-2 text-xs text-foreground outline-none transition-colors hover:border-borderHighlighted focus:border-backgroundBoxBoxHighlighted"
                  />
                </label>

                <div className="w-full">
                  <p className="text-[13px] text-foregroundGrey">{t("analisa.akun.tarik.waktu")}</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {KELAS_WAKTU.map((kelas) => (
                      <button
                        key={kelas}
                        type="button"
                        onClick={() => toggleWaktu(kelas)}
                        aria-pressed={waktu.includes(kelas)}
                        className={`cursor-pointer rounded-[6px] border px-[14px] py-[6px] text-[12px] transition-colors ${
                          waktu.includes(kelas)
                            ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted font-semibold text-foregroundBlackDark"
                            : "border-borderKartu bg-backgroundKartuIsian text-foreground hover:border-borderHighlighted"
                        }`}
                      >
                        {t(`analisa.akun.tarik.waktu_${kelas}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="w-full">
                  <p className="text-[13px] text-foregroundGrey">{t("analisa.akun.tarik.warna")}</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {[
                      { nilai: "", label: t("analisa.akun.tarik.semua") },
                      { nilai: "putih", label: t("analisa.akun.tarik.putih") },
                      { nilai: "hitam", label: t("analisa.akun.tarik.hitam") },
                    ].map((pilihan) => (
                      <button
                        key={pilihan.nilai || "semua"}
                        type="button"
                        onClick={() => setWarna(pilihan.nilai)}
                        aria-pressed={warna === pilihan.nilai}
                        className={`cursor-pointer rounded-[6px] border px-[14px] py-[6px] text-[12px] transition-colors ${
                          warna === pilihan.nilai
                            ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted font-semibold text-foregroundBlackDark"
                            : "border-borderKartu bg-backgroundKartuIsian text-foreground hover:border-borderHighlighted"
                        }`}
                      >
                        {pilihan.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="w-full">
                  <p className="text-[13px] text-foregroundGrey">{t("analisa.akun.tarik.status")}</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    {[
                      { nilai: "semua", label: t("analisa.akun.tarik.semua") },
                      { nilai: "rated", label: t("analisa.akun.tarik.rated") },
                      { nilai: "unrated", label: t("analisa.akun.tarik.unrated") },
                    ].map((pilihan) => (
                      <button
                        key={pilihan.nilai}
                        type="button"
                        onClick={() => setStatus(pilihan.nilai)}
                        aria-pressed={status === pilihan.nilai}
                        className={`cursor-pointer rounded-[6px] border px-[14px] py-[6px] text-[12px] transition-colors ${
                          status === pilihan.nilai
                            ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBoxHighlighted font-semibold text-foregroundBlackDark"
                            : "border-borderKartu bg-backgroundKartuIsian text-foreground hover:border-borderHighlighted"
                        }`}
                      >
                        {pilihan.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            <div className="mt-[14px] flex flex-col gap-[10px]">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <p className="min-w-0 pl-[2px] text-[12px] font-medium text-foregroundGrey" data-uji="ringkasan-rentang-panel">
                  {ringkasanRentang}
                </p>
                <p
                  role={pesan?.jenis === "gagal" ? "alert" : "status"}
                  aria-live="polite"
                  data-uji="status-tarik"
                  className={`min-w-0 text-[12px] leading-4 sm:text-right ${
                    pesan?.jenis === "gagal"
                      ? "text-lossRed"
                      : pesan?.jenis === "sukses"
                        ? "text-foreground"
                        : "text-foregroundGrey"
                  }`}
                >
                  {teksStatus}
                </p>
              </div>
              <button
                type="button"
                disabled={!akunAktif || sedang}
                onClick={() => { if (perluKonfirmasi) { setPerluKonfirmasi(false); jalankan({ konfirmasi: true }); } else { jalankan(); } }}
                className="w-full cursor-pointer rounded-[8px] bg-backgroundBoxBoxHighlighted px-4 py-[11px] text-[14px] font-semibold text-foregroundBlackDark transition-all duration-150 hover:bg-backgroundBoxBoxHighlightedHover active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {perluKonfirmasi ? t("analisa.akun.tarik.muatLagi") : t("analisa.akun.tarik.muat")}
              </button>
            </div>
          </div>
        </div>
      </Tabs>





    </div>
  );
}
