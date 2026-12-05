/*
 * Formulir "Tambah akun" — dua kartu pilihan situs (Chess.com / Lichess)
 * lalu kolom nama pengguna, ditutup tombol simpan.
 *
 * Dahulu isi formulir ini hidup di dalam modal `popupAkun.jsx`. Karena menu
 * navigasi Analisa tidak lagi memakai popup, formulirnya dipisah dari
 * kerangkanya supaya bisa tampil SEJAJAR (inline) di dalam layar Akun —
 * baik saat daftar akun masih kosong maupun saat pengguna menekan
 * "+ Tambahkan akun".
 *
 * Nama yang pernah dipakai disimpan ke penyimpanan lokal per platform dan
 * ditawarkan lagi lewat <datalist> (maksimal MAKS_RIWAYAT nama terakhir).
 */
import { useId, useMemo, useRef, useState } from "react";
import { Gambar } from "../../../components/ui/index.js";
import LichessLogo from "../../Analisa/komponen/svg/LichessLogo.jsx";
import ChessComLogo from "../../Analisa/komponen/svg/ChessComLogo.jsx";
import { useI18n } from "../../../lib/i18n.jsx";
import { berkasPublik } from "../../../lib/asets.js";
import { bacaTeks, tulis } from "../../../modul/sesi/preferensi.js";

const ASET = (nama) => berkasPublik(`images/analisa/${nama}.svg`);

const SITUS = [
  { kunci: "chessCom", ikon: "chesscom", awalan: "chesscom", logo: ChessComLogo, tanpaLabel: true, logoClass: "h-[38px] w-auto fill-current" },
  { kunci: "lichessOrg", ikon: "lichess", awalan: "lichessorg", logo: LichessLogo, tanpaLabel: true, logoClass: "h-[30px] w-auto fill-current" },
];
const MAKS_RIWAYAT = 8;

function KartuSitus({ aktif, logo: Logo, ikon, label, tanpaLabel, logoClass, onClick }) {
  return (
    <button
      type="button"
      data-uji="kartu-situs"
      onClick={onClick}
      aria-label={label}
      aria-pressed={aktif}
      className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-borderRoundness border-2 px-2 py-3 transition-colors ${aktif
        ? "border-backgroundBoxBoxHighlighted bg-backgroundBoxBox text-foreground"
        : "border-border bg-backgroundBoxBox text-foregroundGrey hover:border-borderHighlighted hover:bg-backgroundBoxBoxHover hover:text-foregroundHighlighted"}`}
    >
      {Logo ? (
        <Logo className={logoClass ?? "h-[30px] w-[30px] fill-current"} />
      ) : (
        <Gambar alt="" src={ASET(ikon)} width={30} height={30} />
      )}
      {tanpaLabel ? null : <span className="text-[13px] font-bold">{label}</span>}
    </button>
  );
}

/**
 * @param {object}   props
 * @param {Function} props.onTambah  Dipanggil dengan (kunciSitus, nama) setelah validasi lolos.
 * @param {Function} [props.onBatal] Bila diberikan, menampilkan tombol "Batal".
 * @param {string}   [props.judul]   Judul di atas formulir.
 * @param {string}   [props.subjudul] Keterangan di bawah judul.
 */
export default function FormulirAkun({ onTambah, onBatal, judul, subjudul }) {
  const { t } = useI18n();
  const [kunci, setKunci] = useState("chessCom");
  const [nama, setNama] = useState("");
  const [galat, setGalat] = useState(null);
  const inputRef = useRef(null);
  const riwayatId = useId();

  const situs = SITUS.find((s) => s.kunci === kunci) ?? SITUS[0];
  const riwayat = useMemo(() => {
    const mentah = bacaTeks("riwayat-" + situs.awalan, "");
    return (mentah ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
  }, [situs.awalan]);

  function simpan() {
    const bersih = nama.trim();
    if (!bersih) {
      setGalat(t("analisa.akun.wajib"));
      inputRef.current?.focus();
      return;
    }
    const lama = riwayat.filter((x) => x.toLowerCase() !== bersih.toLowerCase());
    Promise.resolve(onTambah(situs.kunci, bersih)).then((berhasil) => {
      if (berhasil === false) return;
      tulis(situs.awalan, bersih);
      tulis("riwayat-" + situs.awalan, [bersih, ...lama].slice(0, MAKS_RIWAYAT).join("\n"));
    }).catch(() => { /* galat ditangani pemanggil */ });
  }

  return (
    <div className="flex w-full flex-col">
      {judul ? <p className="text-sm font-extrabold text-foreground">{judul}</p> : null}
      {subjudul ? <p className="mt-0.5 text-xs leading-4 text-foregroundGrey">{subjudul}</p> : null}

      <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
        {t("analisa.akun.situs")}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {SITUS.map((s) => (
          <KartuSitus
            key={s.kunci}
            aktif={kunci === s.kunci}
            ikon={s.ikon}
            logo={s.logo}
            tanpaLabel={s.tanpaLabel}
            logoClass={s.logoClass}
            label={t(`analisa.format.${s.kunci}`)}
            onClick={() => {
              setKunci(s.kunci);
              setGalat(null);
            }}
          />
        ))}
      </div>

      <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-foregroundGrey">
        {t("analisa.akun.nama")}
      </p>
      <input
        ref={inputRef}
        type="text"
        autoComplete="off"
        list={riwayatId}
        value={nama}
        onChange={(e) => {
          setNama(e.currentTarget.value);
          if (galat) setGalat(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            simpan();
          }
        }}
        data-uji="nama-akun"
        placeholder={t(`analisa.format.${situs.kunci}`)}
        aria-label={t("analisa.akun.nama")}
        className="w-full rounded-borderRoundness border border-border bg-backgroundBoxBox px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-foregroundGrey hover:border-borderHighlighted focus:border-borderHighlighted"
      />
      <datalist id={riwayatId}>
        {riwayat.map((namaLama) => (
          <option key={namaLama} value={namaLama} />
        ))}
      </datalist>
      {riwayat.length > 0 ? (
        <p className="mt-1 text-[11px] text-foregroundGrey">{t("analisa.akun.riwayat")}</p>
      ) : null}
      {galat ? <p className="mt-1.5 text-xs text-lossRed">{galat}</p> : null}

      <div className="mt-5 flex flex-row justify-end gap-2">
        {onBatal ? (
          <button
            type="button"
            onClick={onBatal}
            className="cursor-pointer rounded-borderRoundness border border-border bg-backgroundBoxBox px-3.5 py-2 text-sm text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foregroundHighlighted"
          >
            {t("analisa.akun.batal")}
          </button>
        ) : null}
        <button
          type="button"
          data-uji="tambah-akun"
          onClick={simpan}
          className="cursor-pointer rounded-borderRoundness bg-backgroundBoxBoxHighlighted px-3.5 py-2 text-sm font-bold text-foregroundBlackDark transition-colors hover:bg-backgroundBoxBoxHighlightedHover"
        >
          {t("analisa.akun.tambah")}
        </button>
      </div>
    </div>
  );
}
