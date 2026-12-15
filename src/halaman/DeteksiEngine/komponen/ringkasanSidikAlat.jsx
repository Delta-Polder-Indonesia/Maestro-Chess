import { useI18n } from "../../../lib/i18n.jsx";

/*
 * Kartu sidik alat bantu live (overlay saran langkah) di layar Deteksi Engine.
 *
 * Berbeda dari `ringkasanAntiCheat.jsx` yang merangkum skor kecurigaan inti,
 * kartu ini hanya menampilkan SINYAL TINJAUAN TAMBAHAN: apakah pola waktu
 * pikir dan pemilihan langkah pemain cocok dengan cara kerja alat overlay
 * seperti Titan Chess. Kebijakan warna memakai token yang sama (hijau → kuning
 * → merah) supaya satu bahasa warna berlaku di seluruh halaman Analisa.
 *
 * WAJIB: kartu ini tidak boleh muncul tanpa `analisa.antiCheat.sidik.catatanPenutup`.
 * PGN tidak memuat bukti ekstensi terpasang, jadi setiap angka di sini adalah
 * indikasi statistik untuk ditinjau manusia — bukan bukti, bukan tuduhan.
 */
const KELAS_LEVEL = {
  rendah: "text-highlightBest",
  sedang: "text-highlightInaccuracy",
  tinggi: "text-highlightBlunder",
};

function BarisSidik({ label, nilai, kelas }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[13px]">
      <span className="text-foregroundGrey">{label}</span>
      <span className={`font-bold ${kelas ?? "text-foreground"}`}>{nilai}</span>
    </div>
  );
}

export default function RingkasanSidikAlat({ sidik }) {
  const { t } = useI18n();
  if (!sidik || sidik.level === "tidakAda") return null;

  const persen = (n) => (Number.isFinite(n) ? `${Math.round(n * 100)}%` : "-");
  const selisihPoin = (n) => (Number.isFinite(n) ? `${(n * 100).toFixed(1)} poin` : "-");
  const detik = (n) => (Number.isFinite(n) ? `${n} dtk` : "-");
  const m = sidik.metrik ?? {};
  const pola = Array.isArray(sidik.pola) ? sidik.pola : [];

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-foregroundGrey">{t("analisa.antiCheat.sidik.judul")}</span>
        <span className={`text-xs font-bold ${KELAS_LEVEL[sidik.level] ?? "text-foregroundGrey"}`}>
          {t(`analisa.antiCheat.level.${sidik.level}`)}
        </span>
      </div>

      <div className="flex items-end justify-between">
        <span className="text-2xl font-bold leading-none text-foreground">
          {Number.isFinite(sidik.skorSidik) ? sidik.skorSidik : "-"}
        </span>
        <span className="text-[11px] text-foregroundGrey">
          {t("analisa.antiCheat.sidik.sampel", {
            partai: sidik.jumlahPartai ?? 0,
            langkah: sidik.jumlahLangkah ?? 0,
          })}
        </span>
      </div>

      <p className="text-xs leading-4 text-foregroundGrey">{t("analisa.antiCheat.sidik.caraKerja")}</p>

      {pola.length ? (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-foregroundGrey">{t("analisa.antiCheat.sidik.polaJudul")}</span>
          <ul className="flex flex-col gap-1 text-xs leading-4 text-foreground">
            {pola.map((kunci) => (
              <li key={kunci} className="flex gap-1.5">
                <span className="text-highlightInaccuracy">•</span>
                <span>{t(`analisa.antiCheat.sidik.pola.${kunci}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <BarisSidik label={t("analisa.antiCheat.sidik.metrik.jedaKhas")} nilai={persen(m.jeda?.porsiKhas)} />
        <BarisSidik label={t("analisa.antiCheat.sidik.metrik.puncakJeda")} nilai={persen(m.jeda?.puncak)} />
        <BarisSidik label={t("analisa.antiCheat.sidik.metrik.top1")} nilai={persen(m.pilihan?.top1)} />
        <BarisSidik
          label={t("analisa.antiCheat.sidik.metrik.selisihSulit")}
          nilai={selisihPoin(m.pilihan?.selisih)}
          kelas={Number.isFinite(m.pilihan?.selisih) && m.pilihan.selisih >= 0 ? "text-highlightBlunder" : "text-highlightBest"}
        />
        <BarisSidik label={t("analisa.antiCheat.sidik.metrik.instan")} nilai={persen(m.instan?.porsi)} />
      </div>

      {Array.isArray(sidik.catatan) && sidik.catatan.length ? (
        <div className="flex flex-col gap-1">
          {sidik.catatan.map((kunci) => (
            <p key={kunci} className="text-[11px] leading-4 text-foregroundGrey">
              {t(`analisa.antiCheat.sidik.catatan.${kunci}`)}
            </p>
          ))}
        </div>
      ) : null}

      {Array.isArray(sidik.jejak) && sidik.jejak.length ? (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-foregroundGrey">{t("analisa.antiCheat.sidik.jejakJudul")}</span>
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="border-b border-border text-foregroundGrey">
                <th className="py-0.5 font-bold">{t("analisa.antiCheat.sidik.jejakLangkah")}</th>
                <th className="py-0.5 text-right font-bold">{t("analisa.antiCheat.sidik.jejakWaktu")}</th>
                <th className="py-0.5 text-right font-bold">{t("analisa.antiCheat.sidik.jejakPeringkat")}</th>
                <th className="py-0.5 text-right font-bold">{t("analisa.antiCheat.sidik.jejakAlasan")}</th>
              </tr>
            </thead>
            <tbody>
              {sidik.jejak.map((j) => (
                <tr key={`${j.partaiId ?? "x"}-${j.indeks}`} className="border-b border-border/50">
                  <td className="py-0.5 text-foreground">
                    {j.nomor}.{j.warna === "w" ? "" : ".."} {j.san}
                  </td>
                  <td className="py-0.5 text-right text-foregroundGrey">{detik(j.detik)}</td>
                  <td className="py-0.5 text-right text-foregroundGrey">{Number.isFinite(j.peringkat) ? j.peringkat : "-"}</td>
                  <td className="py-0.5 text-right text-foregroundGrey">
                    {t(`analisa.antiCheat.sidik.alasan.${j.alasan}`)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <p className="text-xs leading-4 font-bold text-highlightBlunder">{t("analisa.antiCheat.sidik.catatanPenutup")}</p>
    </div>
  );
}
