/**
 * Layar bermain varian — dua pemain di satu perangkat. Papan interaktif di
 * kiri, panel status + daftar langkah + kendali di kanan; pada layar sempit
 * menumpuk. Seluruh aturan berjalan di pekerja ffish (lihat modul/variasi);
 * komponen ini hanya memetakan petak ke langkah UCI dan menampilkan fakta
 * snap. Tidak ada penyimpanan — partai hidup selama layar terbuka.
 */
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { ConfigContext } from "../../../modul/sesi/preferensi.js";
import { useSuara } from "../../../lib/suara.js";
import { tentukanAkhir } from "../../../modul/variasi/index.js";
import { usePermainan } from "../usePermainan.js";
import PapanVariasi from "./PapanVariasi.jsx";
import PromosiVariasi from "./PromosiVariasi.jsx";

const kelasTombol =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-border bg-backgroundBox px-3 py-2 text-[13px] font-medium text-foreground hover:bg-backgroundBoxBox focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted disabled:cursor-default disabled:opacity-50";

function isi(teks, pengganti) {
  return Object.entries(pengganti).reduce((hasil, [kunci, nilai]) => hasil.replace(`{${kunci}}`, nilai), teks);
}

export default function LayarMain({ varian, ui, klien, onKembali }) {
  const main = ui.main;
  const teksNama = ui.v[varian.id].nama;
  const { snap, sibuk, galat, akhir, buatBaru, langkah, mundur } = usePermainan(varian, klien);
  const [terpilih, setTerpilih] = useState(null);
  const [promosi, setPromosi] = useState(null);
  const [orientasi, setOrientasi] = useState("w");
  const [konfirmasi, setKonfirmasi] = useState(false);
  const config = useContext(ConfigContext);
  const { mainkanLangkah } = useSuara();
  const daftarRef = useRef(null);

  useEffect(() => {
    const elemen = daftarRef.current;
    if (elemen) elemen.scrollTop = elemen.scrollHeight;
  }, [snap?.ply]);

  const petaTujuan = useMemo(() => {
    const peta = new Map();
    for (const langkahPapan of snap?.langkah ?? []) {
      if (!peta.has(langkahPapan.dari)) peta.set(langkahPapan.dari, []);
      peta.get(langkahPapan.dari).push(langkahPapan);
    }
    return peta;
  }, [snap]);

  async function jalankan(uci) {
    setTerpilih(null);
    const hasil = await langkah(uci);
    if (!hasil) return;
    const { snap: snapBaru, pindah } = hasil;
    const akhirBaru = tentukanAkhir(snapBaru, varian);
    const gameLike = {
      // Menang varian apa pun (termasuk tujuan) berbunyi akhir permainan;
      // remis mengikuti cabang `isGameOver` pemutar suara repo.
      isCheckmate: () => akhirBaru.pemenang !== null,
      isGameOver: () => snapBaru.selesai,
      isCheck: () => (snapBaru.skak?.length ?? 0) > 0,
    };
    if (config?.boardSounds?.[0] ?? true) mainkanLangkah(pindah, gameLike);
  }

  function onPetak(petak) {
    if (sibuk || !snap || akhir.selesai) return;
    if (terpilih) {
      const kandidat = (petaTujuan.get(terpilih) ?? []).filter((l) => l.ke === petak);
      if (kandidat.length) {
        const opsi = [...new Set(kandidat.map((l) => l.promosi).filter(Boolean))];
        if (opsi.length) {
          setPromosi({ dari: terpilih, ke: petak, opsi });
          return;
        }
        jalankan(terpilih + petak);
        return;
      }
    }
    setTerpilih(petaTujuan.has(petak) ? petak : null);
  }

  const barisLangkah = [];
  for (let i = 0; i < (snap?.sans.length ?? 0); i += 2) {
    barisLangkah.push({ no: Math.floor(i / 2) + 1, putih: snap.sans[i], hitam: snap.sans[i + 1] ?? null });
  }

  const warnaGiliran = snap?.giliran === "b" ? main.hitam : main.putih;
  let status;
  if (galat) status = { teks: main.gagalAturan, nada: "galat" };
  else if (!snap) status = { teks: main.memuat, nada: "netral" };
  else if (akhir.selesai) {
    status = akhir.pemenang
      ? {
          teks: isi(akhir.pemenang === "w" ? main.statusPutihMenang : main.statusHitamMenang, {
            alasan: main.alasan[akhir.alasan] ?? main.alasan.varian,
          }),
          nada: "menang",
        }
      : {
          teks: isi(main.statusSeri, { alasan: main.alasan[akhir.alasan] ?? main.alasan.remis }),
          nada: "seri",
        };
  } else if (snap.skak.length) status = { teks: main.skak, nada: "skak" };
  else status = { teks: isi(main.giliran, { warna: warnaGiliran }), nada: "netral" };

  return (
    <>
      <div>
        <button type="button" data-uji="varian-kembali-main" onClick={onKembali} className={kelasTombol}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          {ui.kembali}
        </button>
      </div>
      <h2 className="sr-only">{isi(main.judul, { nama: teksNama })}</h2>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="w-full min-w-0 max-w-[760px] shrink-0">
          <PapanVariasi
            fen={snap?.fen ?? varian.fen}
            bidak={varian.bidak}
            tanda={varian.tanda ?? []}
            langkah={snap?.langkah ?? []}
            orientasi={orientasi}
            terpilih={terpilih}
            terakhir={snap?.terakhir ?? null}
            skak={snap?.skak ?? []}
            onPetak={onPetak}
            disabled={!snap || sibuk || akhir.selesai}
            label={`${teksNama} — ${main.papanLabel}`}
            namaPetakTeks={(petak, jenis) => (jenis ? `${ui.bidak[jenis] ?? jenis} ${petak}` : petak)}
          />
        </div>
        <aside className="flex w-full min-w-0 flex-col gap-4 lg:w-[340px]">
          <div
            data-uji="varian-status"
            data-nada={status.nada}
            className={`rounded-[6px] border px-3 py-2 text-sm font-medium ${
              status.nada === "galat"
                ? "border-[#d04040]/50 bg-[#d04040]/10 text-[#d04040]"
                : status.nada === "menang" || status.nada === "seri"
                  ? "border-borderHighlighted bg-backgroundBoxBox text-foreground"
                  : "border-border bg-backgroundBox text-foreground"
            }`}
            role={status.nada === "galat" ? "alert" : "status"}
          >
            {status.teks}
            {galat ? (
              <button type="button" data-uji="varian-coba-lagi" onClick={() => buatBaru()} className={`${kelasTombol} ml-2`}>
                {main.cobaLagi}
              </button>
            ) : null}
          </div>

          <div className="rounded-[6px] border border-border bg-backgroundBox">
            <h3 className="border-b border-border px-3 py-2 text-[13px] font-semibold text-foreground">{main.daftarLangkah}</h3>
            <ol ref={daftarRef} data-uji="varian-daftar-langkah" className="max-h-[240px] min-h-[72px] overflow-y-auto px-3 py-2 text-sm">
              {barisLangkah.length === 0 ? (
                <li className="text-foregroundGrey">{main.belumAdaLangkah}</li>
              ) : (
                barisLangkah.map((baris) => (
                  <li key={baris.no} className="flex gap-3 tabular-nums">
                    <span className="w-6 shrink-0 text-foregroundGrey">{baris.no}.</span>
                    <span className="w-14 text-foreground">{baris.putih}</span>
                    <span className="w-14 text-foreground">{baris.hitam ?? ""}</span>
                  </li>
                ))
              )}
            </ol>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-uji="varian-mundur"
              onClick={() => {
                setTerpilih(null);
                setPromosi(null);
                mundur(1);
              }}
              disabled={sibuk || !snap || snap.ply === 0}
              className={kelasTombol}
            >
              {main.mundur}
            </button>
            <button
              type="button"
              data-uji="varian-balik"
              onClick={() => setOrientasi((arah) => (arah === "w" ? "b" : "w"))}
              className={kelasTombol}
            >
              {main.balik}
            </button>
            <button
              type="button"
              data-uji="varian-partai-baru"
              onClick={() => {
                if (!konfirmasi) {
                  setKonfirmasi(true);
                  setTimeout(() => setKonfirmasi(false), 4000);
                  return;
                }
                setKonfirmasi(false);
                setTerpilih(null);
                setPromosi(null);
                buatBaru();
              }}
              disabled={sibuk}
              className={kelasTombol}
            >
              {konfirmasi ? main.konfirmasiBaru : main.partaiBaru}
            </button>
          </div>
        </aside>
      </div>

      <PromosiVariasi
        opsi={promosi?.opsi ?? []}
        warna={snap?.giliran ?? "w"}
        bidak={varian.bidak}
        teksJudul={main.promosiJudul}
        teksBatal={main.batal}
        onPilih={(huruf) => {
          const { dari, ke } = promosi;
          setPromosi(null);
          jalankan(dari + ke + huruf);
        }}
        onBatal={() => setPromosi(null)}
      />
    </>
  );
}
