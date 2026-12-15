import React from "react";
import { createRequire } from "node:module";
import { buatPemuatJsx } from "./bantuImporJsx.mjs";
const require = createRequire(import.meta.url);

// Uji caller memakai kebijakan komponen asli; hanya portal/primitive DOM ditiru.
export const NotifikasiUji = buatPemuatJsx({
  "src/components/ui/NotifikasiSudut.jsx": { default: ({ children }) => React.createElement("div", { "data-uji": "notifikasi-sudut-tiruan" }, children) },
}, { "lucide-react": require("lucide-react") })("src/components/ui/Notifikasi.jsx").default;

export function buatDialogKonfirmasi(primitives) {
  return buatPemuatJsx({ "src/components/ui/alert-dialog.jsx": primitives })("src/components/ui/DialogKonfirmasi.jsx");
}
