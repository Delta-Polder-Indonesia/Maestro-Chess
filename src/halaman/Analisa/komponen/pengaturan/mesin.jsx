/* Bagian pengaturan fitur Analisa — ditulis untuk ChessClub (bukan port). */
import { memo, useContext, useEffect, useId, useState } from "react";
import { useI18n } from "../../../../lib/i18n.jsx";
import { cariEngine } from "../../../../modul/analisis/mesin.js";
import { RENTANG_ELO } from "../../mesin/rentangElo.js";
import { gambar } from "../../../../lib/asets.js";
import { useMesin } from "../../../../modul/sesi/mesin.js";
import { AnalyzeContext } from "../../../../modul/sesi/analisa.js";

import { tulis } from "../../../../modul/sesi/preferensi.js";
import { Gambar, PilihRingkas } from "../../../../components/ui/index.js";

function ChevronElo({ arah }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="size-3" aria-hidden="true">
      {arah === "atas" ? <path d="m18 15-6-6-6 6" /> : <path d="m6 9 6 6 6-6" />}
    </svg>
  );
}

/**
 * Pilihan engine + kedalaman analisis.
 *
 * Susunan mengikuti kartu Pengaturan Engine di Papan Interaktif: thumbnail
 * (foto + nama berkas + lencana versi/kedalaman), garis "Pengaturan umum",
 * lalu baris Kedalaman + foto 128px. Pemilihan engine dilakukan lewat kartu di
 * panel kiri layar Engine, jadi select Nama dan field Versi tidak direrender
 * di sini. Bagian status khas Analisa (muat/coba lagi, tanpa wasm, memuat)
 * tetap dipertahankan karena engine dimuat sebagai WebAssembly.
 *
 * Engine memakai adaptor EngineCatur + berkas Lite di /public/engine/.
 * Bagian Brilliant-Chess yang membuat Worker
 * sendiri, membaca navigator.hardwareConcurrency, dan menawarkan opsi thread
 * sengaja tidak dipindah — itulah bagian yang bug. Di sini pengguna hanya
 * memilih build Stockfish lokal; unduhan pertamanya ditangguhkan sampai
 * pengguna menekan tombol atau benar-benar membutuhkan analisis.
 */

const IsiPengaturanMesin = memo(function IsiPengaturanMesin({ idEngine, status, galat, siapkan, didukung, opsi, opsiBawaan, ubahOpsi, depth, setDepth }) {
  const { t } = useI18n();
  const depthId = useId();
  const hashId = useId();
  const skillId = useId();
  const waktuId = useId();
  const modeId = useId();
  const nodeId = useId();
  const multiPvId = useId();
  const eloId = useId();
  const eloNilaiId = useId();

  const aktif = cariEngine(idEngine) ?? cariEngine(undefined);
  const siapDipakai = status === "siap";
  const labelMesin = aktif?.label ?? idEngine;
  const versiMesin = /\d+(?:\.\d+)*/.exec(labelMesin)?.[0] ?? "-";
  const namaBerkas = aktif?.url.split("/").pop() ?? "-";
  // useMesin() bisa untuk sementara tidak menyediakan opsi saat engine
  // sedang dibangun ulang; jangan sampai panel ikut hilang.
  const hashMb = Number.isFinite(opsi?.hash) ? opsi.hash : 32;
  const skill = opsi && "skill" in opsi ? opsi.skill : null;
  const movetime = opsi && Number.isFinite(opsi.movetime) ? opsi.movetime : null;
  const mode = opsi?.mode === "waktu" || opsi?.mode === "node" ? opsi.mode : "kedalaman";
  const nodes = Number.isFinite(opsi?.nodes) ? opsi.nodes : 250000;
  const limitStrength = Boolean(opsi?.limitStrength);
  const elo = Number.isFinite(opsi?.elo) ? opsi.elo : RENTANG_ELO.bawaan;
  const PILIHAN_WAKTU = [1000, 2000, 4000, 8000, 15000, 30000, 60000];
  const PILIHAN_NODE = [50000, 100000, 250000, 500000, 1000000, 2000000];
  const labelNode = (n) => (n >= 1000000
    ? t("analisa.pengaturan.nodeJuta", { n: n / 1000000 })
    : t("analisa.pengaturan.nodeRibu", { n: n / 1000 }));
  const kelasPanahKedalaman = "flex w-6 [@media(pointer:coarse)]:w-9 flex-1 items-center justify-center text-foregroundGrey transition-colors hover:bg-backgroundBoxBox hover:text-foreground focus-visible:bg-backgroundBoxBox focus-visible:text-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40";

  /* State string lokal untuk input angka. Masalah sebelumnya:
     - `terapkanAngka` menolak teks kosong (return), jadi Backspace tidak
       pernah mengosongkan field — value React tetap 6, input tidak bisa
       dihapus.
     - Mengetik '8' saat field masih '6' menghasilkan '68' yang di-clamp
       ke 20, bukannya mengganti.
     Solusinya: simpan mentah sebagai string saat pengguna mengetik,
     izinkan kosong agar Backspace bekerja, baru parse+simpan+clamp
     saat angka valid terbentuk; saat blur nilai yang tidak valid
     dikembalikan ke depth terakhir yang sah. */
  const MIN_D = 6;
  const MAX_D = 20;
  const PILIHAN_HASH = [16, 32, 64, 128];
  const [depthMentah, setDepthMentah] = useState(String(depth));
  useEffect(() => setDepthMentah(String(depth)), [depth]);

  function simpanKedalaman(angka) {
    const n = Math.min(MAX_D, Math.max(MIN_D, Math.round(Number(angka))));
    setDepthMentah(String(n));
    setDepth(n);
    tulis("kedalaman", n);
  }

  function geserKedalaman(selisih) {
    const angka = depthMentah.trim() === "" ? depth : Number(depthMentah);
    const dasar = Number.isFinite(angka) ? Math.min(MAX_D, Math.max(MIN_D, Math.round(angka))) : depth;
    simpanKedalaman(dasar + selisih);
  }

  // Elo target: string lokal saat mengetik (pola yang sama dengan kedalaman),
  // parse+jepit ke rentang UCI_Elo saat valid; blur memulihkan nilai sah.
  const [eloMentah, setEloMentah] = useState(String(elo));
  useEffect(() => setEloMentah(String(elo)), [elo]);
  function simpanElo(angka) {
    const n = Math.min(RENTANG_ELO.max, Math.max(RENTANG_ELO.min, Math.round(Number(angka))));
    setEloMentah(String(n));
    ubahOpsi?.({ elo: n });
  }
  function geserElo(selisih) {
    simpanElo((Number.isFinite(elo) ? elo : RENTANG_ELO.bawaan) + selisih);
  }

  /* Ganti mode pencarian. Mode "waktu" memastikan ada nilai batas waktu
     (bawaan 4 dtk bila belum pernah diset); mode lain menihilkan movetime
     supaya tidak ikut membatasi pencarian. Kedalaman tetap tersimpan di
     state papan sehingga kembali ke mode kedalaman tidak kehilangan nilai. */
  function gantiMode(m) {
    ubahOpsi?.({ mode: m, movetime: m === "waktu" ? (movetime ?? 4000) : null });
  }

  function kembalikanBawaan() {
    const n = 8;
    setDepthMentah(String(n));
    setDepth(n);
    tulis("kedalaman", n);
    ubahOpsi?.({
      hash: opsiBawaan?.hash ?? 32,
      skill: null,
      movetime: null,
      mode: "kedalaman",
      nodes: opsiBawaan?.nodes ?? 250000,
      multiPv: opsiBawaan?.multiPv ?? 3,
      limitStrength: false,
      elo: opsiBawaan?.elo ?? RENTANG_ELO.bawaan,
    });
  }

  return (
    <section>
      {didukung ? null : (
        <p className="mx-3 mb-2 rounded-borderRoundness bg-backgroundBoxBox p-2 text-sm text-foregroundGrey">
          {t("analisa.status.tanpaWasm")}
        </p>
      )}

      <div className="flex items-center gap-3 rounded-borderRoundness border border-backgroundBoxBoxHighlighted bg-backgroundBoxBox p-3">
        <Gambar
          src={gambar("/images/stockfish.webp")}
          alt="Stockfish"
          width={48}
          height={48}
          className="h-12 w-12 shrink-0 rounded-[0.25rem] border border-border object-cover"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-bold text-foreground">{labelMesin}</span>
          <span className="truncate text-xs text-foregroundGrey">{namaBerkas}</span>
        </div>
        <div className="flex shrink-0 flex-row gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold uppercase text-foregroundGrey">{t("analisa.pengaturan.versiMesin")}</span>
            <span className="text-sm font-bold text-foreground">{versiMesin}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold uppercase text-foregroundGrey">{t("analisa.pengaturan.kedalaman")}</span>
            <span className="text-sm font-bold text-foreground">{depth}</span>
          </div>
        </div>
      </div>
      {aktif?.keterangan ? <p className="mt-2 text-xs leading-5 text-foregroundGrey">{t(aktif.keterangan)}</p> : null}

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="h-px flex-1 bg-border" />
          <span className="text-xs font-bold text-foregroundGrey">{t("analisa.pengaturan.umum")}</span>
          <span className="h-px flex-1 bg-border" />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {status === "mati" || status === "gagal" ? (
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    siapkan().catch((error) => {
                      console.error("Gagal menyiapkan engine analisis:", error);
                    });
                  }}
                  className="w-full h-9 rounded-borderRoundness bg-backgroundBoxBox hover:bg-backgroundBoxBoxHover font-bold text-sm transition-colors"
                >
                  {status === "gagal" ? t("analisa.status.cobaLagi") : t("analisa.status.muat")}
                </button>
                {status === "gagal" && galat ? <p className="text-xs text-highlightMiss break-words">{t("analisa.status.gagal")} — {aktif?.label}</p> : null}
              </div>
            ) : null}
            {!siapDipakai && status === "memuat" ? (
              <p className="text-xs text-foregroundGrey animate-[pulse_1.25s_cubic-bezier(0.4,_0,_0.6,_1)_infinite]">{t("analisa.status.memuat")}</p>
            ) : null}
          </div>
          <Gambar
            src={gambar("/images/stockfish.webp")}
            alt="Stockfish"
            width={96}
            height={96}
            className="h-24 w-24 shrink-0 rounded-[0.4rem] border border-border object-cover"
          />
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor={modeId} className="text-xs font-bold text-foregroundGrey">{t("analisa.pengaturan.modeCari")}</label>
            <PilihRingkas
              id={modeId}
              ariaLabel={t("analisa.pengaturan.modeCari")}
              lebar="w-full"
              nilai={mode}
              pilihan={[
                { id: "kedalaman", label: t("analisa.pengaturan.modeKedalaman") },
                { id: "waktu", label: t("analisa.pengaturan.modeWaktu") },
                { id: "node", label: t("analisa.pengaturan.modeNode") },
              ]}
              onChange={gantiMode}
              labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
              labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
            />
          </div>
          {mode === "kedalaman" ? (
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor={depthId} className="text-xs font-bold text-foregroundGrey">{t("analisa.pengaturan.kedalaman")}</label>
            <div className="flex h-8 [@media(pointer:coarse)]:h-14 items-stretch overflow-hidden rounded-borderRoundness border border-border bg-backgroundDropdown transition-colors hover:border-foregroundGrey focus-within:border-backgroundBoxBoxHighlightedHover">
              <input
                id={depthId}
                type="number"
                min={MIN_D}
                max={MAX_D}
                value={depthMentah}
                onChange={(e) => {
                  const teks = e.target.value;
                  setDepthMentah(teks);
                  // Izinkan kosong (untuk Backspace) dan biarkan user
                  // mengetik; hanya simpan bila teks berupa angka
                  // finite dalam rentang. Angka di luar rentang
                  // sengaja tidak di-clamp saat mengetik (mis. '2'
                  // yang ingin jadi '20') — clamp dilakukan saat
                  // blur / saat nilai sudah final.
                  if (teks.trim() === "") return;
                  const n = Number(teks);
                  if (!Number.isFinite(n)) return;
                  if (n >= MIN_D && n <= MAX_D && String(Math.round(n)) === teks.trim()) {
                    simpanKedalaman(n);
                  }
                }}
                onBlur={() => {
                  // Saat keluar dari field, pastikan value yang
                  // tampil = angka tersimpan yang sah (rentang
                  // [MIN_D..MAX_D]). Jika pengguna menutup dengan
                  // teks kosong atau angka tak valid, kembalikan ke
                  // depth terakhir. Jika angka di luar batas (mis.
                  // '200'), clamp ke MAX_D/MIN_D.
                  const teks = depthMentah.trim();
                  if (teks === "") {
                    setDepthMentah(String(depth));
                    return;
                  }
                  let n = Math.round(Number(teks));
                  if (!Number.isFinite(n)) n = depth;
                  n = Math.min(MAX_D, Math.max(MIN_D, n));
                  if (n !== depth) simpanKedalaman(n);
                  else setDepthMentah(String(n));
                }}
                inputMode="numeric"
                step={1}
                className="angka-input min-w-0 flex-1 bg-transparent px-2.5 text-[13px] font-medium [@media(pointer:coarse)]:text-[15px] tabular-nums text-foreground outline-none"
              />
              <div className="m-px flex shrink-0 flex-col overflow-hidden rounded-[3px] border border-border bg-backgroundBoxBox">
                <button
                  type="button"
                  data-stepper="true"
                  aria-label={`${t("analisa.pengaturan.naikkan")} ${t("analisa.pengaturan.kedalaman")}`}
                  aria-controls={depthId}
                  disabled={depth >= MAX_D}
                  onClick={() => geserKedalaman(1)}
                  className={`${kelasPanahKedalaman} border-b border-border`}
                >
                  <ChevronElo arah="atas" />
                </button>
                <button
                  type="button"
                  data-stepper="true"
                  aria-label={`${t("analisa.pengaturan.turunkan")} ${t("analisa.pengaturan.kedalaman")}`}
                  aria-controls={depthId}
                  disabled={depth <= MIN_D}
                  onClick={() => geserKedalaman(-1)}
                  className={kelasPanahKedalaman}
                >
                  <ChevronElo arah="bawah" />
                </button>
              </div>
            </div>
          </div>
          ) : null}
          {mode === "waktu" ? (
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor={waktuId} className="text-xs font-bold text-foregroundGrey">{t("analisa.pengaturan.batasWaktu")}</label>
            <PilihRingkas
              id={waktuId}
              ariaLabel={t("analisa.pengaturan.batasWaktu")}
              lebar="w-full"
              nilai={String(movetime === null ? 4000 : movetime)}
              pilihan={(movetime === null || PILIHAN_WAKTU.includes(movetime) ? PILIHAN_WAKTU : [movetime, ...PILIHAN_WAKTU]).map((n) => ({ id: String(n), label: `${n / 1000} s` }))}
              onChange={(id) => ubahOpsi?.({ movetime: Number(id) })}
              labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
              labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
            />
          </div>
          ) : null}
          {mode === "node" ? (
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor={nodeId} className="text-xs font-bold text-foregroundGrey">{t("analisa.pengaturan.batasNode")}</label>
            <PilihRingkas
              id={nodeId}
              ariaLabel={t("analisa.pengaturan.batasNode")}
              lebar="w-full"
              nilai={String(nodes)}
              pilihan={(PILIHAN_NODE.includes(nodes) ? PILIHAN_NODE : [nodes, ...PILIHAN_NODE]).map((n) => ({ id: String(n), label: labelNode(n) }))}
              onChange={(id) => ubahOpsi?.({ nodes: Number(id) })}
              labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
              labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
            />
          </div>
          ) : null}
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor={hashId} className="text-xs font-bold text-foregroundGrey">{t("analisa.pengaturan.hashMb")}</label>
            <PilihRingkas
              id={hashId}
              ariaLabel={t("analisa.pengaturan.hashMb")}
              lebar="w-full"
              nilai={String(hashMb)}
              pilihan={(PILIHAN_HASH.includes(hashMb) ? PILIHAN_HASH : [hashMb, ...PILIHAN_HASH]).map((n) => ({ id: String(n), label: String(n) }))}
              onChange={(id) => ubahOpsi?.({ hash: Number(id) })}
              labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
              labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor={skillId} className="text-xs font-bold text-foregroundGrey">{t("analisa.pengaturan.skill")}</label>
            <PilihRingkas
              id={skillId}
              ariaLabel={t("analisa.pengaturan.skill")}
              lebar="w-full"
              nilai={skill === null ? "bawaan" : String(skill)}
              pilihan={[{ id: "bawaan", label: t("analisa.pengaturan.skillBawaan") }, ...Array.from({ length: 21 }, (_, n) => ({ id: String(n), label: String(n) }))]}
              onChange={(id) => ubahOpsi?.({ skill: id === "bawaan" ? null : Number(id) })}
              labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
              labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={multiPvId} className="text-xs font-bold text-foregroundGrey">{t("analisa.papanAnalisis.baris")}</label>
          <PilihRingkas
            id={multiPvId}
            ariaLabel={t("analisa.papanAnalisis.baris")}
            lebar="w-[calc(50%-6px)]"
            nilai={String(opsi?.multiPv ?? 3)}
            pilihan={[1, 2, 3, 4, 5].map((n) => ({ id: String(n), label: String(n) }))}
            onChange={(id) => ubahOpsi?.({ multiPv: Number(id) })}
            labelNaik={t("analisa.pengaturan.opsiSebelumnya")}
            labelTurun={t("analisa.pengaturan.opsiBerikutnya")}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={eloId} className="text-xs font-bold text-foregroundGrey">{t("analisa.pengaturan.batasiElo")}</label>
          {/* Checkbox di depan input dan sejajar horizontal. Total baris tetap
              selebar satu kolom grid Kedalaman. */}
          <div className="flex w-[calc(50%-6px)] items-center gap-2">
            <input
              id={eloId}
              type="checkbox"
              checked={limitStrength}
              onChange={(e) => ubahOpsi?.({ limitStrength: e.target.checked })}
              aria-label={t("analisa.pengaturan.batasiElo")}
              className="h-[30px] w-[30px] shrink-0 cursor-pointer rounded-borderRoundness border border-border bg-backgroundDropdown accent-backgroundBoxBoxHighlighted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-backgroundBoxBoxHighlighted"
            />
            <div className="flex h-[30px] min-w-0 flex-1 items-stretch overflow-hidden rounded-borderRoundness border border-border bg-backgroundDropdown transition-colors focus-within:border-backgroundBoxBoxHighlightedHover">
              <input
                id={eloNilaiId}
                type="number"
                min={RENTANG_ELO.min}
                max={RENTANG_ELO.max}
                step={10}
                disabled={!limitStrength}
                value={eloMentah}
                aria-label={t("analisa.pengaturan.elo")}
                onChange={(e) => {
                  setEloMentah(e.target.value);
                  const n = Number(e.target.value);
                  if (e.target.value !== "" && Number.isFinite(n) && n >= RENTANG_ELO.min && n <= RENTANG_ELO.max) simpanElo(n);
                }}
                onBlur={() => {
                  const n = Number(eloMentah);
                  const sah = eloMentah !== "" && Number.isFinite(n) ? Math.min(RENTANG_ELO.max, Math.max(RENTANG_ELO.min, Math.round(n))) : elo;
                  setEloMentah(String(sah));
                  simpanElo(sah);
                }}
                className="angka-input min-w-0 flex-1 bg-transparent px-2 text-sm tabular-nums text-foreground outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
              <div className="m-px flex w-6 shrink-0 flex-col overflow-hidden rounded-[3px] border border-border bg-backgroundBoxBox">
                <button
                  type="button"
                  data-stepper="true"
                  aria-label={t("analisa.pengaturan.naikkan")}
                  disabled={!limitStrength}
                  onClick={() => geserElo(10)}
                  className="flex flex-1 items-center justify-center border-b border-border text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground focus-visible:bg-backgroundBoxBoxHover focus-visible:text-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronElo arah="atas" />
                </button>
                <button
                  type="button"
                  data-stepper="true"
                  aria-label={t("analisa.pengaturan.turunkan")}
                  disabled={!limitStrength}
                  onClick={() => geserElo(-10)}
                  className="flex flex-1 items-center justify-center text-foregroundGrey transition-colors hover:bg-backgroundBoxBoxHover hover:text-foreground focus-visible:bg-backgroundBoxBoxHover focus-visible:text-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronElo arah="bawah" />
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            onClick={kembalikanBawaan}
            className="h-[30px] rounded-borderRoundness border border-border bg-backgroundBoxBoxHover px-3 text-xs font-bold text-foreground transition-colors"
          >
            {t("analisa.pengaturan.reset")}
          </button>
        </div>
      </div>
    </section>
  );
});

// Progress/gerakan papan tidak boleh membangun ulang kartu engine. Pilih
// kedalaman saja sebelum melewati batas memo.
function PengaturanMesin() {
  const { idEngine, status, galat, siapkan, didukung, opsi, opsiBawaan, ubahOpsi } = useMesin();
  const analyzeContext = useContext(AnalyzeContext);
  const [depth, setDepth] = analyzeContext.depth;
  return <IsiPengaturanMesin idEngine={idEngine} status={status} galat={galat} siapkan={siapkan} didukung={didukung} opsi={opsi} opsiBawaan={opsiBawaan} ubahOpsi={ubahOpsi} depth={depth} setDepth={setDepth} />;
}

export default memo(PengaturanMesin);
