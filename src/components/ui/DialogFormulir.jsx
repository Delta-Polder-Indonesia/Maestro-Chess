import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from "./alert-dialog.jsx";

/* haram di hapus ui nya */

/** Dialog formulir nonmodal bersama. Escape/klik luar tidak membatalkan penulisan aktif.
 *  `tutupKlikLuarKosong`: bila true, klik luar BOLEH menutup selama isinya
 *  masih kosong (dipakai dialog repertoar agar pengguna HP yang membuka lalu
 *  berubah hati tidak terjebak — isian yang sudah diketik tetap terlindungi). */
export default function DialogFormulir({ terbuka, onTerbuka, terkunci = false, judul, deskripsi, fokusAwal, tutupKlikLuarKosong = false, children }) {
  return <AlertDialog open={terbuka} onOpenChange={(buka) => { if (!terkunci) onTerbuka(buka); }}>
    <AlertDialogContent posisi="tengah" className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[400px] gap-4 overflow-y-auto rounded-md border-[#2c2e33] bg-[#1a1b1e] p-5 text-[#e1e3e6] shadow-2xl sm:max-w-[400px]" onOpenAutoFocus={(event) => { event.preventDefault(); fokusAwal?.current?.focus(); }} onEscapeKeyDown={(event) => { if (terkunci) event.preventDefault(); }} onInteractOutside={(event) => { if (!tutupKlikLuarKosong) event.preventDefault(); }}>
      <div className="flex items-center justify-between gap-3">
        <AlertDialogTitle className="text-[15px] font-medium tracking-tight">{judul}</AlertDialogTitle>
      </div>
      <AlertDialogDescription className="sr-only">{deskripsi}</AlertDialogDescription>
      {children}
    </AlertDialogContent>
  </AlertDialog>;
}
