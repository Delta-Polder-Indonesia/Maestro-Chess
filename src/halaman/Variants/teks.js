/**
 * Teks dwibahasa fitur Variants (id/en), mengikuti pola teks.js fitur lain
 * (KuisCatur, HandBrain, TuringTest): satu berkas berisi kedua bahasa.
 *
 * Nama varian memakai nama internasionalnya agar konsisten dengan PGN,
 * Lichess, dan definisi mesin; deskripsi aturan ditulis ulang untuk aplikasi
 * ini dalam bahasa Indonesia dan Inggris.
 */

export const teksVariants = {
  id: {
    judul: "Variants",
    intro:
      "Jelajahi ragam varian catur: papan kecil, bidak khusus, pasukan tak seimbang, dan cara menang selain skakmat. Pilih satu varian untuk melihat posisi awal dan aturannya.",
    kembali: "Kembali ke daftar",
    posisiAwal: "Posisi awal",
    keluarga: {
      mini: { nama: "Papan kecil", hint: "Papan ringkas yang membuat partai lebih cepat selesai." },
      pieces: { nama: "Bidak khusus", hint: "Bidak tambahan menggantikan atau melengkapi pasukan biasa." },
      armies: { nama: "Pasukan tak seimbang", hint: "Kedua sisi bermain dengan kekuatan yang berbeda." },
      rules: { nama: "Aturan menang lain", hint: "Cara menang lain selain skakmat biasa." },
    },
    bidakKhusus: "Bidak khusus di varian ini",
    bidak: {
      amazon: "Amazon",
      chancellor: "Kanselir",
      archbishop: "Arskup",
      commoner: "Warga biasa",
      royalKnight: "Kuda kerajaan",
    },
    mulaiBermain: "Mulai bermain",
    duaPemain: "Dua pemain di satu perangkat: bergantian menyentuh papan, tanpa jam waktu.",
    main: {
      judul: "Bermain {nama}",
      papanLabel: "papan bermain",
      memuat: "Memuat aturan varian…",
      gagalAturan: "Aturan varian gagal dimuat.",
      cobaLagi: "Coba lagi",
      giliran: "Giliran: {warna}",
      putih: "Putih",
      hitam: "Hitam",
      skak: "Skak!",
      statusPutihMenang: "Putih menang — {alasan}",
      statusHitamMenang: "Hitam menang — {alasan}",
      statusSeri: "Remis — {alasan}",
      daftarLangkah: "Daftar langkah",
      belumAdaLangkah: "Belum ada langkah.",
      mundur: "Mundur",
      balik: "Balik papan",
      partaiBaru: "Partai baru",
      konfirmasiBaru: "Yakin mulai baru?",
      batal: "Batal",
      promosiJudul: "Pilih bidak promosi",
      alasan: {
        skakmat: "skak mat",
        pat: "pat",
        ulang: "posisi berulang tiga kali",
        limapuluh: "50 langkah tanpa pion",
        insufisien: "material tidak cukup",
        berkit: "raja tiba di tengah papan",
        skakTiga: "tiga skak diberikan",
        balapan: "raja mencapai baris terakhir",
        varian: "aturan khusus varian terpenuhi",
        remis: "remis",
      },
    },
    v: {
      gardner: {
        nama: "Catur Gardner",
        aturan:
          "Papan 5×5 dengan barisan penuh: menteri, gajah, kuda, dan benteng berada tepat di baris pertama, di atas lima pion.",
      },
      losalamos: {
        nama: "Catur Los Alamos",
        aturan:
          "Papan 6×6 tanpa gajah. Menteri dan kuda tetap lengkap, sehingga jalur pendek tetap terbuka walau tanpa gajah.",
      },
      microchess: {
        nama: "Microchess",
        aturan:
          "Papan mungil 4×5: raja, benteng, gajah, dan kuda menghadapi pasukan yang sama, masing-masing dengan satu pion.",
      },
      petty: {
        nama: "Petty Chess",
        aturan:
          "Papan 5×6 dengan pasukan penuh, tetapi tanpa rokade dan tanpa langkah ganda pion. Pion naik promosi tepat di baris terakhir papan.",
      },
      capablanca: {
        nama: "Catur Capablanca",
        aturan:
          "Papan 10×10 dengan dua bidak tambahan: arskup (gajah + kuda) dan kanselir (benteng + kuda), lengkap dengan rokade.",
      },
      amazon: {
        nama: "Catur Amazon",
        aturan:
          "Amazon — menteri yang juga bergerak seperti kuda — menggantikan salah satu gajah pada pasukan biasa.",
      },
      almost: {
        nama: "Almost Chess",
        aturan:
          "Hampir catur biasa: kanselir (benteng + kuda) menggantikan menteri pada kedua sisi, sisanya tetap standar.",
      },
      knightmate: {
        nama: "Knightmate",
        aturan:
          "Raja berubah menjadi kuda kerajaan yang digerakkan seperti raja, dan para kuda menjadi warga biasa tanpa keistimewaan.",
      },
      horde: {
        nama: "Horde",
        aturan:
          "Hitam bermain dengan pasukan normal; Putih adalah pasukan 36 pion tanpa raja. Hitam menang dengan melenyapkan seluruh pion, Putih dengan melenyapkan seluruh bidak hitam.",
      },
      maharajah: {
        nama: "Maharajah dan Sepoy",
        aturan:
          "Satu amazon putih melawan seluruh pasukan hitam. Putih hanya punya satu bidak, jadi setiap langkahnya sangat berharga.",
      },
      peasant: {
        nama: "Peasants' Revolt",
        aturan:
          "Hitam membawa tiga kuda dan seorang petani melawan delapan pion Putih; kedua raja berdiri di berkas e yang sama.",
      },
      weak: {
        nama: "Weak Chess",
        aturan:
          "Hitam menurunkan tujuh kuda dan enam belas pion — tanpa menteri, gajah, maupun benteng — melawan pasukan standar Putih.",
      },
      brigade: {
        nama: "Charge of the Light Brigade",
        aturan:
          "Tiga menteri putih menantang tujuh kuda hitam dan delapan pion dalam partai serangan kilat tanpa rokade.",
      },
      kingofthehill: {
        nama: "King of the Hill",
        aturan:
          "Skakmat tetap menang, dan raja yang lebih dulu mencapai empat petak tengah (d4, e4, d5, e5) langsung menang. Petak bukit ditandai pada papan.",
      },
      threecheck: {
        nama: "Three-Check",
        aturan:
          "Menang dengan memberi skak tiga kali. Hitungan skak yang masih tersisa ikut tercatat pada posisi, dan habis pada angka nol berarti pihak itu kalah.",
      },
      atomic: {
        nama: "Atomic",
        aturan:
          "Mengambil bidak meledakkan seluruh petak di sekitarnya, termasuk pion yang ikut terkena. Raja tidak boleh berada di dalam ledakan, dan mengeksplosisi diri sendiri untuk memberi skak tidak legal.",
      },
      antichess: {
        nama: "Antichess",
        aturan:
          "Mengambil bidak wajib bila ada langkah ambil. Menang dengan menghabisi seluruh bidak sendiri, atau bila Anda tidak punya langkah legal.",
      },
      racingkings: {
        nama: "Racing Kings",
        aturan:
          "Tidak ada skak maupun skakmat: menang dengan membawa raja ke baris kedelapan lebih dulu, sementara semua bidak hanya menghalangi jalan.",
      },
    },
  },
  en: {
    judul: "Variants",
    intro:
      "Explore the range of chess variants: small boards, special pieces, uneven armies, and ways to win beyond checkmate. Pick a variant to see its starting position and rules.",
    kembali: "Back to the list",
    posisiAwal: "Starting position",
    keluarga: {
      mini: { nama: "Mini boards", hint: "Compact boards that finish games sooner." },
      pieces: { nama: "Special pieces", hint: "Extra pieces replace or extend the standard armies." },
      armies: { nama: "Uneven armies", hint: "The two sides play with unequal forces." },
      rules: { nama: "Other ways to win", hint: "Ways to win beyond ordinary checkmate." },
    },
    bidakKhusus: "Special pieces in this variant",
    bidak: {
      amazon: "Amazon",
      chancellor: "Chancellor",
      archbishop: "Archbishop",
      commoner: "Commoner",
      royalKnight: "Royal knight",
    },
    mulaiBermain: "Start playing",
    duaPemain: "Two players on one device: take turns touching the board, no clocks.",
    main: {
      judul: "Playing {nama}",
      papanLabel: "play board",
      memuat: "Loading variant rules…",
      gagalAturan: "Variant rules failed to load.",
      cobaLagi: "Try again",
      giliran: "Turn: {warna}",
      putih: "White",
      hitam: "Black",
      skak: "Check!",
      statusPutihMenang: "White wins — {alasan}",
      statusHitamMenang: "Black wins — {alasan}",
      statusSeri: "Draw — {alasan}",
      daftarLangkah: "Move list",
      belumAdaLangkah: "No moves yet.",
      mundur: "Undo",
      balik: "Flip board",
      partaiBaru: "New game",
      konfirmasiBaru: "Start over?",
      batal: "Cancel",
      promosiJudul: "Choose promotion piece",
      alasan: {
        skakmat: "checkmate",
        pat: "stalemate",
        ulang: "position repeated three times",
        limapuluh: "50 moves without a pawn",
        insufisien: "insufficient material",
        berkit: "king reached the centre",
        skakTiga: "three checks given",
        balapan: "king reached the last rank",
        varian: "variant rule fulfilled",
        remis: "draw",
      },
    },
    v: {
      gardner: {
        nama: "Gardner Chess",
        aturan:
          "A 5×5 board with full ranks: queen, bishop, knight and rook sit right on the first row above five pawns.",
      },
      losalamos: {
        nama: "Los Alamos Chess",
        aturan:
          "A 6×6 board without bishops. Queen and knights stay, so the short diagonals remain in play.",
      },
      microchess: {
        nama: "Microchess",
        aturan:
          "A tiny 4×5 board: king, rook, bishop and knight face the same army, one pawn each.",
      },
      petty: {
        nama: "Petty Chess",
        aturan:
          "A 5×6 board with full armies but no castling and no pawn double-step. Pawns promote on the board's last rank.",
      },
      capablanca: {
        nama: "Capablanca Chess",
        aturan:
          "A 10×10 board with two extra pieces: the archbishop (bishop + knight) and the chancellor (rook + knight), castling included.",
      },
      amazon: {
        nama: "Amazon Chess",
        aturan:
          "The amazon — a queen that also moves like a knight — replaces one bishop in the standard army.",
      },
      almost: {
        nama: "Almost Chess",
        aturan:
          "Nearly standard chess: the chancellor (rook + knight) replaces the queen on both sides; everything else is unchanged.",
      },
      knightmate: {
        nama: "Knightmate",
        aturan:
          "The king becomes a royal knight that moves like a king, and the knights become ordinary commoners without privileges.",
      },
      horde: {
        nama: "Horde",
        aturan:
          "Black plays the normal army; White is a horde of 36 pawns with no king. Black wins by wiping out the horde, White by wiping out every black piece.",
      },
      maharajah: {
        nama: "Maharajah and the Sepoys",
        aturan:
          "A single white amazon against the full black army. White has only one piece, so every move matters.",
      },
      peasant: {
        nama: "Peasants' Revolt",
        aturan:
          "Black brings three knights and one peasant against White's eight pawns; both kings stand on the same file.",
      },
      weak: {
        nama: "Weak Chess",
        aturan:
          "Black fields seven knights and sixteen pawns — no queen, bishop or rook — against White's standard army.",
      },
      brigade: {
        nama: "Charge of the Light Brigade",
        aturan:
          "Three white queens take on seven black knights and eight pawns in a quick attack with no castling.",
      },
      kingofthehill: {
        nama: "King of the Hill",
        aturan:
          "Checkmate still wins, and a king that first reaches the four central squares (d4, e4, d5, e5) wins immediately. The hill squares are marked on the board.",
      },
      threecheck: {
        nama: "Three-Check",
        aturan:
          "Win by giving check three times. The remaining check count travels with the position, and reaching zero loses.",
      },
      atomic: {
        nama: "Atomic",
        aturan:
          "Capturing a piece explodes every square around it, pawns included. A king may not sit in a blast, and exploding into check is illegal.",
      },
      antichess: {
        nama: "Antichess",
        aturan:
          "Captures are mandatory when available. You win by losing all your pieces, or when you have no legal moves left.",
      },
      racingkings: {
        nama: "Racing Kings",
        aturan:
          "No check and no checkmate: race your king to the eighth rank first, while every other piece only clears the way.",
      },
    },
  },
};
