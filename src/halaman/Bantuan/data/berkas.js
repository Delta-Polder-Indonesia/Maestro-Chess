const kelompok = {
  "id": "berkas",
  "judul": {
    "id": "Berkas",
    "en": "Files"
  },
  "artikel": [
    {
      "id": "berkas-pengelolaan",
      "judul": {
        "id": "Mengelola berkas PGN",
        "en": "Managing PGN files"
      },
      "ringkasan": {
        "id": "Layar Berkas mengatur berkas dan folder PGN di dalam penyimpanan peramban: membuat, mencari, menyaring, mengubah, memindahkan, dan membuka partai langsung ke papan analisis.",
        "en": "The Files screen organizes PGN files and folders inside browser storage: create, search, filter, edit, move, and open games straight into the analysis board."
      },
      "langkah": {
        "id": [
          "Buka Berkas dari bilah navigasi kiri.",
          "Klik ikon berkas baru untuk membuat berkas (nama, jenis, dan PGN opsional) atau ikon folder baru untuk membuat folder; keduanya masuk ke folder yang sedang dipilih, atau ke akar bila belum ada pilihan.",
          "Gunakan kolom pencarian dan chip jenis (Repertoar, Partai, Turnamen, Teka-teki, Lainnya) untuk menyaring pohon; folder yang lolos penyaringan otomatis terentang.",
          "Klik folder untuk merentangkannya dan melihat jumlah isinya; klik berkas untuk menampilkan kartunya berisi daftar partai dan pratinjau papan.",
          "Klik Buka pada kartu, atau klik ganda berkas di pohon, untuk memuat partai ke papan analisis; panah di bawah pratinjau menelusuri langkah.",
          "Ubah nama atau jenis lewat ikon pensil; hapus berkas lewat klik kanan → Hapus atau tombol Delete; seret baris ke folder lain untuk memindahkan."
        ],
        "en": [
          "Open Files from the left navigation bar.",
          "Click the new-file icon to create a file (name, type, and optional PGN) or the new-folder icon to create a folder; both land in the currently selected folder, or at the root when nothing is selected.",
          "Use the search box and the type chips (Repertoire, Game, Tournament, Puzzle, Other) to filter the tree; folders that pass the filter expand automatically.",
          "Click a folder to expand it and see how many items it holds; click a file to show its card with the game list and board preview.",
          "Click Open on the card, or double-click a file in the tree, to load the game into the analysis board; the arrows under the preview step through the moves.",
          "Edit the name or type with the pencil icon; delete a file with right-click → Delete or the Delete key; drag a row onto another folder to move it."
        ]
      },
      "catatan": {
        "id": [
          "Berkas tersimpan di penyimpanan peramban (IndexedDB), bukan di folder disk, sehingga tampilannya sama di semua peramban dan tidak ikut tersinkron ke perangkat lain.",
          "Folder tidak memiliki menu hapus; tekan Delete saat folder terpilih untuk menghapus folder beserta seluruh isinya."
        ],
        "en": [
          "Files live in browser storage (IndexedDB), not in a disk folder, so the screen behaves the same in every browser and does not sync to other devices.",
          "Folders have no delete menu; press Delete while a folder is selected to remove it together with everything inside."
        ]
      }
    }
  ]
};

export default kelompok;
