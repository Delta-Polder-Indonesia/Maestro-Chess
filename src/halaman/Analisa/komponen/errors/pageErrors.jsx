/* Port dari Brilliant-Chess (MIT, © 2025 Delo) — jangan sunting massal tanpa cek README. */
import { useContext, useMemo } from "react";
import { ErrorsContext } from "../../../../modul/sesi/galat.js";
import { useI18n } from "../../../../lib/i18n.jsx";
import Notifikasi from "../../../../components/ui/Notifikasi.jsx";

function PageError({ error, onTutup }) {
  const { t } = useI18n();
  const pesan = useMemo(() => ({
    judul: error.description ? error.title : undefined,
    teks: error.description || error.title,
    jenis: error.type === "error" ? "gagal" : "peringatan",
  }), [error]);
  return <Notifikasi pesan={pesan} persisten={error.persisten} labelTutup={t("analisa.status.tutupPeringatan")} onTutup={onTutup} />;
}

export default function PageErrors() {
  const [errors, setErrors] = useContext(ErrorsContext).errors;
  return <>{errors.map((error) => <PageError key={error.errorKey} error={error}
    onTutup={() => setErrors((prev) => prev.filter((item) => item.errorKey !== error.errorKey))}
  />)}</>;
}
