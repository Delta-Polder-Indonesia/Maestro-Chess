import { useTranslation } from "react-i18next";
import { Sheet } from "../../components/ui/permainan.js";

/** The bot game uses the modal sheet: Cancel takes focus and only the red action resigns. */
export default function ResignDialog({ open, onConfirm, onCancel }) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onClose={onCancel} title={t("play.resign")}>
      <p className="mb-4 text-fg-2 text-pretty">{t("play.confirmResign")}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn flex-1" onClick={onCancel} data-autofocus>
          {t("common.cancel")}
        </button>
        <button type="button" className="btn btn-danger flex-1" onClick={onConfirm}>
          {t("play.resign")}
        </button>
      </div>
    </Sheet>
  );
}
