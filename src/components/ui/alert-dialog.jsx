import { forwardRef } from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils.js";

/** Panel konfirmasi nonmodal bersama: tidak mengunci klik, gulir, atau fokus
 * halaman. Klik di luar/Escape membatalkan; hanya tombol aksi mengeksekusi.
 * Nama ekspor dipertahankan agar semua pemanggil memakai perilaku yang sama.
 */

function AlertDialog(props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} modal={false} />;
}

function AlertDialogTrigger(props) {
  return (
    <AlertDialogPrimitive.Trigger
      data-slot="alert-dialog-trigger"
      {...props}
    />
  );
}

function AlertDialogPortal(props) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  );
}

/*
 * Overlay WAJIB meneruskan ref: Radix membungkus isi `Portal` dengan `Presence`
 * yang menyalin elemen anak sambil menyisipkan ref (untuk animasi keluar/masuk).
 * Sebelum ini komponennya fungsi biasa, sehingga React memperingatkan
 * "Function components cannot be given refs" setiap dialog dibuka.
 */
const AlertDialogOverlay = forwardRef(function AlertDialogOverlay(
  { className, ...props },
  ref
) {
  return (
    <AlertDialogPrimitive.Overlay
      ref={ref}
      data-slot="alert-dialog-overlay"
      className={cn("fixed inset-0 z-[1100] bg-slate-900/60", className)}
      {...props}
    />
  );
});

function AlertDialogContent({ className, container, posisi = "kanan-bawah", ...props }) {
  const diSudut = posisi === "kanan-bawah";
  return (
    <AlertDialogPortal container={container}>
      <AlertDialogPrimitive.Content
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        data-slot="alert-dialog-content"
        data-posisi={posisi}
        className={cn(
          "fixed z-[1100] grid gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm",
          diSudut
            ? "bottom-4 right-4 w-[calc(100%-2rem)] max-w-[420px] max-h-[calc(100dvh-2rem)] overflow-y-auto sm:bottom-6 sm:right-6"
            : "top-[50%] left-[50%] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 sm:max-w-lg",
          className,
        )}
        {...props}
      />
    </AlertDialogPortal>
  );
}

function AlertDialogHeader({ className, ...props }) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  );
}

function AlertDialogFooter({ className, ...props }) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-3 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogTitle({ className, ...props }) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("text-lg font-bold", className)}
      {...props}
    />
  );
}

function AlertDialogDescription({ className, ...props }) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("text-sm text-slate-600", className)}
      {...props}
    />
  );
}

function AlertDialogAction({ className, ...props }) {
  return (
    <AlertDialogPrimitive.Close
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md border border-black bg-transparent px-4 py-2 text-sm font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogCancel({ className, ...props }) {
  return (
    <AlertDialogPrimitive.Close
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};