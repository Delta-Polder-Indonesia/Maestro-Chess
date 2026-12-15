/** Panel kosong Kesalahan Saya. Bukan modal agar navigasi tab tetap tersedia. */
export default function KesalahanKosong({ t, onMulai }) {
  return (
    <div className="mx-auto w-full max-w-md p-6" data-uji="kesalahan-kosong">
      <section className="rounded-[10px] bg-backgroundBox" aria-labelledby="kesalahan-kosong-judul">
        <h1 id="kesalahan-kosong-judul" className="px-5 pt-5 text-lg font-extrabold text-foreground">
          {t("tekaTeki.kesalahanKosong.judul")}
        </h1>
        <div className="flex flex-col items-start gap-3 p-4">
          <p className="text-pretty text-[15px] leading-[1.45] text-foregroundGrey">
            {t("tekaTeki.kesalahanKosong.deskripsi")}
          </p>
          <button type="button" onClick={onMulai} className="flex min-h-11 items-center justify-center rounded-[10px] bg-[#95c75e] px-[18px] text-base font-bold text-white transition-colors hover:bg-[#81b64c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#95c75e]">
            {t("tekaTeki.kesalahanKosong.mulai")}
          </button>
        </div>
      </section>
    </div>
  );
}
