/**
 * Daftar partai dalam satu berkas (pemilih partai — setara GameSelector
 * En Croissant): baris bernomor + judul, sorot partai aktif, klik = pindah
 * pratinjau. Daftar dihitung sekali dari header tiap blok (tanpa virtualisasi).
 */
export default function DaftarPartai({ judul, aktif, onPilih }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto" data-uji="berkas-partai">
      {judul.map((nama, idx) => (
        <button
          key={`${idx}-${nama}`}
          type="button"
          data-uji="berkas-partai-baris"
          aria-current={idx === aktif ? "true" : undefined}
          onClick={() => onPilih(idx)}
          className={`flex w-full items-baseline gap-2 px-2 py-1 text-left ${
            idx === aktif
              ? "bg-backgroundBoxHover text-foregroundHighlighted"
              : "text-foreground hover:bg-backgroundBoxHover/50"
          }`}
        >
          <span className="w-6 shrink-0 text-right text-xs text-foregroundGrey">{idx + 1}</span>
          <span className="min-w-0 flex-1 truncate text-sm">{nama}</span>
        </button>
      ))}
    </div>
  );
}
