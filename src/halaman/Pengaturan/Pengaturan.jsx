/**
 * Layar "Pengaturan" Report Analisa — pengganti popup gear di BoardMenu.
 *
 * Tata letak mengikuti layar Settings en-croissant: kolom pencarian di atas,
 * sub-sidebar vertikal di kiri, dan kartu pengaturan di kanan yang berisi
 * judul, deskripsi, serta baris "label + deskripsi + kontrol". Tab hanya
 * dibuat untuk grup yang benar-benar punya pengaturan; tidak ada tab dummy.
 *
 * Pengaturan mesin sudah dipindah ke layar Engine dan sengaja tidak muncul di
 * sini. Semua state memakai konteks/localStorage yang sama seperti sebelumnya.
 */
import { PanelLayar } from "../../components/ui/index.js";
import { useState } from "react";
import Link from "next/link";
import { useI18n } from "../../lib/i18n.jsx";
import { URL_REPO } from "../../lib/repo.js";
import Themes from "./komponen/themes.jsx";
import Ratings from "./komponen/ratings.jsx";
import Moves from "./komponen/moves.jsx";
import Tampilan from "./komponen/tampilan.jsx";
import Langkah from "./komponen/langkah.jsx";
import Panah from "./komponen/panah.jsx";
import { BarisPengaturan } from "./komponen/index.js";
import { TAB_META, GRUP_META, BARIS_STATIS } from "./komponen/katalogPengaturan.js";
import { boardThemes } from "../../modul/sesi/preferensi.js";
import { daftarRating } from "./komponen/ratings.jsx";
import { GitHub, License } from "./komponen/ikon/index.js";

function Ikon({ children }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      {children}
    </svg>
  );
}
function IkonPapan() {
  return <Ikon><circle cx="12" cy="6" r="2.5" /><path d="M9.5 10h5l1.5 6H8l1.5-6z" /><path d="M6 19h12" /></Ikon>;
}
function IkonLabel() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <path d="M9.73,14L12,12.63L14.28,14l-0.6-2.6l2-1.72L13.05,9.45L12,7L10.95,9.45L8.33,9.67l2,1.72L9.73,14ZM5,21V5Q5,4.17 5.59,3.59T7,3H17q0.82,0 1.41,0.59T19,5V21l-7-3L5,21Zm2-3.05l5-2.15l5,2.15V5H7V17.95ZM7,5H17H12H7Z" />
    </svg>
  );
}
function IkonPanah() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <path d="M6.6,18.33q0.47-0.45 1.09-1.11T8.88,15.8t0.95-1.54t0.38-1.51q0-1.63-1.01-2.69Q8.18,9 6.6,9T4.01,10.06T3,12.75q0,0.72 0.38,1.51T4.33,15.8t1.19,1.41q0.61,0.66 1.09,1.11ZM2,22V20H5.45q-0.7-0.65-1.48-1.48T2.55,16.75T1.45,14.8T1,12.75q0-2.45 1.6-4.1T6.6,7t4,1.65t1.6,4.1q0,1.05-0.45,2.05t-1.1,1.95T9.23,18.52T7.75,20H22v2H2ZM15.1,9.1ZM15,18l-1.88-3.03L14.25,13L15,14.23L15.75,13H20V4H10V5H8V4Q8,3.17 8.59,2.59T10,2H20q0.83,0 1.41,0.59T22,4v9q0,0.82-0.59,1.41T20,15H16.88L15,18Zm-1.92-7L15.1,9.77L17.13,11L16.6,8.7l1.8-1.57l-2.38-0.2L15.1,4.75L14.18,6.93L11.8,7.13L13.6,8.7L13.08,11ZM6.6,14q0.63,0 1.06-0.44T8.1,12.5T7.66,11.44T6.6,11T5.54,11.44T5.1,12.5t0.44,1.06T6.6,14Zm0-1.5Z" />
    </svg>
  );
}
function IkonNotasi() {
  return <Ikon><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" strokeWidth={2.6} /></Ikon>;
}
function IkonBahasa() {
  return <Ikon><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a15 15 0 0 1 0 18" /><path d="M12 3a15 15 0 0 0 0 18" /></Ikon>;
}
function IkonDokumentasi() {
  return <Ikon><path d="M4 19.5V5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-1.5Z" /><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H19" /><path d="M8 7h7M8 11h7" /></Ikon>;
}

function GrupPengaturan({ judul, deskripsi, children }) {
  return (
    <section className="rounded-[6px] border-2 border-border bg-backgroundBox">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-bold text-foreground">{judul}</h2>
        <p className="mt-0.5 text-xs leading-4 text-foregroundGrey">{deskripsi}</p>
      </div>
      <div className="px-4 pb-2 pt-1">{children}</div>
    </section>
  );
}

function IkonGitHubTautan({ className }) {
  return <GitHub class={className} />;
}
function IkonLisensiTautan({ className }) {
  return <License className={className} />;
}

function BarisTautan({ kunci, label, href, eksternal = false, IkonTautan, cocok, deskripsi }) {
  if (!cocok(kunci, label)) return null;
  const Komponen = eksternal ? "a" : Link;
  return (
    <BarisPengaturan
      judul={
        <Komponen
          href={href}
          {...(eksternal ? { target: "_blank", rel: "noreferrer noopener" } : {})}
          aria-label={label}
          className="flex flex-1 items-center gap-2 text-left font-medium text-foreground hover:text-backgroundBoxBoxHighlightedHover focus-visible:text-backgroundBoxBoxHighlightedHover focus-visible:outline-none"
        >
          <span className="flex shrink-0">
            <IkonTautan className="fill-foregroundGrey transition-colors group-hover:fill-backgroundBoxBoxHighlightedHover" />
          </span>
          <span className="text-[13.5px]">{label}</span>
          <span aria-hidden="true" className="text-foregroundGrey">↗</span>
        </Komponen>
      }
      deskripsi={deskripsi(kunci)}
    />
  );
}

function BarisBahasa({ bahasa, setBahasa, label, cocok, deskripsi }) {
  if (!cocok("bahasa", label)) return null;
  return (
    <BarisPengaturan
      judul={<span className="text-[13.5px] font-medium text-foreground">{label}</span>}
      deskripsi={deskripsi("bahasa")}
    >
      <select
        aria-label={label}
        value={bahasa}
        onChange={(event) => setBahasa(event.target.value)}
        className="rounded-borderRoundness border border-border bg-backgroundDropdown px-2 py-1 text-sm text-foreground"
      >
        <option value="id">Bahasa Indonesia</option>
        <option value="en">English</option>
      </select>
    </BarisPengaturan>
  );
}

export default function LayarPengaturan({ aktif = true }) {
  const { t, bahasa, setBahasa } = useI18n();
  const [pencarian, setPencarian] = useState("");
  const [tabAktif, setTabAktif] = useState("papan");

  const labelBahasa = t("analisa.pengaturan.bahasa");
  // Metadata tab/grup/baris diturunkan dari katalog tunggal ("1 pintu");
  // ikon dan render kontrol tetap di sini karena berupa komponen React.
  const IKON_TAB = { papan: IkonPapan, penilaian: IkonLabel, langkah: IkonNotasi, panah: IkonPanah, bahasa: IkonBahasa, dokumentasi: IkonDokumentasi };
  const daftarTab = TAB_META.map((meta) => ({ id: meta.id, judul: t(meta.judulKunci), deskripsi: t(meta.deskripsiKunci), Ikon: IKON_TAB[meta.id] }));

  const renderGrup = {
    tema: (props) => <Themes {...props} />,
    perilaku: (props) => <Moves aktif={aktif} {...props} />,
    tampilan: (props) => <Tampilan {...props} />,
    penilaian: (props) => <Ratings {...props} />,
    langkah: (props) => <Langkah {...props} />,
    panah: (props) => <Panah {...props} />,
    bahasa: (props) => <BarisBahasa bahasa={bahasa} setBahasa={setBahasa} label={labelBahasa} {...props} />,
    dokumentasi: (props) => (
      <>
        <BarisTautan kunci="kodeSumber" label={t("analisa.nav.kodeSumber")} href={URL_REPO} eksternal IkonTautan={IkonGitHubTautan} {...props} />
        <BarisTautan kunci="atribusi" label={t("analisa.nav.atribusi")} href="/attributions" IkonTautan={IkonLisensiTautan} {...props} />
      </>
    ),
  };
  const daftarGrup = GRUP_META.map((meta) => ({ id: meta.id, tab: meta.tab, judul: t(meta.judulKunci), deskripsi: t(meta.deskripsiKunci), render: renderGrup[meta.id] }));

  // Indeks pencarian = baris dinamis (tema & rating) + baris statis katalog.
  const daftarBaris = [
    ...boardThemes.map((tema) => ({ kunci: `tema.${tema.kunci}`, label: t(`analisa.tema.${tema.kunci}`), grup: "tema" })),
    ...BARIS_STATIS.map((baris) => ({ kunci: baris.kunci, label: t(baris.labelKunci), grup: baris.grup })),
    ...daftarRating.filter((rating) => rating !== "critical").map((rating) => ({
      kunci: `rating.${rating}`,
      label: rating.charAt(0).toUpperCase() + rating.slice(1),
      grup: "penilaian",
    })),
  ];

  const kueri = pencarian.trim().toLowerCase();
  const cocok = (kunci, label) => !kueri || `${kunci} ${label || ""}`.toLowerCase().includes(kueri);
  const hasil = kueri ? daftarBaris.filter((baris) => cocok(baris.kunci, baris.label)) : [];
  const grupDitampilkan = daftarGrup.filter((grup) =>
    kueri ? hasil.some((baris) => baris.grup === grup.id) : grup.tab === tabAktif
  );
  const deskripsi = (kunci) => t(`analisa.pengaturan.deskripsi.${kunci}`);

  return (
    /* Sama seperti layar Basis Data Permainan, tapi garisnya diturunkan
       sedikit: pb-1 / sm:pb-2 alih-alih pb-0.5 / sm:pb-1. */
    <PanelLayar kepalaRapat kepalaRapatPb="pb-1 sm:pb-2" judul={t("analisa.pengaturan.judul")}>
      {/* -mr meniadakan bantalan kanan PanelLayar supaya tepi scroll
          berada persis di garis panel, bukan tertinggal di dalamnya. */}
      <div className="-mr-3 flex min-h-0 flex-1 flex-col overflow-hidden sm:-mr-5">
        <div className="shrink-0 px-1 pb-2 pt-1 sm:px-0">
          <div className="relative w-full max-w-[410px]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foregroundGrey" aria-hidden="true">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              value={pencarian}
              onChange={(event) => setPencarian(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Escape") setPencarian(""); }}
              aria-label={t("analisa.pengaturan.cari")}
              placeholder={t("analisa.pengaturan.cari")}
              className="h-[34px] w-full rounded-[4px] border border-border bg-backgroundBoxBox pl-9 pr-3 text-[13px] text-foreground placeholder:text-foregroundGrey focus:border-backgroundBoxBoxHighlightedHover focus:outline-none"
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden pt-1 sm:flex-row">
          <nav aria-label={t("analisa.pengaturan.kategori")} className="flex w-full shrink-0 flex-row overflow-x-auto border-b border-border sm:w-[145px] sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto sm:border-b-0 sm:border-r sm:pl-1">
            {daftarTab.map((tab) => {
              const Dipilih = tab.id === tabAktif;
              const IkonTab = tab.Ikon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  title={tab.deskripsi}
                  aria-current={Dipilih ? "page" : undefined}
                  onClick={() => { setTabAktif(tab.id); setPencarian(""); }}
                  className={`relative flex shrink-0 items-center gap-2.5 px-3 py-2.5 text-left text-[14px] font-semibold leading-5 transition-colors ${
                    Dipilih
                      ? "font-medium text-backgroundBoxBoxHighlighted"
                      : "text-foregroundGrey hover:bg-backgroundBoxBox hover:text-foreground"
                  }`}
                >
                  <IkonTab />
                  <span className="truncate">{tab.judul}</span>
                  {Dipilih ? <span aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-[2px] bg-backgroundBoxBoxHighlighted sm:left-auto sm:top-0 sm:h-auto sm:w-[2px]" /> : null}
                </button>
              );
            })}
          </nav>

          <div className="min-w-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] pb-4 pl-1 pr-3 pt-3 sm:pl-4 sm:pr-5 sm:pt-0">
            {kueri && hasil.length === 0 ? (
              <p className="rounded-[6px] border-2 border-border bg-backgroundBox px-5 py-4 text-sm text-foregroundGrey">
                {t("analisa.pengaturan.hasilKosong", { q: pencarian.trim() })}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {grupDitampilkan.map((grup) => (
                  <GrupPengaturan key={grup.id} judul={grup.judul} deskripsi={grup.deskripsi}>
                    {grup.render({ cocok, deskripsi })}
                  </GrupPengaturan>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </PanelLayar>
  );
}
