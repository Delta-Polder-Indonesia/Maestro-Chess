// Penafsiran akhir permainan varian dari fakta mesin (pekerja aturan) dan
// katalog fitur. Murni tanpa mesin sehingga dapat diuji langsung di Node:
// mesin menyampaikan "selesai + hasil + seri klaim + skak"; di sini fakta
// tujuan varian dibaca dari FEN dan katalog lalu dipilih alasannya.

/** Peta papan 8×8 dari bagian papan FEN; null bila kosong. */
function petaPapan(fen) {
  const papan = String(fen || "").split(" ")[0];
  const baris = papan.split("/");
  if (baris.length !== 8) return null;
  const matriks = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let b = 0; b < 8; b++) {
    let kolom = 0;
    for (const karakter of baris[b]) {
      if (/\d/.test(karakter)) kolom += Number(karakter);
      else {
        matriks[b][kolom] = karakter;
        kolom += 1;
      }
    }
  }
  return matriks;
}

/** Petak raja warna tertentu pada FEN; null bila tidak ada. */
function petakRaja(fen, warna) {
  const matriks = petaPapan(fen);
  if (!matriks) return null;
  const buruh = warna === "w" ? "K" : "k";
  for (let b = 0; b < 8; b++) {
    for (let k = 0; k < 8; k++) {
      if (matriks[b][k] === buruh) return String.fromCharCode(97 + k) + String(8 - b);
    }
  }
  return null;
}

/**
 * Fakta tujuan varian dari FEN + katalog: raja tiba di penanda (King of the
 * Hill), tiga skak diberikan, atau raja mencapai baris terakhir (Racing Kings).
 * @returns {{ berkit: "w"|"b"|null, skakTiga: "w"|"b"|null, balapan: "w"|"b"|null }}
 */
export function faktaTujuan(varian, fen) {
  const fakta = { berkit: null, skakTiga: null, balapan: null };
  if (!varian || !fen) return fakta;

  if (varian.tanda) {
    const petakSasaran = new Set(varian.tanda);
    for (const warna of ["w", "b"]) {
      const petak = petakRaja(fen, warna);
      if (petak && petakSasaran.has(petak)) fakta.berkit = warna;
    }
  }

  const bidang = String(fen).split(" ");
  // Varian tiga-skak menyimpan sisa skak pada bidang keempat (setelah ep),
  // mis. "… w KQkq - 1+3 0 1"; varian lain berisi angka polos di sana.
  const skak = bidang[4] || "";
  if (skak.includes("+")) {
    const [putih, hitam] = skak.split("+").map(Number);
    if (putih === 0) fakta.skakTiga = "w";
    if (hitam === 0) fakta.skakTiga = "b";
  }

  if (varian.balapan) {
    const barisTerakhir = { w: null, b: null };
    for (const warna of ["w", "b"]) {
      const petak = petakRaja(fen, warna);
      if (petak && petak[1] === "8") barisTerakhir[warna] = warna;
    }
    fakta.balapan = barisTerakhir.w || barisTerakhir.b;
  }

  return fakta;
}

const PEMENANG_DARI_HASIL = { "1-0": "w", "0-1": "b" };

/**
 * Tentukan status akhir dari snap pekerja + varian.
 * @returns {{ selesai: boolean, hasil: string|null, alasan: string|null, pemenang: "w"|"b"|null }}
 */
export function tentukanAkhir(snap, varian) {
  if (!snap || !snap.selesai) {
    return { selesai: false, hasil: null, alasan: null, pemenang: null };
  }
  const pemenang = PEMENANG_DARI_HASIL[snap.hasil] || null;

  if (snap.seri) {
    return { selesai: true, hasil: snap.hasil || "1/2-1/2", alasan: snap.seri, pemenang: null };
  }
  if (snap.hasil === "1/2-1/2") {
    if (snap.insufisien) return { selesai: true, hasil: snap.hasil, alasan: "insufisien", pemenang: null };
    if (snap.pat) return { selesai: true, hasil: snap.hasil, alasan: "pat", pemenang: null };
    return { selesai: true, hasil: snap.hasil, alasan: "remis", pemenang: null };
  }

  const tujuan = faktaTujuan(varian, snap.fen);
  if (pemenang) {
    if (tujuan.berkit === pemenang) return akhir("berkit", pemenang, snap);
    if (tujuan.skakTiga === pemenang) return akhir("skakTiga", pemenang, snap);
    if (tujuan.balapan === pemenang) return akhir("balapan", pemenang, snap);
  }
  if (snap.skak && snap.skak.length > 0 && pemenang) {
    // Sisi yang sedang giliran berada dalam skak saat mesin menyatakan
    // selesai — itulah pihak yang tersangkut; pemenang adalah lawannya.
    const tersangkut = snap.giliran;
    const lawan = tersangkut === "w" ? "b" : "w";
    if (pemenang === lawan) return akhir("skakmat", pemenang, snap);
  }
  return akhir("varian", pemenang, snap);
}

function akhir(alasan, pemenang, snap) {
  return { selesai: true, hasil: snap.hasil, alasan, pemenang };
}
