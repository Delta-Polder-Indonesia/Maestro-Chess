/**
 * Papan interaktif varian: grid seluruh petak (semua ukuran papan) dengan
 * titik langkah, cincin pilihan, sorotan langkah terakhir, dan skak —
 * mengikuti konvensi papan CSS grid repo (bukan widget luar). Interaksi
 * klik/ketuk dua tahap: pilih bidak lalu petak tujuan; pemilihan promosi
 * ditangani panel terpisah sehingga varian dengan bidak promosi khusus
 * (A/C pada Capablanca) tetap didukung.
 *
 * Bentuk data mengikuti PapanPratinjau: `parsePosisi` menghasilkan
 * `{ lebar, tinggi, giliran, petak }` (petak urut FEN), tema dari
 * `boardThemes` lewat ConfigContext, dan bidak komposit lewat DASAR_BIDAK.
 */
import { useContext, useMemo } from "react";
import { urlBidak } from "../../../components/chess/index.js";
import { ConfigContext, boardThemes } from "../../../modul/sesi/preferensi.js";
import { parsePosisi, jenisBidak, DASAR_BIDAK } from "../logika.js";

export default function PapanVariasi({
  fen,
  bidak,
  tanda = [],
  langkah = [],
  orientasi = "w",
  terpilih = null,
  terakhir = null,
  skak = [],
  onPetak,
  disabled = false,
  label,
  // Nama aksesibilitas per petak disuplai layar (gabung teks bidak + petak).
  namaPetakTeks = (petak) => petak,
  className = "",
}) {
  const config = useContext(ConfigContext);
  const indeksTema = config?.boardTheme?.[0] ?? 0;
  const tema = boardThemes[indeksTema] ?? boardThemes[0];
  const set = config?.pieceSet?.[0];
  const posisi = useMemo(() => parsePosisi(fen), [fen]);

  const petaTujuan = useMemo(() => {
    const peta = new Map();
    if (!terpilih) return peta;
    for (const langkahTerpilih of langkah) {
      if (langkahTerpilih.dari !== terpilih) continue;
      if (!peta.has(terpilih)) peta.set(terpilih, []);
      peta.get(terpilih).push(langkahTerpilih.ke);
    }
    return peta;
  }, [langkah, terpilih]);

  const setTanda = useMemo(() => new Set(tanda), [tanda]);
  const setSkak = useMemo(() => new Set(skak), [skak]);
  const setTujuan = terpilih ? new Set(petaTujuan.get(terpilih) ?? []) : new Set();

  // Ukuran kisi mengikuti FEN: varian papan kecil (mikro, gardner, petty)
  // punya baris/berkas lebih sedikit daripada catur biasa.
  const nBaris = posisi.tinggi;
  const nKolom = posisi.lebar;
  const urutBaris = Array.from({ length: nBaris }, (_, i) => i);
  const urutKolom = Array.from({ length: nKolom }, (_, i) => i);
  const barisTampil = orientasi === "w" ? urutBaris : [...urutBaris].reverse();
  const kolomTampil = orientasi === "w" ? urutKolom : [...urutKolom].reverse();

  return (
    <div
      role="group"
      aria-label={label}
      data-testid="varian-papan"
      data-orientasi={orientasi}
      className={`relative inline-block w-full ${className}`}
    >
      <div
        className="grid w-full overflow-hidden rounded-[6px] border border-black/20 shadow-[0_2px_8px_rgba(0,0,0,0.18)]"
        style={{
          gridTemplateColumns: `repeat(${nKolom}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${nBaris}, minmax(0, 1fr))`,
          aspectRatio: `${nKolom} / ${nBaris}`,
          "--terang": tema.white,
          "--gelap": tema.black,
          "--sorot": tema.highlight ?? "#f7f769",
        }}
      >
        {barisTampil.flatMap((b) =>
          kolomTampil.map((k) => {
            // `petak` urut FEN: baris atas dulu, berkas kiri ke kanan.
            const isiPetak = posisi.petak[b * nKolom + k] ?? null;
            const petak = isiPetak?.sq ?? String.fromCharCode(97 + k) + String(nBaris - b);
            const jenis = isiPetak?.huruf ? jenisBidak(isiPetak.huruf, bidak) : null;
            const pasangan = jenis ? DASAR_BIDAK[jenis] : null;
            const dasar = jenis ? (pasangan ? pasangan[0] : isiPetak.huruf) : null;
            const kode = dasar ? (isiPetak?.warna === "w" ? dasar.toUpperCase() : dasar) : null;
            const src = kode ? urlBidak(set, kode) : null;
            const lencana = pasangan ? pasangan[1] : null;
            const srcLencana = lencana
              ? urlBidak(set, isiPetak?.warna === "w" ? lencana.toUpperCase() : lencana)
              : null;
            const gelap = isiPetak?.gelap ?? (b + k) % 2 === 1;
            const adaDiSini = setTujuan.has(petak);
            const dipilih = terpilih === petak;
            const terakhirDiSini = terakhir && (terakhir.dari === petak || terakhir.ke === petak);
            const dalamSkak = setSkak.has(petak);
            const nama = namaPetakTeks(petak, jenis);
            return (
              <button
                key={petak}
                type="button"
                data-petak={petak}
                aria-label={nama}
                aria-pressed={dipilih || undefined}
                disabled={disabled || !onPetak}
                onClick={() => onPetak?.(petak)}
                className={`relative flex aspect-square cursor-pointer items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-borderHighlighted disabled:cursor-default ${gelap ? "bg-[var(--gelap)]" : "bg-[var(--terang)]"}`}
              >
                {setTanda.has(petak) ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[8%] rounded-full border-2 border-[#e0a83e]/85"
                    data-tanda
                  />
                ) : null}
                {terakhirDiSini ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{ backgroundColor: "color-mix(in srgb, var(--sorot) 45%, transparent)" }}
                    data-terakhir
                  />
                ) : null}
                {dalamSkak ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{ backgroundColor: "rgba(208, 64, 64, 0.45)" }}
                    data-skak
                  />
                ) : null}
                {dipilih ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{ boxShadow: "inset 0 0 0 3px var(--sorot)" }}
                    data-terpilih
                  />
                ) : null}
                {src ? (
                  <img
                    src={src}
                    alt=""
                    draggable={false}
                    className="pointer-events-none relative z-[1] h-[84%] w-[84%] select-none object-contain"
                  />
                ) : null}
                {srcLencana ? (
                  <img
                    src={srcLencana}
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute bottom-[2%] right-[2%] z-[2] h-[44%] w-[44%] select-none object-contain drop-shadow-[0_0_1.5px_rgba(0,0,0,0.9)]"
                    data-lencana={jenis}
                  />
                ) : null}
                {adaDiSini && src ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[6%] rounded-full"
                    style={{ boxShadow: "inset 0 0 0 4px rgba(0, 0, 0, 0.32)" }}
                    data-tujuan
                  />
                ) : null}
                {adaDiSini && !src ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute h-[28%] w-[28%] rounded-full"
                    style={{ backgroundColor: "rgba(0, 0, 0, 0.28)" }}
                    data-tujuan
                  />
                ) : null}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
