import Profile from "./ikon/profile.jsx";
import TangkapanBidak from "./TangkapanBidak.jsx";

/**
 * Baris profil pemain (avatar + nama + bidak tangkapan) di atas/bawah papan.
 *
 * Dipakai empat halaman mode papan: Manusia vs Mesin, Latihan Repertoar,
 * Hand & Brain, dan Turing Test. Dulu menempel di ManusiaVsMesin.jsx dan
 * diimpor tiga mode lain dari sana; dipindah ke sini agar tiap mode punya
 * rumah sendiri tanpa mengimpor dari rumah mode lain.
 */
export function BarisProfil({
  nama,
  putih,
  tangkapan,
  setBidak,
  avatar,
  namaDiBawah = false,
  // Baris di atas/bawah papan menjorok 42 px agar sejajar kolom petak (papan
  // punya lajur koordinat). Halaman yang memusatkan papan (dasbor latihan
  // repertoar) mematikan jorokan itu supaya avatar ikut center.
  tanpaJorokan = false,
  className = "",
}) {
  const labelNama = (
    <span
      className={`truncate text-sm font-bold text-[#fffaec] ${namaDiBawah ? "leading-tight" : ""}`}
    >
      {nama}
    </span>
  );
  const labelTangkapan = (
    <div className="flex min-h-[15px] items-center overflow-hidden">
      <TangkapanBidak daftar={tangkapan} set={setBidak} />
    </div>
  );
  return (
    <div
      className={`flex items-center justify-between gap-3 pr-1 ${tanpaJorokan ? "pl-0" : "pl-[42px]"} ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-end justify-center overflow-hidden rounded-md shadow-md ${
            putih ? "bg-[#dbd9d6]" : "bg-[#474542]"
          }`}
        >
          {avatar ? (
            /* eslint-disable-next-line @next/next/no-img-element -- avatar profil dari URL bebas; next/image tidak relevan untuk 32px */
            <img src={avatar} alt="" width={32} height={32} className="h-8 w-8 object-contain" loading="lazy" />
          ) : (
            <Profile height={32} width={32} class={putih ? "fill-[#ffffff]" : "fill-[#1d1c1a]"} />
          )}
        </div>
        <div className={`flex min-w-0 flex-col ${namaDiBawah ? "justify-end" : "justify-center"}`}>
          {namaDiBawah ? labelTangkapan : labelNama}
          {namaDiBawah ? labelNama : labelTangkapan}
        </div>
      </div>
    </div>
  );
}
