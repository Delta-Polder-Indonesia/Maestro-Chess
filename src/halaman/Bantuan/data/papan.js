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
        "id": "Variants mengumpulkan ragam varian catur dalam empat kelompok: papan kecil, bidak khusus, pasukan tak seimbang, dan aturan menang lain.",
        "en": "Variants gathers chess variants in four groups: mini boards, special pieces, uneven armies, and other ways to win."
      },
      "langkah": {
        "id": [
          "Buka Papan lalu pilih Buka pada kartu Variants.",
          "Jelajahi katalog per kelompok. Setiap kartu menampilkan pratinjau posisi awal dan ukuran papan varian tersebut.",
          "Pilih satu varian untuk membuka layar setelannya: papan posisi awal, pilihan lawan (bot dengan tingkat kekuatan atau dua pemain), waktu jam, warna bidak, dan opsi permainan varian.",
          "Tekan Play untuk masuk layar bermain: papan interaktif, langkah otomatis dari bot bila memakai lawan mesin, pencatat langkah, pengumum langkah, dan panel evaluasi. Tekan Kembali untuk memilih varian lain."
        ],
        "en": [
          "Open Board and choose Open on the Variants card.",
          "Browse the catalog by group. Each card shows a preview of the variant's starting position and board size.",
          "Pick a variant to open its setup screen: the starting board, opponent choice (a bot with a strength level, or two players), clock time, piece colors, and variant-specific options.",
          "Press Play to enter the play screen: an interactive board, automatic moves when playing a bot, a move list, a move announcer, and an evaluation panel. Press Back to choose another variant."
        ]
      },
      "catatan": {
        "id": [
          "Di layar bermain, ketuk bidak lalu petak tujuan: titik menandai langkah sah, cincin menandai tangkapan, dan kotak menandai langkah terakhir. Pilihan promosi muncul otomatis di baris terakhir.",
          "Lawan mesin (bot) tersedia dengan berbagai tingkat kekuatan. Jam waktu tersedia untuk permainan melawan bot maupun dua pemain, dan dapat dinonaktifkan.",
          "Bidak khusus digambar sebagai bidak dasar yang menyerupai gerakannya dengan lencana kecil: amazon = menteri + kuda, kanselir = benteng + kuda, arskup = gajah + kuda, dan seterusnya."
        ],
        "en": [
          "On the play screen, tap a piece then its target square: a dot marks a legal move, a ring marks a capture, and a box marks the last move. The promotion chooser opens automatically on the final rank.",
          "Engine opponents (bots) are available at different strength levels. A clock is available for games against bots or two players and can be turned off.",
          "Special pieces are drawn as the base piece they resemble plus a small badge: amazon = queen + knight, chancellor = rook + knight, archbishop = bishop + knight, and so on."
        ]
      }
    }
  ]
};

export default kelompok;
