import { useI18n } from "../../../lib/i18n.jsx";
import DialogPromosiBersama from "../../../components/chess/DialogPromosi.jsx";

export default function DialogPromosi(props) {
  const { t } = useI18n();
  return <DialogPromosiBersama {...props} t={t} />;
}
