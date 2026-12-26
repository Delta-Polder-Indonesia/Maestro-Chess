const posisiAwalVarian = {
  gardner: "rnbqk/ppppp/5/PPPPP/RNBQK w - - 0 1",
  losalamos: "rnqknr/pppppp/6/6/PPPPPP/RNQKNR w - - 0 1",
  microchess: "rbnk/p3/4/3P/RBNK w - - 0 1",
  petty: "qkbnr/ppppp/5/5/PPPPP/QKBNR w - - 0 1",
  capablanca: "rnabqkbcnr/pppppppppp/10/10/10/10/PPPPPPPPPP/RNABQKBCNR w KQkq - 0 1",
  amazon: "rnbakbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBAKBNR w KQkq - 0 1",
  almost: "rnbckbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBCKBNR w KQkq - 0 1",
  knightmate: "rmbqkbmr/pppppppp/8/8/8/8/PPPPPPPP/RMBQKBMR w KQkq - 0 1",
  horde: "rnbqkbnr/pppppppp/8/1PP2PP1/PPPPPPPP/PPPPPPPP/PPPPPPPP/PPPPPPPP w kq - 0 1",
  maharajah: "rnbqkbnr/pppppppp/8/8/8/8/8/4M3 w kq - 0 1",
  peasant: "1nn1k1n1/4p3/8/8/8/8/PPPPPPPP/4K3 w - - 0 1",
  weak: "nnnnknnn/pppppppp/2p2p2/1pppppp1/8/8/PPPPPPPP/RNBQKBNR w KQ - 0 1",
  brigade: "nnnnknnn/pppppppp/8/8/8/8/PPPPPPPP/1Q1QK1Q1 w - - 0 1",
  kingofthehill: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  threecheck: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 3+3 0 1",
  atomic: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  antichess: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1",
  racingkings: "8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - - 0 1"
};

const kelompok = {
  "id": "papan",
  "judul": {
    "id": "Papan dan analisis",
    "en": "Board and analysis"
  },
  "artikel": [
    {
      "id": "papan-mulai",
      "judul": {
        "id": "Menggunakan Papan Analisis",
        "en": "Using the analysis board"
      },
      "ringkasan": {
        "id": "Papan Analisis adalah tempat mencoba langkah dan meninjau posisi. Engine membantu mengevaluasi posisi saat diaktifkan.",
        "en": "The analysis board lets you explore moves and positions. The engine evaluates the current position when enabled."
      },
      "langkah": {
        "id": [
          "Buka Papan lalu pilih Papan Analisis.",
          "Klik bidak dan petak tujuan atau seret bidak untuk membuat langkah legal.",
          "Gunakan daftar langkah atau tombol navigasi untuk meninjau posisi sebelumnya. Langkah baru dari tengah jalur mengganti kelanjutannya.",
          "Aktifkan engine jika ingin melihat evaluasi dan usulan langkah."
        ],
        "en": [
          "Open Board and choose Analysis Board.",
          "Click a piece and its destination or drag the piece to make a legal move.",
          "Use the move list or navigation buttons to revisit positions. Playing from the middle replaces the continuation.",
          "Enable the engine to see evaluations and suggested moves."
        ]
      },
      "catatan": {
        "id": [
          "Posisi dan langkah sementara di Papan Analisis tidak disimpan setelah halaman dimuat ulang. Salin atau ekspor PGN yang ingin Anda simpan.",
          "Berpindah menu bukan menutup tab kerja. Tombol X digunakan untuk menutup tab."
        ],
        "en": [
          "Temporary analysis board positions and moves are not saved after a page reload. Copy or export any PGN you want to keep.",
          "Switching menus does not close a workspace tab. Use its X button to close it."
        ]
      }
    },
    {
      "id": "papan-report",
      "judul": {
        "id": "Membuat dan membaca Report",
        "en": "Creating and reading a report"
      },
      "ringkasan": {
        "id": "Report menilai rangkaian langkah permainan menggunakan engine dan menampilkan ringkasan serta grafik. Analisis live hanya mengikuti posisi yang sedang dibuka.",
        "en": "A report evaluates a sequence of game moves with the engine and shows summaries and charts. Live analysis follows the currently selected position."
      },
      "langkah": {
        "id": [
          "Siapkan permainan yang memiliki langkah lalu buka Report.",
          "Tekan tombol buat Report dan tunggu sampai pemrosesan selesai. Tombol yang sama dapat membatalkan pemrosesan.",
          "Pilih titik grafik atau langkah untuk meninjau posisi terkait.",
          "Sorot ikon kategori di statistik untuk membaca nama penilaiannya. Ikon juga dapat difokuskan dengan keyboard."
        ],
        "en": [
          "Prepare a game with moves and open Report.",
          "Press the report creation button and wait for processing. The same button can cancel processing.",
          "Select a chart point or move to inspect its position.",
          "Hover over a classification icon to read its name. The icons can also receive keyboard focus."
        ]
      },
      "catatan": {
        "id": [
          "Hasil bergantung pada engine dan batas pencariannya. Label langkah bukan keputusan mutlak tentang kualitas permainan.",
          "CP menampilkan evaluasi posisi. WDL menampilkan informasi menang, remis, dan kalah ketika datanya tersedia."
        ],
        "en": [
          "Results depend on the engine and search limits. Move classifications are not absolute judgments of playing quality.",
          "CP shows position evaluation. WDL shows win, draw and loss information when available."
        ]
      }
    },
    {
      "id": "papan-anotasi",
      "judul": {
        "id": "Anotasi dan editor posisi",
        "en": "Annotations and position editor"
      },
      "ringkasan": {
        "id": "Anotasi menambahkan komentar atau tanda pada langkah. Editor posisi digunakan untuk menyusun posisi yang ingin dianalisis.",
        "en": "Annotations attach comments or symbols to a move. The position editor lets you set up a position for analysis."
      },
      "langkah": {
        "id": [
          "Pilih langkah yang ingin diberi komentar lalu buka panel Anotasi.",
          "Isi komentar atau pilih tanda yang tersedia untuk langkah tersebut.",
          "Untuk menyusun posisi, buka editor posisi dan gunakan pilihan bidak serta pengaturan giliran dan hak rokade.",
          "Periksa posisi sebelum melanjutkan analisis."
        ],
        "en": [
          "Select the move you want to comment on and open Annotations.",
          "Enter a comment or choose an available annotation symbol.",
          "To set up a position, open the position editor and use its piece palette, side to move and castling rights controls.",
          "Check the position before continuing analysis."
        ]
      },
      "catatan": {
        "id": [
          "Hak rokade dan giliran harus sesuai posisi yang dimaksud.",
          "Simpan permainan melalui PGN bila ingin mempertahankan catatan."
        ],
        "en": [
          "Castling rights and the side to move must match the intended position.",
          "Save the game as PGN if you want to retain your annotations."
        ]
      }
    },
    {
      "id": "papan-repertoar",
      "judul": {
        "id": "Melatih repertoar pembukaan",
        "en": "Training an opening repertoire"
      },
      "ringkasan": {
        "id": "Repertoar menyimpan kartu langkah pembukaan untuk sisi Putih atau Hitam di perangkat ini.",
        "en": "Repertoires store opening-move cards for White or Black on this device."
      },
      "langkah": {
        "id": [
          "Buka Latihan Repertoar dari Papan lalu pilih Tambah jalur.",
          "Cari nama pembukaan atau ECO, pilih jalur dan warna latihan, lalu simpan jalur.",
          "Pilih Mulai belajar pada kartu koleksi untuk membuka detail garis lalu Mulai latihan, atau gunakan Latih jatuh tempo di kepala halaman.",
          "Mainkan langkah pembukaan. Jawaban benar membuka nilai Lagi, Sulit, Baik atau Mudah. Jawaban salah menampilkan langkah buku dan tombol Ulangi untuk menjadwalkan tinjauan ulang.",
          "Mode Tantangan memberi 30 detik per langkah dan tidak mengubah jadwal. Statistik tersedia dari Koleksi."
        ],
        "en": [
          "Open Repertoire Training from Board and choose Add line.",
          "Search by opening name or ECO, select a line and training side, then save the line.",
          "Choose Start learning on a collection card, then Start practice in the line details, or use Practice due cards in the page header.",
          "Play the opening move. A correct answer offers Again, Hard, Good or Easy ratings. An incorrect answer shows the book move and a Retry button to schedule another review.",
          "Challenge mode allows 30 seconds per move and does not change schedules. Statistics are available from Collection."
        ]
      },
      "catatan": {
        "id": [
          "Progres hanya disimpan pada peramban ini tanpa sinkronisasi akun. Menghapus data situs menghapus repertoar.",
          "Tantangan tetap memakai waktu nyata saat layar disembunyikan dan dapat langsung berakhir ketika dibuka kembali.",
          "Impor PGN dan ekspor cadangan repertoar belum tersedia."
        ],
        "en": [
          "Progress is stored only in this browser without account sync. Clearing site data removes your repertoire.",
          "Challenge time continues while the screen is hidden and may expire immediately when reopened.",
          "PGN import and repertoire backup export are not available yet."
        ]
      }
    },
    {
      "id": "papan-hand-brain",
      "judul": {
        "id": "Bermain Hand & Brain",
        "en": "Playing Hand & Brain"
      },
      "ringkasan": {
        "id": "Varian lokal dua pemain dengan jenis bidak yang diundi setiap giliran.",
        "en": "A local two-player variant with a randomly drawn piece type each turn."
      },
      "langkah": {
        "id": [
          "Buka Papan lalu pilih Main pada kartu Hand & Brain. Baca cara bermain di panel kanan lalu tekan Mulai untuk membuka panel permainan.",
          "Perhatikan giliran dan jenis bidak undian. Klik atau seret bidak berjenis itu untuk membuat langkah legal.",
          "Papan mengikuti giliran pemain. Riwayat menampilkan notasi langkah yang telah dimainkan.",
          "Pilih Partai baru untuk mengulang. Jika sudah ada langkah, konfirmasi dahulu untuk mengganti partai."
        ],
        "en": [
          "Open Board and choose Play on the Hand & Brain card. Read the instructions in the right panel and press Start to open the game panel.",
          "Check whose turn it is and the drawn piece type. Click or drag a piece of that type to make a legal move.",
          "The board follows the player to move. The history shows the notation of played moves.",
          "Choose New game to restart. If any moves have been played, confirm before replacing the game."
        ]
      },
      "catatan": {
        "id": [
          "Sistem hanya mengundi jenis bidak yang mempunyai langkah legal. Promosi otomatis menjadi menteri.",
          "Mode ini bukan permainan tim empat orang dan tidak menyediakan lawan mesin atau permainan daring.",
          "Berpindah menu mempertahankan partai selama tab masih terbuka. Muat ulang atau menutup tab menghapus partai."
        ],
        "en": [
          "The system only draws piece types with legal moves. Promotion is automatically to a queen.",
          "This is not a four-player team mode and has no engine opponent or online play.",
          "Switching menus keeps the game while its tab remains open. Reloading or closing the tab discards it."
        ]
      }
    },
    {
      "id": "papan-turing-test",
      "judul": {
        "id": "Menggunakan Turing Test",
        "en": "Using Turing Test"
      },
      "ringkasan": {
        "id": "Bandingkan langkah dari PGN dengan pilihan mesin pada posisi yang sama.",
        "en": "Compare a PGN move with the engine choice in the same position."
      },
      "langkah": {
        "id": [
          "Buka Papan lalu pilih Mulai pada kartu Turing Test.",
          "Tempel PGN atau masukkan nama pengguna Lichess lalu pilih Ambil PGN. Impor memerlukan internet dan mengambil hingga 30 partai publik.",
          "Pilih Mulai tebak. Stockfish lokal menyiapkan maksimal 10 soal pada kedalaman 10 dari paling banyak 300 kandidat acak mulai ply kedelapan. Langkah identik dilewati.",
          "Pilih notasi yang menurut Anda berasal dari PGN. Setelah menjawab, papan menampilkan langkah PGN dan kedua pilihan diberi label.",
          "Lanjutkan hingga skor akhir atau pilih Sesi baru dan konfirmasikan untuk menghapus soal serta skor."
        ],
        "en": [
          "Open Board and choose Start on the Turing Test card.",
          "Paste PGN or enter a Lichess username and choose Fetch PGN. Import requires internet and fetches up to 30 public games.",
          "Choose Start guessing. Local Stockfish prepares up to 10 questions at depth 10 from at most 300 random candidates starting at ply eight. Identical moves are skipped.",
          "Choose the notation you think comes from the PGN. After answering, the board shows the PGN move and both choices are labeled.",
          "Continue to the final score or choose New session and confirm to clear questions and score."
        ]
      },
      "catatan": {
        "id": [
          "Label manusia hanya mengikuti PGN dan bukan verifikasi asal langkah atau deteksi kecurangan.",
          "Persiapan dan impor dibatalkan saat meninggalkan layar. Soal yang sudah siap tetap tersedia selama tab terbuka. Muat ulang atau menutup tab menghapus sesi.",
          "Batas PGN adalah 1 MB. PGN diproses lokal dan tidak disimpan ke akun. Nama pengguna yang diimpor dikirim ke Lichess."
        ],
        "en": [
          "The human label only follows the PGN and is not move-origin verification or cheat detection.",
          "Preparation and import are cancelled when leaving the screen. Prepared questions remain while the tab is open. Reloading or closing the tab discards the session.",
          "PGN input is limited to 1 MB. PGN is processed locally and is not saved to an account. Imported usernames are sent to Lichess."
        ]
      }
    },
    {
      "id": "papan-variants",
      "judul": {
        "id": "Menjelajahi Variants",
        "en": "Browsing Variants"
      },
      "ringkasan": {
        "id": "Panduan bermain 18 varian dalam empat kelompok: Catur mini (papan kecil), Bidak khusus, Pasukan tidak seimbang, dan Aturan lain (cara menang lain). Katalog di bawah mencantumkan ukuran papan serta posisi awal FEN setiap varian.",
        "en": "A guide to 18 variants in four groups: Mini chess (mini boards), Special pieces, Uneven armies, and Other rules (other ways to win). The catalog below lists each variant's board size and starting FEN."
      },
      "langkah": {
        "id": [
          "Buka Papan lalu pilih Buka pada kartu Variants, atau buka #/variants untuk masuk hub.",
          "Jelajahi katalog per kelompok. Setiap kartu menampilkan pratinjau posisi awal dan ukuran papan. Gunakan tab keluarga dan panah kiri/kanan (atas/bawah saat vertikal); jika ada partai berlangsung, pilih Lanjutkan.",
          "Pilih satu varian untuk membuka layar setelannya: papan posisi awal, pilihan lawan (bot dengan tingkat kekuatan atau dua pemain), waktu jam, warna bidak, dan opsi permainan varian.",
          "Untuk bot, pilih bot dengan tingkat kekuatan (Elo) yang diinginkan; untuk dua pemain, pilih Dua pemain dan gunakan satu layar. Warna Putih, Hitam, atau Acak tersedia saat melawan bot; dua pemain dapat mengaktifkan Balik papan setiap giliran.",
          "Buka Opsi untuk memilih Tanpa jam (bawaan) atau waktu Bullet, Blitz, Rapid, serta bantuan yang tersedia: bar evaluasi, panah saran, dan umpan balik langkah. Kartu membuka #/variants/<slug>; Main membuka #/variants/<slug>/play. Di setelan, Kembali membawa Anda ke katalog.",
          "Di layar bermain, klik atau ketuk bidak lalu petak tujuan, atau seret bidak. Bot menjawab otomatis; daftar langkah dan pengumum langkah mengikuti partai. Panel evaluasi, bila diaktifkan, berupa bar di tepi papan pada desktop atau pita di atas papan pada layar kecil.",
          "Pada baris promosi, pilih bidak bila beberapa pilihan muncul. Jika promosi otomatis diaktifkan di Pengaturan Maestro, pilihan pertama dipakai (biasanya menteri). F membalik papan aktif yang terlihat hanya saat orientasi Otomatis; override Putih/Hitam di Pengaturan tetap menentukan tampilan. Pintasan tidak berlaku saat mengetik atau dialog terbuka.",
          "Setelah partai selesai dan tersimpan, pilih Tinjauan partai untuk membuka #/review/<id>. Gunakan daftar langkah dan tombol navigasi untuk memutar ulang posisi; saat orientasi Otomatis, F juga dapat membalik papan tinjauan.",
          "Jika ID kosong, partai atau varian tidak ditemukan, atau penyimpanan gagal, #/review menampilkan Partai tidak ditemukan dan tautan kembali ke Varian. Jika data atau aturan gagal dimuat, gunakan Coba lagi."
        ],
        "en": [
          "Open Board and choose Open on the Variants card, or open #/variants to enter the hub.",
          "Browse the catalog by group. Each card shows the starting position and board size. Use the family tabs and Left/Right arrows (Up/Down when vertical); choose Continue if a game is in progress.",
          "Pick a variant to open its setup screen: the starting board, opponent choice (a bot with a strength level, or two players), clock time, piece colors, and variant-specific options.",
          "For a bot, choose a bot at the desired strength (Elo); for two players, choose Two players and share one screen. White, Black, or Random is available against a bot; two players can enable Flip the board every turn.",
          "Open Options to choose No clock (the default) or a Bullet, Blitz, or Rapid time, plus the available help: evaluation bar, suggestion arrows, and move feedback. A card opens #/variants/<slug>; Play opens #/variants/<slug>/play. On setup, Back returns to the catalog.",
          "On the play screen, click or tap a piece then its target square, or drag the piece. The bot replies automatically; the move list and move announcer follow the game. When enabled, the evaluation panel is a bar beside the board on desktop or a strip above it on small screens.",
          "On a promotion rank, choose a piece if several options appear. If automatic promotion is enabled in Maestro Settings, the first choice is used (usually the queen). F flips the active, visible board only with Automatic orientation; the White/Black override in Settings still controls the view. The shortcut does not act while typing or while a dialog is open.",
          "After a game ends and is saved, choose Game review to open #/review/<id>. Use the move list and navigation buttons to replay positions; with Automatic orientation, F also flips the review board.",
          "If the ID is empty, the game or variant is missing, or saving failed, #/review shows Game not found and a link back to Variants. If the data or rules fail to load, choose Retry."
        ]
      },
      "catatan": {
        "id": [
          "Di layar bermain, ketuk bidak lalu petak tujuan: titik menandai langkah sah, cincin menandai tangkapan, dan kotak menandai langkah terakhir pada petak asal dan tujuan. Di baris promosi, pilihan muncul bila ada beberapa bidak dan promosi otomatis tidak aktif.",
          "Lawan mesin (bot) tersedia dengan berbagai tingkat kekuatan. Jam waktu tersedia untuk permainan melawan bot maupun dua pemain, dan dapat dinonaktifkan.",
          "Bidak khusus: amazon = menteri + kuda; kanselir = benteng + kuda; arskup (uskup agung) = gajah + kuda. Ikon dasar memakai lencana kecil bidak kedua.",
          "Knightmate: kuda raja (royalKnight, ditampilkan sebagai Kuda ratu) bergerak seperti kuda dan harus diskakmat; manusia (commoner) bergerak seperti raja tetapi bukan raja. Ikonnya: kuda + lencana raja, dan raja + lencana pion.",
          "Huruf FEN khusus tergantung varian: a = amazon pada Amazon, arskup pada Capablanca; c = kanselir pada Capablanca/Catur hampir; m = amazon pada Maharajah, manusia pada Knightmate; k = kuda raja pada Knightmate. Huruf besar menandai Putih.",
          `Catur mini — Gardner (gardner), 5×5: lima pion per pihak; belakang benteng, kuda, gajah, menteri, raja; tanpa rokade atau langkah pion ganda. FEN: ${posisiAwalVarian.gardner}`,
          `Catur mini — Los Alamos (losalamos), 6×6: enam pion per pihak; tanpa gajah, rokade, atau langkah pion ganda. FEN: ${posisiAwalVarian.losalamos}`,
          `Catur mini — Microchess (microchess), 4×5: satu pion per pihak (Putih d2, Hitam a4); belakang benteng, gajah, kuda, raja; tanpa rokade atau langkah pion ganda. FEN: ${posisiAwalVarian.microchess}`,
          `Catur mini — Catur kecil (petty), 5×6: lima pion per pihak; menteri di sudut a1/a6; tanpa rokade atau langkah pion ganda. FEN: ${posisiAwalVarian.petty}`,
          `Bidak khusus — Capablanca (capablanca), 10×8: sepuluh pion per pihak; arskup c1/c8 dan kanselir h1/h8 tambahan di baris belakang. FEN: ${posisiAwalVarian.capablanca}`,
          `Bidak khusus — Amazon (amazon), 8×8: posisi catur biasa; menteri d1/d8 diganti amazon. FEN: ${posisiAwalVarian.amazon}`,
          `Bidak khusus — Catur hampir (almost), 8×8: posisi catur biasa; menteri d1/d8 diganti kanselir. FEN: ${posisiAwalVarian.almost}`,
          `Bidak khusus — Knightmate (knightmate), 8×8: raja e1/e8 menjadi kuda raja; kuda b1/g1/b8/g8 menjadi manusia. FEN: ${posisiAwalVarian.knightmate}`,
          `Pasukan tidak seimbang — Horde (horde), 8×8: 36 pion Putih tanpa raja pada baris 1–5 melawan pasukan Hitam standar. FEN: ${posisiAwalVarian.horde}`,
          `Pasukan tidak seimbang — Maharajah (maharajah), 8×8: Amazon Putih tunggal di e1 melawan pasukan Hitam standar; Putih mulai. FEN: ${posisiAwalVarian.maharajah}`,
          `Pasukan tidak seimbang — Pemberontakan petani (peasant), 8×8: Putih raja e1 dan delapan pion; Hitam raja e8, tiga kuda, dan pion e7. FEN: ${posisiAwalVarian.peasant}`,
          `Pasukan tidak seimbang — Lemah! (weak), 8×8: Putih standar; Hitam memiliki raja, tujuh kuda, dan enam belas pion. FEN: ${posisiAwalVarian.weak}`,
          `Pasukan tidak seimbang — Serangan Brigade Ringan (brigade), 8×8: Putih raja e1, tiga menteri b1/d1/g1 dan delapan pion; Hitam raja, tujuh kuda dan delapan pion; tanpa rokade. FEN: ${posisiAwalVarian.brigade}`,
          `Aturan lain — Raja bukit (kingofthehill), 8×8: posisi catur standar; petak tujuan d4, e4, d5, e5. FEN: ${posisiAwalVarian.kingofthehill}`,
          `Aturan lain — Tiga skak (threecheck), 8×8: posisi catur standar; penghitung 3+3 skak. FEN: ${posisiAwalVarian.threecheck}`,
          `Aturan lain — Atomik (atomic), 8×8: posisi catur standar; tangkapan meledak. FEN: ${posisiAwalVarian.atomic}`,
          `Aturan lain — Anticatur (antichess), 8×8: posisi catur standar tanpa rokade; tangkapan wajib. FEN: ${posisiAwalVarian.antichess}`,
          `Aturan lain — Balapan raja (racingkings), 8×8: kedua pasukan pada baris 1–2; raja Hitam a2, Putih h2. FEN: ${posisiAwalVarian.racingkings}`,
          "Aturan terminal — Maharajah: jika Amazon Putih ditangkap atau hilang, Hitam menang 0-1 dengan alasan goal (aturan varian), bukan pat. Contoh e2e1: benteng Hitam dari e2 menangkap Amazon di e1. Pat sungguhan tetap 1/2-1/2; skakmat raja Hitam tetap kemenangan Putih.",
          "Aturan terminal — Horde: Hitam menang jika semua pion Putih ditangkap; Putih menang dengan skakmat. Raja bukit: raja di d4/e4/d5/e5 atau skakmat. Tiga skak: skak ketiga atau skakmat.",
          "Aturan terminal — Atomik: ledakkan raja lawan; bidak yang menangkap, yang ditangkap, dan tetangga bukan pion lenyap. Anticatur: tangkapan wajib; kehabisan bidak atau langkah menang, raja hanyalah bidak biasa. Balapan raja: raja pertama ke baris 8 menang; memberi skak dilarang.",
          "Batas papan: ukuran non-8×8 dan koordinat mengikuti FEN (kolom×baris); pion Putih promosi di baris 5 pada Gardner/Microchess, 6 pada Los Alamos/Catur kecil, dan 8 pada papan 8 baris; pion Hitam di baris 1. Jangan mengasumsikan rokade atau langkah pion dua petak tersedia; gunakan penanda langkah sah. FEN memakai angka untuk petak kosong, huruf besar untuk Putih dan huruf kecil untuk Hitam.",
          "Batas engine/bot: Fairy-Stockfish lokal memuat aturan melalui WebAssembly dan menjalankan bot/evaluasi di pekerja. Rating bot pada varian hanya perkiraan kekuatan, bukan jaminan pembukaan atau gaya; dua pemain berarti satu layar, bukan permainan daring.",
          "Setelan: warna pilihan diingat per varian; jam dan balik papan otomatis diingat lintas varian. Bawaan warna adalah Hitam untuk Horde dan Maharajah, Putih untuk varian lain; dua pemain mulai dari sisi Putih.",
          "Batas bantuan: bar evaluasi, panah saran, dan umpan balik langkah hanya melawan bot; panah ancaman dan panel jalur engine tidak tersedia pada Varian. Jika bot gagal memuat, gunakan Coba lagi.",
          "Batas verifikasi: pengujian peramban sejauh ini mencakup Chromium; Safari, Firefox, dan perangkat fisik belum diverifikasi."
        ],
        "en": [
          "On the play screen, tap a piece then its target square: a dot marks a legal move, a ring marks a capture, and boxes mark the last move's origin and destination. On a promotion rank, the chooser opens when several pieces are available and automatic promotion is off.",
          "Engine opponents (bots) are available at different strength levels. A clock is available for games against bots or two players and can be turned off.",
          "Special pieces: amazon = queen + knight; chancellor = rook + knight; archbishop = bishop + knight. The base icon carries a small badge for the second piece.",
          "Knightmate: the royal knight (royalKnight) moves like a knight and must be mated; the man (commoner) moves like a king but is not royal. Their icons are knight + king badge and king + pawn badge.",
          "Special FEN letters depend on the variant: a = amazon in Amazon, archbishop in Capablanca; c = chancellor in Capablanca/Almost chess; m = amazon in Maharajah, man in Knightmate; k = royal knight in Knightmate. Uppercase means White.",
          `Mini chess — Gardner (gardner), 5×5: five pawns per side; back rank rook, knight, bishop, queen, king; no castling or double pawn step. FEN: ${posisiAwalVarian.gardner}`,
          `Mini chess — Los Alamos (losalamos), 6×6: six pawns per side; no bishops, castling, or double pawn step. FEN: ${posisiAwalVarian.losalamos}`,
          `Mini chess — Microchess (microchess), 4×5: one pawn per side (White d2, Black a4); back rank rook, bishop, knight, king; no castling or double pawn step. FEN: ${posisiAwalVarian.microchess}`,
          `Mini chess — Petty chess (petty), 5×6: five pawns per side; queen in the corners a1/a6; no castling or double pawn step. FEN: ${posisiAwalVarian.petty}`,
          `Special pieces — Capablanca (capablanca), 10×8: ten pawns per side; extra archbishop c1/c8 and chancellor h1/h8 on the back rank. FEN: ${posisiAwalVarian.capablanca}`,
          `Special pieces — Amazon (amazon), 8×8: standard setup; queens d1/d8 are replaced by amazons. FEN: ${posisiAwalVarian.amazon}`,
          `Special pieces — Almost chess (almost), 8×8: standard setup; queens d1/d8 are replaced by chancellors. FEN: ${posisiAwalVarian.almost}`,
          `Special pieces — Knightmate (knightmate), 8×8: kings e1/e8 become royal knights; knights b1/g1/b8/g8 become men. FEN: ${posisiAwalVarian.knightmate}`,
          `Uneven armies — Horde (horde), 8×8: 36 White pawns without a king on ranks 1–5 face a standard Black army. FEN: ${posisiAwalVarian.horde}`,
          `Uneven armies — Maharajah (maharajah), 8×8: a lone White amazon on e1 faces a standard Black army; White moves first. FEN: ${posisiAwalVarian.maharajah}`,
          `Uneven armies — Peasants' revolt (peasant), 8×8: White has king e1 and eight pawns; Black has king e8, three knights, and pawn e7. FEN: ${posisiAwalVarian.peasant}`,
          `Uneven armies — Weak! (weak), 8×8: White is standard; Black has a king, seven knights, and sixteen pawns. FEN: ${posisiAwalVarian.weak}`,
          `Uneven armies — Charge of the Light Brigade (brigade), 8×8: White has king e1, queens b1/d1/g1 and eight pawns; Black has a king, seven knights and eight pawns; no castling. FEN: ${posisiAwalVarian.brigade}`,
          `Other rules — King of the hill (kingofthehill), 8×8: standard setup; goal squares d4, e4, d5, e5. FEN: ${posisiAwalVarian.kingofthehill}`,
          `Other rules — Three-check (threecheck), 8×8: standard setup; 3+3 check counter. FEN: ${posisiAwalVarian.threecheck}`,
          `Other rules — Atomic (atomic), 8×8: standard setup; captures explode. FEN: ${posisiAwalVarian.atomic}`,
          `Other rules — Antichess (antichess), 8×8: standard setup without castling; captures are compulsory. FEN: ${posisiAwalVarian.antichess}`,
          `Other rules — Racing kings (racingkings), 8×8: both armies are on ranks 1–2; Black king a2, White king h2. FEN: ${posisiAwalVarian.racingkings}`,
          "Terminal rules — Maharajah: if the White amazon is captured or gone, Black wins 0-1 with reason goal (variant rule), not stalemate. Example e2e1: a Black rook from e2 captures the amazon on e1. Genuine stalemate remains 1/2-1/2; checkmating the Black king still wins for White.",
          "Terminal rules — Horde: Black wins by capturing every White pawn; White wins by checkmate. King of the hill: king on d4/e4/d5/e5 or checkmate. Three-check: the third check or checkmate.",
          "Terminal rules — Atomic: blow up the enemy king; the capturing and captured pieces and adjacent non-pawns vanish. Antichess: captures are compulsory; running out of pieces or moves wins, and the king is ordinary. Racing kings: first king to rank 8 wins; giving check is forbidden.",
          "Board limits: non-8×8 dimensions and coordinates follow FEN (files×ranks); White pawns promote on rank 5 in Gardner/Microchess, rank 6 in Los Alamos/Petty chess, and rank 8 on eight-rank boards; Black pawns promote on rank 1. Do not assume castling or a double pawn step is available; use the legal-move markers. FEN uses digits for empty squares, uppercase for White and lowercase for Black.",
          "Engine/bot limits: local Fairy-Stockfish loads the rules through WebAssembly and runs bots/evaluation in a worker. Variant bot ratings are approximate strength, not a guarantee of openings or style; two players means one screen, not online play.",
          "Setup: color is remembered per variant; the clock and auto-flip are remembered across variants. The default color is Black for Horde and Maharajah, White for the others; two players start from White's side.",
          "Assistance limits: the evaluation bar, suggestion arrows, and move feedback are for bot games only; threat arrows and an engine-line panel are unavailable in Variants. If the bot fails to load, choose Retry.",
          "Browser verification: testing so far covers Chromium; Safari, Firefox, and physical devices have not been verified."
        ]
      }
    }
  ]
};

export default kelompok;
