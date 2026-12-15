import { buatPemuatJsx } from "./bantuImporJsx.mjs";

export function muatCoronation(dependencies) {
  return buatPemuatJsx({
    "src/components/svg/index.js": dependencies["../../../../components/svg/index.js"],
    "src/components/ui/index.js": dependencies["../../../../components/ui/index.js"],
    "src/lib/asets.js": dependencies["../../../../lib/asets.js"],
  })("src/halaman/Analisa/komponen/game/komponen/index.js");
}
