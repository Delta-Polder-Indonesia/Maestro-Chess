# Interaction, Indicators & Animation

Dokumen ini melengkapi [SKILL.md](../SKILL.md). Gunakan ketika mengerjakan input pointer/touch/keyboard, legal move indicators, arrows, highlights, audio, atau animasi.

## 1. Model interaksi berbasis state

Gunakan state machine eksplisit. Nama state boleh menyesuaikan arsitektur yang sudah ada, tetapi transisi dan invariants harus jelas.

| State | Makna | Input yang diizinkan |
|---|---|---|
| Idle | Tidak ada bidak/gesture dipilih | Select, keyboard focus, annotations |
| Selected | Bidak terpilih dan legal targets dihitung | Select another, deselect, choose target, begin drag |
| Dragging | Gesture aktif; posisi logis belum berubah | Pointer/touch move, release, cancel |
| Awaiting promotion | Move mencapai rank promosi dan menunggu pilihan | Choose piece, cancel according to mode |
| Committing | Move sudah lolos validasi dan sedang disinkronkan | Ignore/reject duplicate input |
| Animating | Visual transisi dari posisi sebelumnya ke posisi committed | Cancel/reset/navigation policy |
| Disabled | Mode/position tidak mengizinkan input | No move input |

State machine tidak harus memblokir semua input selama animasi jika sistem dapat menyinkronkan input dengan aman. Kebijakan itu harus eksplisit dan teruji.

## 2. Transisi yang wajib ditentukan

- Idle → Selected: pilih bidak yang dapat digerakkan.
- Selected → Idle: pilih bidak yang sama lagi atau batalkan.
- Selected → Selected: pilih bidak sendiri lain.
- Selected → Committing: tujuan legal dipilih.
- Selected → Idle: tujuan ilegal/kosong sesuai kebijakan.
- Selected → Dragging: pointer/touch mulai menyeret bidak.
- Dragging → Committing: dilepas pada tujuan legal.
- Dragging → Selected/Idle: batal atau tujuan ilegal; kembalikan bidak.
- Committing → Awaiting promotion: jika promosi membutuhkan pilihan.
- Committing → Animating: posisi baru berhasil diterapkan.
- Animating → Idle: visual selesai dan final render cocok dengan state.
- Any transient state → Idle/Disabled: position reset, navigation, unmount, mode change atau cancellation sesuai kontrak.

Pastikan setiap jalur terminal membersihkan pointer capture, drag ghost, temporary highlight, pending callbacks dan timer.

## 3. Pointer dan drag

- Gunakan satu model pointer events bila kompatibel dengan codebase; jangan memasang mouse dan touch handler ganda tanpa kebutuhan.
- Simpan pointerId dan petak sumber saat gesture dimulai.
- Gunakan pointer capture jika diperlukan, dan tangani `pointerup`, `pointercancel`, `lostpointercapture`.
- Tentukan ambang drag agar click kecil tidak keliru dianggap drag; gunakan nilai berdasarkan pengujian device, bukan asumsi.
- Hit testing harus menghitung petak dari bounding rectangle papan aktual dan orientasi terkini.
- Jangan memakai stale bounding rect setelah resize/scroll/orientation change.
- Drag ghost tidak boleh mengubah posisi DOM/state yang menjadi sumber kebenaran.
- Pada pointerup, hitung target terakhir secara konsisten walau pointer berada di tepi.
- Jika pointer keluar papan, jangan menjatuhkan bidak pada petak yang salah.
- Hentikan native image drag/selection bila mengganggu, tanpa menonaktifkan interaksi browser di luar papan.
- Jangan mengirim click kedua setelah drag selesai.

## 4. Click, tap dan keyboard parity

Buat satu fungsi intent langkah yang dipakai semua input. Input hanya menentukan `from`, `to`, dan sumber interaksi; legalitas dan dispatch tidak berbeda berdasarkan perangkat.

Uji:
- click source → click destination;
- tap source → tap destination;
- drag source → destination;
- keyboard focus source → Enter/Space → Arrow keys → Enter/Space;
- Escape saat selected;
- Escape saat promotion;
- click bidak sama untuk deselect;
- pilih bidak sendiri lain;
- tujuan legal kosong;
- tujuan capture;
- tujuan ilegal;
- klik papan ketika mode disabled;
- click setelah drag;
- input cepat berulang.

Jangan membiarkan focus state dan selected state menjadi dua sumber kebenaran yang tidak sinkron.

## 5. Legal move indicators

- Indikator diturunkan dari legal move list posisi dan bidak terpilih.
- Titik tujuan kosong dan penanda capture harus mudah dibedakan.
- Jangan menampilkan titik pada petak yang hanya pseudo-legal.
- Indikator harus hilang saat deselect, posisi berubah, move commit, mode berubah atau pilihan tidak lagi valid.
- Preferensi menyembunyikan titik hanya mengubah presentasi, bukan legal move calculation.
- Indicator layer harus pointer-transparent jika tidak sengaja memblokir click/drag.

## 6. Highlight precedence

Tetapkan urutan visual yang terdokumentasi. Contoh prioritas yang dapat diadaptasi terhadap design system:
1. fokus keyboard yang aktif;
2. status check/checkmate pada raja;
3. drag target atau selected square;
4. capture/legal destination;
5. last move;
6. hover;
7. custom annotation.

Urutan final harus menjaga status kritis tetap terbaca. Jangan menimpa semua indikator dengan satu class CSS atau inline style yang membuat status lain hilang. Gunakan token warna/kelas dari design system; jangan membuat palet baru tanpa persetujuan.

## 7. Arrows dan square annotations

- Koordinat panah disimpan secara logis, bukan sebagai pixel.
- Saat resize/flip, panah diproyeksikan ulang.
- Panah dan highlight tidak boleh menelan event papan.
- Jika fitur mendukung klik kanan + drag, pastikan tidak memicu menu konteks yang mengganggu dan sediakan alternatif untuk touch.
- Klik kanan pada petak dapat menghapus atau mengganti annotation hanya jika perilaku itu memang didefinisikan.
- Bedakan warna/jenis panah berdasarkan makna yang benar-benar dipakai aplikasi.
- Anotasi pengguna tidak boleh hilang saat navigasi langkah kecuali kontrak mode menyatakan demikian.
- Jangan menggabungkan panah engine, ancaman, variasi dan panah pengguna menjadi satu koleksi yang tidak dapat dibersihkan terpisah.

## 8. Animation controller

### 8.1 Data transisi
Animasi membutuhkan:
- posisi sebelum;
- posisi sesudah;
- move event/flag (normal, capture, castle, en passant, promotion);
- identitas posisi atau move;
- orientasi papan saat render;
- preferensi motion/duration.

Jangan menyimpulkan move dari perbedaan DOM setelah render bila move event sudah tersedia.

### 8.2 Interpolasi dan final state
- Posisi visual dapat diinterpolasi, tetapi final render harus berasal dari state posisi.
- Pada akhir animasi, hapus semua overlay/ghost.
- Jika animationend tidak terpanggil, fallback memastikan state visual selesai.
- Jika animasi baru menggantikan animasi lama, batalkan yang lama.
- Saat unmount atau navigation, bersihkan listener dan scheduled work.
- Jangan menggunakan timeout yang tidak dikelola atau callback yang menulis ke komponen unmounted.

### 8.3 Special move
- Capture: animasikan bidak bergerak dan hilangkan bidak tertangkap sekali.
- Castling: animasikan raja dan benteng secara sinkron.
- En passant: hilangkan bidak tertangkap dari square yang benar.
- Promotion: jangan tampilkan pion dan bidak hasil promosi sebagai dua bidak menetap.
- Undo/redo: gunakan transisi yang konsisten dan tidak memutar suara capture/step secara keliru.
- Position load/reset: pilih kebijakan no-animation atau transition eksplisit; jangan animasikan seluruh 32 bidak tanpa kebutuhan.

### 8.4 Reduced motion dan performa
- Hormati `prefers-reduced-motion: reduce`.
- Hormati preferensi animasi aplikasi jika tersedia.
- Animasi nonaktif harus tetap menyelesaikan input dan state dengan benar.
- Gunakan transform/opacity bila cocok, hindari animasi layout yang mahal.
- Jangan membuat 64 observer/timer/listener per petak.
- Uji perangkat mobile dan posisi papan pada ukuran berbeda.

## 9. Audio event mapping

Jika audio diaktifkan, petakan satu kali per move event:
- langkah normal;
- capture;
- check;
- game result;
- puzzle feedback jika mode punya suara.

Ketentuan:
- tidak ada suara pada selection, hover, drag start, invalid drop atau rerender;
- capture tidak memicu dua suara karena dua callback;
- mute mematikan suara tanpa mengubah langkah;
- audio decode/play gagal tidak boleh membatalkan move;
- asset dimuat/cached dengan lifecycle yang tepat;
- jangan autoplay suara saat halaman dibuka tanpa interaksi pengguna.

## 10. Debugging checklist untuk bug interaksi

Saat bug dilaporkan:
1. Catat perangkat, browser, viewport, orientasi, input method dan mode.
2. Catat posisi/FEN dan state awal.
3. Catat urutan event pointer/keyboard.
4. Catat source square, target square, orientation dan bounding rect.
5. Periksa apakah legal move list benar sebelum input.
6. Periksa apakah intent dikirim satu kali.
7. Periksa apakah rules engine menerima langkah.
8. Periksa state posisi/riwayat setelah commit.
9. Periksa animasi/overlay/indicator setelah commit.
10. Periksa apakah bug dapat direproduksi pada mode/papan lain.

Jangan langsung mengubah CSS jika akar masalah ternyata hit testing, stale state, pointer cancellation atau event duplication.
