// Data kartu pemain lama di localStorage menyimpan emoji; data baru menyimpan
// kode dua huruf. Terima keduanya agar cache lama tidak membuat bendera hilang.
export function kodeBendera(nilai) {
  if (!nilai) return null;
  if (/^[a-z]{2}$/i.test(nilai)) return nilai.toLowerCase();
  const huruf = [...nilai];
  if (
    huruf.length === 2 &&
    huruf.every((c) => {
      const kode = c.codePointAt(0);
      return kode >= 0x1f1e6 && kode <= 0x1f1ff;
    })
  ) {
    return huruf
      .map((c) => String.fromCharCode(c.codePointAt(0) - 0x1f1e6 + 97))
      .join("");
  }
  return null;
}
