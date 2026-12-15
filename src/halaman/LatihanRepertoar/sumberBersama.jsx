// Adapter aset Maestro untuk markup UI ChessClub (MIT).
import { createContext, useContext } from "react";
import { RepertoarBack as Back } from "../../components/svg/index.js";
import PapanRepertoar from "./PapanRepertoar.jsx";
export { Back };
export { default as PapanStatis } from "./PapanStatis.jsx";
export const KonteksRepertoarAktif = createContext(true);

export function PapanTekaTeki({ fen, orientasi, langkahAkhir, terkunci, onJatuh, tanda, onTandaPetak, onTandaPanah, onHapusTanda }) {
  const aktif = useContext(KonteksRepertoarAktif);
  // Penanda berasal dari state fitur (useTandaBantu di hook) supaya
  // hapusSemuaTanda() pada pergantian kartu/soal benar-benar membersihkan
  // papan; tanpa props ini papan memakai state internalnya (mode bawaan).
  const kontrolTanda = tanda
    ? { tanda, tandaPetak: onTandaPetak, tandaPanah: onTandaPanah, hapusSemuaTanda: onHapusTanda }
    : null;
  return <PapanRepertoar fen={fen} warna={orientasi} aktif={aktif} terkunci={terkunci} langkahAkhir={langkahAkhir} onLangkah={(m) => onJatuh?.(m.from, m.to)} kontrolTanda={kontrolTanda} />;
}
