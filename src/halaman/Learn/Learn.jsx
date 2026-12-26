import { useEffect, useState } from "react";
import { PanelLayar } from "../../components/ui/index.js";
import { IkonPengaturan } from "../../components/svg/ikon/IkonKontrolPanel.jsx";
import { KATEGORI, PELAJARAN, cariPelajaran } from "./data.js";
import PapanPelajaran from "./PapanPelajaran.jsx";
import Pelajaran from "./Pelajaran.jsx";
import { useBahasaPelajaran, useProgresPelajaran } from "./usePelajaran.js";

function Katalog({ onBuka, onPengaturan, t, progres, aktif = true }) {
  const berikutnya = PELAJARAN.find((item) => !progres.olehId.get(item.id)?.completed) ?? PELAJARAN[0];
  return (
    <PanelLayar
      className="bg-[#1e1e1c]"
      kelasKonten="min-h-0 flex-1 overflow-y-auto bg-[#1e1e1c] p-0"
    >
      <main id="listView" className="list-view mx-auto flex min-h-full w-full max-w-[1120px] shrink-0 flex-col px-6 pb-9 pt-3 text-[#e6e4de]">
        <div className="mb-[18px] flex items-center justify-between gap-4">
          <div
            id="progressCounter"
            className="top-counter text-right text-[13px] leading-[1.45] tabular-nums text-[#9e9b93]"
            data-uji="learn-progress-count"
          >
            {progres.selesai}/{progres.total}
          </div>
          {onPengaturan ? (
            <button
              type="button"
              data-uji="learn-pengaturan"
              className="flex h-8 w-8 shrink-0 items-center justify-center border-0 bg-transparent p-0 text-[#9e9b93] transition-colors hover:text-[#e6e4de] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7fa650] disabled:cursor-not-allowed disabled:opacity-50"
              aria-label={t("nav.settings")}
              title={t("nav.settings")}
              disabled={!aktif}
              onClick={onPengaturan}
            >
              <IkonPengaturan className="h-[18px] w-[18px]" ariaLabel={undefined} />
            </button>
          ) : null}
        </div>

        <section className="hero mb-[38px] flex items-start gap-7 max-[960px]:flex-col" aria-labelledby="heroTitle" data-uji="learn-next-card">
          <div id="heroBoard" className="hero-board h-[224px] w-[224px] shrink-0 overflow-hidden rounded-[3px]">
            <PapanPelajaran fen={berikutnya.steps[0].fen} terkunci aktif={false} preview t={t} />
          </div>
          <div className="hero-info min-w-0 max-w-[520px] pt-[26px]">
            <div id="heroCat" className="hero-cat mb-[6px] text-[13px] leading-[1.45] text-[#9e9b93]">
              {t(`lessons.category.${berikutnya.category}`)}
            </div>
            <h1 id="heroTitle" className="hero-title mb-[10px] text-[26px] font-bold leading-[1.45] text-[#f0eee9]">{t(berikutnya.title)}</h1>
            <p id="heroDesc" className="hero-desc mb-5 text-[14px] leading-[1.45] text-[#b4b1a8]">{t(berikutnya.intro)}</p>
            <button
              id="startBtn"
              type="button"
              className="start-btn rounded-[6px] bg-[#688f42] px-[30px] py-[11px] text-[14px] font-bold leading-[1.45] text-[#161813] transition-colors hover:bg-[#759f4b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#688f42] disabled:cursor-not-allowed disabled:opacity-50"
              data-uji={`learn-open-${berikutnya.id}`}
              disabled={!aktif}
              onClick={() => onBuka(berikutnya.id)}
            >
              {t("lessons.start")}
            </button>
          </div>
        </section>

        <div id="sectionsMount" data-uji="learn-list">
          {KATEGORI.map((category) => (
            <section key={category} className="section mb-7" data-uji={`learn-category-${category}`}>
              <h2 className="section-title mb-3 text-[16px] font-bold leading-[1.45] text-[#efede8]">{t(`lessons.category.${category}`)}</h2>
              <div className="group-card overflow-hidden rounded-[8px] border border-[#33322e] bg-[#262522]">
                {PELAJARAN.filter((item) => item.category === category).map((item) => {
                  const done = Boolean(progres.olehId.get(item.id)?.completed);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      data-uji={`learn-lesson-${item.id}`}
                      onClick={() => onBuka(item.id)}
                      disabled={!aktif}
                      className="lesson-row flex w-full items-center gap-4 border-b border-[#33322e] px-5 py-4 text-left transition-colors last:border-b-0 hover:bg-[#2d2c28] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#688f42] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span aria-hidden="true" className={`radio-dot h-6 w-6 shrink-0 rounded-full border-2 ${done ? "done border-[#688f42] bg-[#688f42]" : "border-[#595750]"}`} />
                      <span className="row-text min-w-0 flex-1">
                        <span className="row-title mb-0.5 block truncate text-[14px] font-bold leading-[1.45] text-[#eceae4]">{t(item.title)}</span>
                        <span className="row-desc block overflow-hidden text-ellipsis whitespace-nowrap text-[12.5px] leading-[1.45] text-[#9e9b93]">{t(item.intro)}</span>
                      </span>
                      <span className="row-meta flex shrink-0 items-center gap-3.5 text-[12.5px] leading-[1.45] text-[#9e9b93]">
                        <span className="row-count tabular-nums">{item.steps.length}</span>
                        <span aria-hidden="true" className="chevron text-[17px] leading-none text-[#7c7971]">&gt;</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </main>
    </PanelLayar>
  );
}

export default function Learn({
  pelajaranId,
  id,
  onNavigasi,
  onSelesai,
  engine,
  penyimpanan,
  bahasa,
  onPengaturan,
  aktif = true,
}) {
  const controlled = pelajaranId !== undefined ? pelajaranId : id;
  const [internalId, setInternalId] = useState(controlled ?? null);
  const { t } = useBahasaPelajaran(bahasa);
  const progres = useProgresPelajaran();
  useEffect(() => {
    if (controlled !== undefined) setInternalId(controlled);
  }, [controlled]);
  const selectedId = controlled !== undefined ? controlled : internalId;
  const selected = selectedId ? cariPelajaran(selectedId) : null;

  const navigasi = (nextId) => {
    if (!aktif) return;
    setInternalId(nextId ?? null);
    onNavigasi?.(nextId ?? null);
  };

  if (selectedId && !selected) {
    return <Pelajaran id={selectedId} onKembali={() => navigasi(null)} bahasa={bahasa} onPengaturan={onPengaturan} aktif={aktif} />;
  }
  if (selected) {
    return (
      <Pelajaran
        key={selected.id}
        pelajaran={selected}
        onKembali={() => navigasi(null)}
        onNavigasi={navigasi}
        onSelesai={onSelesai}
        engine={engine}
        penyimpanan={penyimpanan}
        bahasa={bahasa}
        onPengaturan={onPengaturan}
        aktif={aktif}
      />
    );
  }
  return <Katalog onBuka={navigasi} onPengaturan={onPengaturan} t={t} progres={progres} aktif={aktif} />;
}
