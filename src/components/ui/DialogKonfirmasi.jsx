import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "./alert-dialog.jsx";

/** Satu pintu untuk konfirmasi maupun informasi yang memerlukan keputusan.
 * Pemanggil hanya memasok data dan aksi domain; primitive/gaya tetap di sini.
 * @param {{terbuka: boolean, onTerbuka: (open: boolean) => void, wadah?: HTMLElement, judul: import('react').ReactNode, deskripsi?: import('react').ReactNode, paragraf?: import('react').ReactNode[], idDeskripsi?: string, labelBatal?: string, labelAksi?: string, onAksi?: () => void, dataUjiAksi?: string, aksi?: {label: string, onClick?: () => void, batal?: boolean, dataUji?: string, kelas?: string}[], kelasFooter?: string}} props
 */
export default function DialogKonfirmasi({
  terbuka, onTerbuka, wadah, judul, deskripsi, paragraf, idDeskripsi,
  labelBatal, labelAksi, onAksi, dataUjiAksi, aksi, kelasFooter,
}) {
  return (
    <AlertDialog open={terbuka} onOpenChange={onTerbuka}>
      <AlertDialogContent posisi="kanan-bawah" container={wadah} className="border-border bg-backgroundBoxDarker text-foreground shadow-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-foregroundHighlighted">{judul}</AlertDialogTitle>
          {paragraf ? (
            <AlertDialogDescription asChild>
              <div id={idDeskripsi} className="flex flex-col gap-2 text-foregroundGrey">
                {paragraf.map((teks, i) => <p key={i} className="text-sm leading-5">{teks}</p>)}
              </div>
            </AlertDialogDescription>
          ) : (
            <AlertDialogDescription className="break-words text-foregroundGrey">{deskripsi}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className={kelasFooter}>
          {aksi ? aksi.map(({ label, onClick, batal, dataUji, kelas }, i) => batal ? (
            <AlertDialogCancel key={i} data-uji={dataUji} onClick={onClick} className={`border-border bg-backgroundPanel text-foreground hover:bg-backgroundPanelHover hover:text-foregroundHighlighted ${kelas ?? ""}`}>{label}</AlertDialogCancel>
          ) : (
            <AlertDialogAction key={i} data-uji={dataUji} onClick={onClick} className={`bg-backgroundBoxBoxHighlighted font-bold text-black hover:bg-backgroundBoxBoxHighlightedHover ${kelas ?? ""}`}>{label}</AlertDialogAction>
          )) : <>
            {labelBatal ? <AlertDialogCancel className="border-border bg-backgroundPanel text-foreground hover:bg-backgroundPanelHover hover:text-foregroundHighlighted">{labelBatal}</AlertDialogCancel> : null}
            <AlertDialogAction data-uji={dataUjiAksi} onClick={onAksi} className="bg-backgroundBoxBoxHighlighted font-bold text-black hover:bg-backgroundBoxBoxHighlightedHover">{labelAksi}</AlertDialogAction>
          </>}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
