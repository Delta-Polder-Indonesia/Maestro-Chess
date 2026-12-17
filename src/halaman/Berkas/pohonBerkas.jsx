import {
  IkonBerkasKecil, IkonChevron, IkonFolder, IkonFolderBuka,
  IkonPapanKecil, IkonRepertoar, IkonTeka, IkonTurnamen,
} from "./ikonBerkas.jsx";

/** Ikon per jenis: folder (tutup/buka) dan kategori berkas. */
function IkonEntri({ entri, terbuka }) {
  if (entri.tipe === "folder") {
    return terbuka
      ? <IkonFolderBuka className="h-4 w-4 shrink-0" />
      : <IkonFolder className="h-4 w-4 shrink-0" />;
  }
  const Ikon = {
    Game: IkonPapanKecil,
    Repertoire: IkonRepertoar,
    Tournament: IkonTurnamen,
    Puzzle: IkonTeka,
    Other: IkonBerkasKecil,
  }[entri.kategori] ?? IkonBerkasKecil;
  return <Ikon className="h-4 w-4 shrink-0" />;
}

function BarisPohon({
  entri, depth, terpilihId, diperluas, paksaPerluas,
  idSedangDiseret, idSorot,
  onKlik, onKlikChevron, onSeretMulai, onSeretSelesai, onSorot, onJatuhkan,
}) {
  const folder = entri.tipe === "folder";
  const anak = entri.children ?? [];
  const ekspans = paksaPerluas || diperluas.has(entri.id);
  const dipilih = entri.id === terpilihId;
  const disorot = idSorot === entri.id;
  const sedangDiseret = idSedangDiseret === entri.id;

  return (
    <li>
      <div
        data-uji={`berkas-baris-${entri.id}`}
        data-sorot={disorot ? "true" : undefined}
        aria-pressed={dipilih}
        role="button"
        tabIndex={-1}
        draggable
        onClick={() => onKlik(entri.id)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onKlik(entri.id);
          }
        }}
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", entri.id);
          onSeretMulai(entri.id);
        }}
        onDragEnd={() => onSeretSelesai()}
        onDragOver={(event) => {
          if (!folder || !idSedangDiseret) return;
          event.preventDefault();
          event.stopPropagation();
          event.dataTransfer.dropEffect = "move";
          onSorot(entri.id);
        }}
        onDrop={(event) => {
          if (!folder || !idSedangDiseret) return;
          event.preventDefault();
          event.stopPropagation();
          onJatuhkan(entri.id);
        }}
        style={{ paddingLeft: 12 + depth * 16 }}
        className={`relative flex w-full cursor-pointer items-center gap-2 rounded py-1.5 pr-2 text-left text-xs transition-colors ${
          disorot
            ? "bg-backgroundBoxBoxHover ring-1 ring-foregroundGrey"
            : dipilih
              ? "bg-backgroundBoxBoxHover text-foreground"
              : "text-foregroundGrey hover:bg-backgroundBoxBoxHover hover:text-foreground"
        } ${sedangDiseret ? "opacity-50" : ""}`}
      >
        {folder ? (
          <button
            type="button"
            data-uji={`berkas-buka-${entri.id}`}
            aria-label={entri.nama}
            aria-expanded={ekspans}
            onClick={(event) => { event.stopPropagation(); onKlikChevron(entri.id); }}
            className="-ml-1 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-foregroundGrey hover:text-foreground"
          >
            <IkonChevron className={`h-3.5 w-3.5 transition-transform ${ekspans ? "rotate-90" : ""}`} />
          </button>
        ) : (
          <span className="w-4 shrink-0" aria-hidden="true" />
        )}
        <IkonEntri entri={entri} terbuka={ekspans} />
        <span className="truncate font-medium">{entri.nama}</span>
      </div>

      {folder && ekspans && anak.length > 0 ? (
        <ul>
          {anak.map((anakEntri) => (
            <BarisPohon
              key={anakEntri.id}
              entri={anakEntri}
              depth={depth + 1}
              terpilihId={terpilihId}
              diperluas={diperluas}
              paksaPerluas={paksaPerluas}
              idSedangDiseret={idSedangDiseret}
              idSorot={idSorot}
              onKlik={onKlik}
              onKlikChevron={onKlikChevron}
              onSeretMulai={onSeretMulai}
              onSeretSelesai={onSeretSelesai}
              onSorot={onSorot}
              onJatuhkan={onJatuhkan}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

/**
 * Pohon berkas: folder bisa buka/tutup (chevron atau klik baris), berkas
 * terpilih tersorot; seret entri ke folder untuk memindahkan (folder
 * tujuan tersorot, pengaman tak-ke-diri/keturunan). Saat pencarian/kategori
 * aktif semua folder ikut terbuka agar hasil terlihat.
 */
export default function PohonBerkas({
  nodes, terpilihId, diperluas, paksaPerluas,
  idSedangDiseret, idSorot,
  onKlik, onKlikChevron, onSeretMulai, onSeretSelesai, onSorot, onJatuhkan,
}) {
  return (
    <ul data-uji="pohon-berkas">
      {nodes.map((entri) => (
        <BarisPohon
          key={entri.id}
          entri={entri}
          depth={0}
          terpilihId={terpilihId}
          diperluas={diperluas}
          paksaPerluas={paksaPerluas}
          idSedangDiseret={idSedangDiseret}
          idSorot={idSorot}
          onKlik={onKlik}
          onKlikChevron={onKlikChevron}
          onSeretMulai={onSeretMulai}
          onSeretSelesai={onSeretSelesai}
          onSorot={onSorot}
          onJatuhkan={onJatuhkan}
        />
      ))}
    </ul>
  );
}
