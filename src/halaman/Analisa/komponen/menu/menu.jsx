import dynamic from "next/dynamic";
/* Port dari Brilliant-Chess (MIT, © 2025 Delo) — jangan sunting massal tanpa cek README. */
import { startTransition, useContext, useEffect, useId, useRef, useState } from "react";
import { AnalyzeContext } from "../../../../modul/sesi/analisa.js";
import { useI18n } from "../../../../lib/i18n.jsx";
import Loading from "./loading/loading.jsx";
const GrafikMuat = dynamic(() => import("./loading/grafikMuat.jsx"), { loading: () => null });
import GameButtons from "./analysis/gameButtons.jsx";
const Summary = dynamic(() => import("./analysis/summary/summary.jsx"), { loading: () => null });
const Moves = dynamic(() => import("./analysis/moves/moves.jsx"), { loading: () => null });
import getOverallGameComment from "./analysis/moves/overallGameComment.jsx";
import { Profile } from "../../../../components/svg/index.js";
import { BoardIcon, Files, Star } from "./ikon/index.js";
import { tekanPanahTab } from "../../../../components/ui/navigasi/index.js";

/*
 * Panel samping hanyalah "etalase data":
 *  - saat belum ada apa-apa: ajakan memakai tombol Akun / Impor di bilah kiri;
 *  - saat partai dimuat lewat Akun/Impor: Ringkasan / Langkah hasil analisis.
 * Layar akun (daftar + statistik) bukan lagi bagian panel ini — ia salah satu
 * layar area kerja yang dipilih dari tombol "Akun" di Nav (lihat
 * komponen/nav/layarAkun.jsx dan komponen/areaKerja.jsx).
 * Tidak ada lagi form "Laporan Analisa" di panel ini — kedalaman analisis
 * dipindah ke Pengaturan (tombol roda gigi BoardMenu).
 */
function Menu() {
  const { t } = useI18n();
  const [overallGameComment, setOverallGameComment] = useState("");
  const analyzeContext = useContext(AnalyzeContext);
  const [tab, setTab] = analyzeContext.tab;
  const [pageState] = analyzeContext.pageState;
  const [data] = analyzeContext.data;
  const [game] = analyzeContext.game;
  const [langkahSementara] = analyzeContext.langkahSementara;
  const [players] = analyzeContext.players;
  const [result] = analyzeContext.result;
  const [moveNumber, setMoveNumber] = analyzeContext.moveNumber;
  const [analyzeController] = analyzeContext.analyzeController;
  const [analyzingMove] = analyzeContext.analyzingMove;
  const setAnimation = analyzeContext.animation[1];
  const setForward = analyzeContext.forward[1];
  const [customLine, setCustomLine] = analyzeContext.customLine;
  const [returnedToNormalGame] = analyzeContext.returnedToNormalGame;
  // Orientasi papan untuk pratinjau hover daftar langkah (Tier 3).
  const [white] = analyzeContext.white;
  const menuRef = useRef(null);
  const idTab = useId();

  const modeAnalisis = pageState === "analyze" || pageState === "analyzeCustom";
  const memuatPartai = pageState === "loading";
  const grafikPartai = (memuatPartai && data?.format === "pgn") ||
    (pageState === "analyze" && tab === "summary");
  const kosong = pageState === "default";

  /* Saat masuk mode analisis, buka tab Ringkasan lebih dulu. */
  useEffect(() => {
    if (pageState === "analyze") setTab("summary");
  }, [pageState, setTab]);

  /* Melompat ke langkah tertentu (dari grafik/dll) → tampilkan tab Langkah. */
  const pageStateSebelumnya = useRef(pageState);
  useEffect(() => {
    const sudahMenganalisis = pageStateSebelumnya.current === "analyze";
    pageStateSebelumnya.current = pageState;
    // Saat PERTAMA masuk "analyze", commit yang sama menjalankan efek di atas
    // (buka Ringkasan) DAN efek ini (pageState ikut jadi dependensi) — tanpa
    // penjagaan ini efek yang lebih akhir menang dan tab Ringkasan tidak
    // sempat terlihat. Efek ini hanya boleh merespons lompatan langkah yang
    // terjadi SAAT SUDAH berada di mode analisis.
    if (pageState !== "analyze" || !sudahMenganalisis) return;
    // Utamakan cat posisi papan; membangun daftar langkah/grafik dapat
    // berlangsung setelah frame itu. Klik tab langsung tetap berprioritas biasa.
    startTransition(() => setTab("moves"));
  }, [moveNumber, pageState, setTab]);

  useEffect(() => {
    const playerNames = players.map((player, i) => player.name || t(i === 0 ? "analisa.pemain.putih" : "analisa.pemain.hitam"));
    setOverallGameComment(getOverallGameComment(playerNames, result, t));
  }, [players, result, t]);

  const tabs = [
    { label: t("analisa.tab.ringkasan"), state: "summary", icon: (className) => <Star class={className} size={20} />, show: pageState === "analyze" || (memuatPartai && data?.format === "pgn") },
    { label: t("analisa.tab.langkah"), state: "moves", icon: (className) => <BoardIcon class={className} size={20} />, show: modeAnalisis },
  ].filter((x) => x.show);
  const tabTerpilih = tabs.find((item) => item.state === tab)?.state ?? tabs[0]?.state;

  return (
    <div ref={menuRef} className="group-data-[panel-sejajar=true]/papan:h-full w-full max-w-[600px] pb-8 group-data-[panel-sejajar=true]/papan:pb-0 group-data-[panel-sejajar=true]/papan:min-h-0 min-h-[600px] select-text bg-backgroundBox rounded-borderRoundness flex-grow group-data-[panel-sejajar=true]/papan:max-w-[600px] group-data-[panel-sejajar=true]/papan:min-w-[400px] flex flex-col gap-4 overflow-hidden">
      {tabs.length > 0 ? (
        <menu role="tablist" aria-label={t("analisa.nav.play")} onKeyDown={tekanPanahTab} className="flex flex-row relative select-none">
          {tabs.map((t2, i) => {
            const isSelected = tabTerpilih === t2.state;
            return (
              <button
                type="button"
                role="tab"
                key={i}
                id={`${idTab}-${t2.state}`}
                aria-selected={isSelected}
                aria-controls={`${idTab}-panel`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setTab(t2.state)}
                className={`w-full flex flex-row gap-2 group items-center justify-center py-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-backgroundBoxBoxHighlighted ${isSelected ? "text-foreground" : "bg-backgroundBoxBoxDisabled text-foregroundGrey cursor-pointer transition-colors hover:text-foregroundHighlighted"}`}
              >
                {t2.icon(isSelected ? "fill-foreground" : "fill-foregroundGrey transition-colors group-hover:fill-foregroundHighlighted")}
                {t2.label}
              </button>
            );
          })}
        </menu>
      ) : null}

      <div
        id={tabs.length ? `${idTab}-panel` : undefined}
        role={tabs.length ? "tabpanel" : undefined}
        aria-labelledby={tabs.length ? `${idTab}-${tabTerpilih}` : undefined}
        tabIndex={tabs.length ? 0 : undefined}
        className="overflow-y-auto h-full flex flex-col"
      >
        {memuatPartai ? <Loading format={data?.format} analyzeController={analyzeController} /> : ""}

        {grafikPartai ? (
          <div data-uji="grafik-analisa" className="flex w-full justify-center py-3">
            <GrafikMuat
              moves={memuatPartai ? langkahSementara : game}
              label={t(memuatPartai ? "analisa.muat.grafik" : "analisa.grafik.judul")}
              container={menuRef.current}
              moveNumber={moveNumber}
              setMoveNumber={setMoveNumber}
              setAnimation={setAnimation}
              setForward={setForward}
              interaktif={!memuatPartai}
            />
          </div>
        ) : null}

        {modeAnalisis && tab === "summary" ? (
          <Summary players={players} moves={game} />
        ) : ""}
        {modeAnalisis && tab === "moves" && pageState === "analyze" ? (
          <Moves container={menuRef.current} moves={game} overallGameComment={overallGameComment} moveNumber={moveNumber} setMoveNumber={setMoveNumber} analyzingMove={analyzingMove} setAnimation={setAnimation} setForward={setForward} customLine={customLine} returnedToNormalGame={returnedToNormalGame} white={white} />
        ) : ""}
        {pageState === "analyzeCustom" && tab === "moves" ? (
          <Moves container={menuRef.current} moves={[game[0], ...customLine.moves]} overallGameComment={overallGameComment} moveNumber={customLine.moveNumber + 1} setMoveNumber={(moveNumber2) => setCustomLine((prev) => ({ ...prev, moveNumber: moveNumber2 - 1 }))} analyzingMove={analyzingMove} setAnimation={setAnimation} setForward={setForward} customLine={customLine} returnedToNormalGame={returnedToNormalGame} white={white} />
        ) : ""}

        {kosong ? (
          <div className="flex flex-col items-center justify-center gap-4 px-8 py-14 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-backgroundBoxBox">
              <Files className="scale-x-[-1] fill-backgroundBoxBoxHighlighted" size={32} />
            </div>
            <p className="text-base font-bold text-foreground">{t("analisa.panel.kosongJudul")}</p>
            <p className="max-w-xs text-sm leading-5 text-foregroundGrey">{t("analisa.panel.kosongIsi")}</p>
            <div className="flex flex-row items-center gap-2 text-xs text-foregroundGrey">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-backgroundBoxBox px-2.5 py-1 text-foreground">
                <Profile width={13} height={13} class="fill-foreground" />
                {t("analisa.nav.akun")}
              </span>
              <span>{t("analisa.panel.atau")}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-backgroundBoxBox px-2.5 py-1 text-foreground">
                {t("analisa.nav.impor")}
              </span>
            </div>
          </div>
        ) : ""}
      </div>

      {modeAnalisis ? (
        <div className="flex-col gap-1 pb-1 items-center hidden group-data-[panel-sejajar=true]/papan:flex">
          <hr className="border-border w-[85%]" />
          <GameButtons />
        </div>
      ) : ""}
    </div>
  );
}
export {
  Menu as default
};
