/** Satu pemilik WAAPI per papan; posisi logis dan suara tetap milik consumer. */
export function buatControllerAnimasi({ saatKosong, saatSelesai, saatGagal } = {}) {
  const berjalan = new Map();
  function hapus(el, entri) {
    entri.bersihTambahan?.();
    entri.bersihTambahan = null;
    if (berjalan.get(el) !== entri) return;
    berjalan.delete(el);
    el.style.zIndex = "";
    el.style.willChange = "";
    if (!berjalan.size) saatKosong?.();
  }
  function batal(el) {
    const entri = berjalan.get(el);
    if (!entri) return;
    entri.animasi.cancel?.();
    hapus(el, entri);
  }
  return {
    get jumlah() { return berjalan.size; },
    mulai(el, frames, options, { zIndex, bersihTambahan } = {}) {
      if (typeof el?.animate !== "function") { bersihTambahan?.(); return false; }
      batal(el);
      el.style.zIndex = String(zIndex);
      el.style.willChange = "transform";
      let animasi;
      try { animasi = el.animate(frames, options); }
      catch (error) {
        el.style.zIndex = "";
        el.style.willChange = "";
        bersihTambahan?.();
        saatGagal?.(error);
        return false;
      }
      const entri = { animasi, bersihTambahan };
      berjalan.set(el, entri);
      const selesai = () => {
        const aktif = berjalan.get(el) === entri;
        hapus(el, entri);
        if (aktif && !berjalan.size) saatSelesai?.();
      };
      animasi.oncancel = () => hapus(el, entri);
      if (animasi.finished?.then) animasi.finished.then(selesai).catch((error) => {
        if (error?.name !== "AbortError") saatGagal?.(error);
        hapus(el, entri);
      });
      else selesai();
      return true;
    },
    batal,
    batalSemua() { for (const el of [...berjalan.keys()]) batal(el); },
  };
}
