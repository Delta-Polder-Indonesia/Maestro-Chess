// Adapter aset Maestro untuk markup UI ChessClub (MIT).
import { createContext, useContext } from "react";
import { RepertoarBack as Back } from "../../components/svg/index.js";
import PapanRepertoar from "./PapanRepertoar.jsx";
export { Back };
export { default as PapanStatis } from "./PapanStatis.jsx";
export { SimpulPohon } from "./SimpulPohon.jsx";
export const KonteksRepertoarAktif = createContext(true);

export function PapanTekaTeki({ orientasi, warna, ...props }) {
  const aktif = useContext(KonteksRepertoarAktif);
  return <PapanRepertoar {...props} warna={warna ?? orientasi ?? "w"} aktif={aktif} />;
}
