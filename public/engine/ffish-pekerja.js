// Pekerja aturan varian Maestro Chess.
//
// Menjalankan ffish (Fairy-Stockfish versi WASM) jauh dari utas utama dan
// jauh dari kebijakan Trusted Types dokumen, mengikuti pola pekerja mesin
// yang sudah dipakai aplikasi ini. Protokolnya ringkas:
//
//   pekerja -> utas : { jenis: "siap" } sekali saat mesin siap, lalu
//                     { id, hasil } atau { id, galat } untuk tiap perintah.
//   utas -> pekerja : { id, jenis: "buat"|"langkah"|"mundur"|"hapus", ... }
//
// Fakta akhir permainan (selesai, hasil, seri klaim, skak) dihitung di sini
// dari mesin; penafsiran alasannya tetap di sisi aplikasi (modul/variasi).

/* global Module, importScripts, fetch, XMLHttpRequest */

var siap = false;
var antre = [];
var papanAktif = new Map();
var berikutnyaPapan = 0;

var Module = {
  print: function () {},
  printErr: function (teks) {
    console.warn("[aturan varian]", teks);
  },
  onRuntimeInitialized: function () {
    muatKonfigurasi();
  },
};

function muatKonfigurasi() {
  // Berkas konfigurasi hidup berdampingan dengan pekerja ini sehingga URL-nya
  // mengikuti basis path tanpa perlu diketahui aplikasi.
  var alamat = new URL("variants.ini", self.location.href).href;
  fetch(alamat)
    .then(function (respons) {
      if (!respons.ok) throw new Error("variants.ini tidak dapat dimuat (" + respons.status + ")");
      return respons.text();
    })
    .then(function (teks) {
      Module.loadVariantConfig(teks);
      siap = true;
      var tertunda = antre;
      antre = [];
      tertunda.forEach(proses);
      self.postMessage({ jenis: "siap" });
    })
    .catch(function (galat) {
      self.postMessage({ jenis: "gagal", galat: String((galat && galat.message) || galat) });
    });
}

/** Posisi kunci pengulangan: empat bidang pertama FEN (tanpa jam langkah). */
function kunciPosisi(fen) {
  return fen.split(" ").slice(0, 4).join(" ");
}

function hitungUlang(daftar, kunci) {
  var jumlah = 0;
  for (var i = 0; i < daftar.length; i++) if (daftar[i] === kunci) jumlah++;
  return jumlah;
}

function bangunSnap(papan, riwayat) {
  var fen = papan.fen();
  var bidang = fen.split(" ");
  var dalamSkak = papan.isCheck();
  var over = papan.isGameOver();
  var seri = false;
  var hasil = null;
  if (over) {
    hasil = papan.result();
  } else if (papan.isGameOver(true)) {
    seri = true;
    hasil = papan.result(true);
  }
  var pat = false;
  var insufisien = false;
  if (over && hasil === "1/2-1/2") {
    insufisien = papan.isInsufficientMaterial();
    pat = !insufisien;
  }
  var langkah = papan.legalMoves().split(" ").filter(Boolean).map(function (uci) {
    return { dari: uci.slice(0, 2), ke: uci.slice(2, 4), promosi: uci[4] || null };
  });
  return {
    fen: fen,
    giliran: bidang[1],
    ply: riwayat.sans.length,
    langkah: langkah,
    sans: riwayat.sans.slice(),
    terakhir: riwayat.terakhir,
    skak: dalamSkak ? papan.checkedPieces().split(" ").filter(Boolean) : [],
    selesai: over || seri,
    hasil: hasil,
    seri: seri ? (hitungUlang(riwayat.posisi, kunciPosisi(fen)) >= 3 ? "ulang" : "limapuluh") : null,
    pat: pat,
    insufisien: insufisien,
  };
}

function proses(perintah) {
  var id = perintah.id;
  try {
    if (perintah.jenis === "buat") {
      var papan = perintah.fen
        ? new Module.Board(perintah.mesin, perintah.fen)
        : new Module.Board(perintah.mesin);
      var riwayat = { sans: [], posisi: [], terakhir: null };
      berikutnyaPapan += 1;
      papanAktif.set(berikutnyaPapan, { papan: papan, riwayat: riwayat });
      riwayat.posisi.push(kunciPosisi(papan.fen()));
      self.postMessage({ id: id, hasil: { gid: berikutnyaPapan, snap: bangunSnap(papan, riwayat) } });
      return;
    }

    var entri = papanAktif.get(perintah.gid);
    if (!entri) throw new Error("partai tidak ditemukan");
    var p = entri.papan;
    var r = entri.riwayat;

    if (perintah.jenis === "langkah") {
      var uci = String(perintah.uci || "");
      var tangkap = p.isCapture(uci);
      var san = p.sanMove(uci);
      if (!p.push(uci)) throw new Error("langkah tidak sah: " + uci);
      var rokade = uci[0] === "e" && (uci[2] === "g" || uci[2] === "c") && uci[1] === uci[3];
      r.sans.push(san);
      r.posisi.push(kunciPosisi(p.fen()));
      r.terakhir = { dari: uci.slice(0, 2), ke: uci.slice(2, 4) };
      self.postMessage({
        id: id,
        hasil: {
          snap: bangunSnap(p, r),
          pindah: {
            san: san,
            tangkap: tangkap || null,
            rokade: rokade || null,
            promosi: uci[4] || null,
          },
        },
      });
      return;
    }

    if (perintah.jenis === "mundur") {
      var n = Math.max(0, Number(perintah.n) || 1);
      for (var i = 0; i < n; i++) {
        if (!p.moveStack() || r.sans.length === 0) break;
        p.pop();
        r.sans.pop();
        r.posisi.pop();
      }
      r.terakhir = null;
      if (r.sans.length > 0) {
        var terkini = p.moveStack().split(" ").filter(Boolean);
        var akhirUci = terkini[terkini.length - 1];
        if (akhirUci) r.terakhir = { dari: akhirUci.slice(0, 2), ke: akhirUci.slice(2, 4) };
      }
      self.postMessage({ id: id, hasil: { snap: bangunSnap(p, r) } });
      return;
    }

    if (perintah.jenis === "hapus") {
      if (papanAktif.has(perintah.gid)) {
        papanAktif.get(perintah.gid).papan.delete();
        papanAktif.delete(perintah.gid);
      }
      self.postMessage({ id: id, hasil: true });
      return;
    }

    throw new Error("perintah tidak dikenal: " + perintah.jenis);
  } catch (galat) {
    self.postMessage({ id: id, galat: String((galat && galat.message) || galat) });
  }
}

self.onmessage = function (event) {
  if (!siap) antre.push(event.data);
  else proses(event.data);
};

importScripts("ffish.js");
