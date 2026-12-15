const kelompok = {
  "id": "database",
  "judul": {
    "id": "Database dan pembukaan",
    "en": "Database and openings"
  },
  "artikel": [
    {
      "id": "database-buku",
      "judul": {
        "id": "Menggunakan buku pembukaan",
        "en": "Using the opening book"
      },
      "ringkasan": {
        "id": "Buku pembukaan mencocokkan urutan langkah dengan garis pembukaan yang tersedia. Statistik berasal dari data buku, bukan evaluasi engine.",
        "en": "The opening book matches the move sequence against available opening lines. Its statistics come from the book rather than engine evaluation."
      },
      "langkah": {
        "id": [
          "Di Papan Analisis, buka Database lalu pilih sumber Lokal dan Pembukaan.",
          "Mainkan langkah untuk mempersempit garis yang cocok.",
          "Baca kode ECO, nama pembukaan, persentase hasil, dan jumlah pertandingan yang tersedia.",
          "Klik sebuah garis untuk membukanya di tab analisis baru. Daftar dapat digulir tanpa menggeser kontrol sumber."
        ],
        "en": [
          "On the analysis board, open Database and select Local and Openings.",
          "Play moves to narrow down matching lines.",
          "Read the ECO code, opening name, result percentages and available game count.",
          "Click a line to open it in a new analysis tab. Scroll the list without moving the source controls."
        ]
      },
      "catatan": {
        "id": [
          "Tidak adanya garis cocok tidak berarti langkah Anda ilegal atau buruk. Permainan mungkin sudah keluar dari buku."
        ],
        "en": [
          "No matching line does not mean your move is illegal or bad. The game may simply have left the book."
        ]
      }
    },
    {
      "id": "database-sumber",
      "judul": {
        "id": "Lokal, Grandmaster, dan Lichess",
        "en": "Local, Grandmaster and Lichess sources"
      },
      "ringkasan": {
        "id": "Database dapat menampilkan statistik langkah dan daftar partai dari sumber yang dipilih. Filter yang berlaku bergantung pada sumber tersebut.",
        "en": "The database displays move statistics and game lists from the chosen source. Available filters depend on that source."
      },
      "langkah": {
        "id": [
          "Pilih Lokal untuk memakai pilihan database lokal yang tersedia, termasuk Grandmaster.",
          "Pilih Lichess Semua untuk memakai explorer Lichess dengan filter kecepatan dan rating.",
          "Pilih Lichess Masters untuk data master. Filter kecepatan dan rating tidak berlaku pada sumber ini.",
          "Gunakan bagian statistik atau partai untuk membaca hasil. Jika akses Lichess meminta token, periksa bagian Opsi."
        ],
        "en": [
          "Choose Local to use the available local database choices, including Grandmaster.",
          "Choose Lichess All for the Lichess explorer with speed and rating filters.",
          "Choose Lichess Masters for master games. Speed and rating filters do not apply to this source.",
          "Use statistics or games to inspect results. If Lichess access requires a token, check Options."
        ]
      },
      "catatan": {
        "id": [
          "Data Lichess membutuhkan koneksi internet dan dapat dibatasi oleh layanan asal.",
          "Jangan membagikan token API dalam laporan masalah atau screenshot."
        ],
        "en": [
          "Lichess data requires internet access and may be limited by the upstream service.",
          "Do not include API tokens in issue reports or screenshots."
        ]
      }
    }
  ]
};

export default kelompok;
