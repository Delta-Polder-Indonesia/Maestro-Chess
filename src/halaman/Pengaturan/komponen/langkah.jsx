/* Tab Pengaturan → Langkah: notasi langkah dan Move Feedback (paket PeshkaChess).
   "Panah Berantai" dan sakelar panah lain pindah ke tab Pengaturan → Panah. */
import { ConfigContext, tulis } from "../../../modul/sesi/preferensi.js";
import { memo, useContext } from "react";
import { useI18n } from "../../../lib/i18n.jsx";
import { BarisPengaturan, SakelarPengaturan } from "./index.js";
import { PilihRingkas } from "../../../components/ui/index.js";
// Fallback konteks beridentitas stabil agar memo IsiLangkah tidak bocor.
const SETTER_KOSONG = () => {};
const BAWAAN_NOTASI = ["letters", SETTER_KOSONG];
const BAWAAN_TUJUAN_BIDAK = [true, SETTER_KOSONG];
const OPSI_NOTASI = ["letters", "symbols", "lan"];
const IsiLangkah = memo(function IsiLangkah({ moveNotation, setMoveNotation, tujuanBidak, setTujuanBidak, cocok = () => true, deskripsi = () => null }) {
  const { t } = useI18n();
  // Tier 2: notasi daftar langkah (letters/symbols/lan).
  function changeMoveNotation(nilai) {
    const sah = OPSI_NOTASI.includes(nilai) ? nilai : "letters";
    setMoveNotation(sah);
    tulis("moveNotation", sah);
  }
  const labelNotasi = t("analisa.pengaturan.notasiLangkah");
  const labelTujuanBidak = t("analisa.pengaturan.tujuanBidak");
  const pilihanNotasi = OPSI_NOTASI.map((o) => ({ id: o, label: t(`analisa.pengaturan.notasi.${o === "letters" ? "huruf" : o === "symbols" ? "simbol" : "lan"}`) }));
  function toggleTujuanBidak() {
    const baru = !tujuanBidak;
    tulis("tujuanBidak", String(Number(baru)));
    setTujuanBidak(baru);
  }
  return <section>
    {cocok("notasiLangkah", labelNotasi) ? <BarisPengaturan
      judul={<span className="text-[13.5px] font-medium text-foreground">{labelNotasi}</span>}
      deskripsi={deskripsi("notasiLangkah")}
    >
      <PilihRingkas ariaLabel={labelNotasi} lebar="w-[160px]" nilai={OPSI_NOTASI.includes(moveNotation) ? moveNotation : "letters"} pilihan={pilihanNotasi} onChange={changeMoveNotation} labelNaik={t("analisa.pengaturan.opsiSebelumnya")} labelTurun={t("analisa.pengaturan.opsiBerikutnya")} />
    </BarisPengaturan> : null}
    {cocok("tujuanBidak", labelTujuanBidak) ? <BarisPengaturan
      judul={<span className="text-[13.5px] font-medium text-foreground">{labelTujuanBidak}</span>}
      deskripsi={deskripsi("tujuanBidak")}
    >
      <SakelarPengaturan checked={tujuanBidak} onCheckedChange={toggleTujuanBidak} aria-label={labelTujuanBidak} />
    </BarisPengaturan> : null}
        </section>;
});

function Langkah({ cocok, deskripsi }) {
  const config = useContext(ConfigContext);
  const [moveNotation, setMoveNotation] = config.moveNotation ?? BAWAAN_NOTASI;
  const [tujuanBidak, setTujuanBidak] = config.tujuanBidak ?? BAWAAN_TUJUAN_BIDAK;
  return <IsiLangkah moveNotation={moveNotation} setMoveNotation={setMoveNotation} tujuanBidak={tujuanBidak} setTujuanBidak={setTujuanBidak} cocok={cocok} deskripsi={deskripsi} />;
}
export default memo(Langkah);
