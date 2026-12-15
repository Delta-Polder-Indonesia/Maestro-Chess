import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from "./alert-dialog.jsx";

/** Dialog formulir nonmodal bersama. Hanya tombol Tutup atau perubahan `terbuka`
 * dari pemanggil yang menutup; klik luar dan Escape selalu diabaikan agar
 * penulisan aktif tidak hilang. `terkunci` menonaktifkan tombol saat menyimpan. */
export default function DialogFormulir({ terbuka, onTerbuka, terkunci = false, judul, deskripsi, labelTutup, fokusAwal, children }) {
  return <AlertDialog open={terbuka}>
    <AlertDialogContent posisi="tengah" className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[400px] gap-4 overflow-y-auto rounded-md border-[#2c2e33] bg-[#1a1b1e] p-5 text-[#e1e3e6] shadow-2xl sm:max-w-[400px]" onOpenAutoFocus={(event) => { event.preventDefault(); fokusAwal?.current?.focus(); }} onEscapeKeyDown={(event) => event.preventDefault()} onPointerDownOutside={(event) => event.preventDefault()} onFocusOutside={(event) => event.preventDefault()} onInteractOutside={(event) => event.preventDefault()}>
      <div className="flex items-center justify-between gap-3">
        <AlertDialogTitle className="text-[15px] font-medium tracking-tight">{judul}</AlertDialogTitle>
        <button type="button" disabled={terkunci} onClick={() => onTerbuka(false)} className="rounded px-1 py-1 text-xs text-[#909296] hover:text-white disabled:opacity-50">{labelTutup}</button>
      </div>
      <AlertDialogDescription className="sr-only">{deskripsi}</AlertDialogDescription>
      {children}
    </AlertDialogContent>
  </AlertDialog>;
}
