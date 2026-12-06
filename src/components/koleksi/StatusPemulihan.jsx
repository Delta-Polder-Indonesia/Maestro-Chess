import { useEffect, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import { cobaPemulihan, langgananPemulihan, statusPemulihan } from "../../modul/koleksi/pemulihan.js";

/** Status bersama; retry menjalankan kembali pemeriksaan di bawah lock. */
export default function StatusPemulihan() {
  const { t } = useI18n();
  const [status, setStatus] = useState(statusPemulihan);
  const [mencoba, setMencoba] = useState(false);
  useEffect(() => {
    const perbarui = () => setStatus(statusPemulihan());
    const berhenti = langgananPemulihan(perbarui);
    perbarui();
    return berhenti;
  }, []);
  if (status !== "tertunda") return null;
  return <div role="alert" data-uji="pemulihan-snapshot-tertunda" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed">
    <p>{t("analisa.basisData.pemulihanTertunda")}</p>
    <button type="button" disabled={mencoba} className="mt-2 border border-current px-2 py-1" onClick={async () => {
      setMencoba(true);
      try { setStatus(await cobaPemulihan()); } catch { setStatus("tertunda"); } finally { setMencoba(false); }
    }}>{t("analisa.basisData.cobaPemulihan")}</button>
  </div>;
}
