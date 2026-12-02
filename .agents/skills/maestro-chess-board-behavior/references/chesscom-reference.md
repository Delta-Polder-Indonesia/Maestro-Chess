# Chess.com Reference Map & Adaptation Boundaries

Dokumen ini melengkapi [SKILL.md](../SKILL.md). Tujuannya mencatat referensi resmi yang dipakai untuk memahami pola perilaku papan, bukan membuat klaim bahwa Maestro Chess sudah memiliki semua fitur Chess.com.

## 1. Cara menggunakan referensi

- Utamakan dokumentasi resmi Chess.com Help Center.
- Gunakan halaman bantuan untuk memahami perilaku yang dijelaskan secara publik.
- Periksa ulang sumber ketika implementasi dikerjakan karena UI dan pengaturan Chess.com dapat berubah.
- Jangan menganggap satu artikel menjelaskan seluruh variasi web, Android, iOS, Live Chess, Analysis Board, dan Puzzle.
- Jangan menyalin source code, aset, tema proprietary, atau identitas visual Chess.com.
- Implementasikan pola interaksi dengan komponen, desain, arsitektur dan lisensi Maestro Chess.

## 2. Peta referensi resmi

| Topik | Referensi | Yang dapat dipelajari |
|---|---|---|
| Metode gerak | [How do I make moves in Live Chess?](https://support.chess.com/en/articles/8708726-how-do-i-make-moves-in-live-chess) | Drag pieces dan click/tap squares; dukungan metode berbeda menurut platform |
| Pengaturan papan | [How do I manage my settings?](https://support.chess.com/en/articles/8615285-how-do-i-manage-my-settings) | Kategori Board & Pieces, move methods, animation, sound |
| Live board settings | [How do I manage my Live Chess settings?](https://support.chess.com/en/articles/8614003-how-do-i-manage-my-live-chess-settings) | Coordinates, piece animation, move method, castling method, highlight move, sounds, legal moves, board orientation |
| Legal move dots | [How do I turn on/off the legal moves dots on the board?](https://support.chess.com/en/articles/8708625-how-do-i-turn-on-off-the-legal-moves-dots-on-the-board) | Indikator tujuan legal untuk bidak terpilih dan preferensi tampil/sembunyi |
| Piece animations | [What are the board animations on Chess.com?](https://support.chess.com/en/articles/9090964-what-are-the-board-animations-on-chess-com) | Pengaturan animasi papan pra/pasca permainan, move animations dan perayaan |
| Animation style | [How do I change piece animations?](https://support.chess.com/en/articles/15880023-how-do-i-change-piece-animations) | Pengaturan gaya/kecepatan animasi dan pertimbangan performa |
| Board and pieces themes | [How do I change my background, board, and pieces?](https://support.chess.com/en/articles/8594320-how-do-i-change-my-background-board-and-pieces) | Tema papan/bidak dan preferensi tampilan |
| Premove | [What are pre-moves and how do they work?](https://support.chess.com/en/articles/8562432-what-are-pre-moves-and-how-do-they-work) | Premove sebagai intent sebelum giliran; visual berbeda, pembatalan dan batasan |
| Arrows/highlights | [How can I draw arrows on the board like streamers do?](https://support.chess.com/en/articles/8568781-how-can-i-draw-arrows-on-the-board-like-streamers-do) | Gestur panah dan highlight petak pada desktop web |
| Analysis Board | [How do I use the analysis board?](https://support.chess.com/en/articles/8583825-how-do-i-use-the-analysis-board) | Membuat langkah untuk mengeksplorasi posisi, evaluasi, setup position dan variasi |
| Board sizing / flip | [How do I change my board size?](https://support.chess.com/en/articles/8609533-how-do-i-change-my-board-size) | Resize, focus/theatre mode dan flip board |

## 3. Perilaku yang layak dijadikan baseline Maestro Chess

Dokumentasi Chess.com mendukung pola-pola berikut sebagai referensi umum:
- drag-and-drop bidak;
- memilih bidak lalu memilih petak tujuan;
- legal move dots yang dapat ditampilkan/disembunyikan;
- highlight langkah yang dimainkan;
- pilihan metode rokade;
- pengaturan animasi bidak dan suara langkah;
- pengaturan tema papan dan bidak;
- flip board dan koordinat;
- panah dan highlight petak untuk analisis;
- eksplorasi posisi dan variasi pada analysis board.

Pola tersebut perlu disesuaikan dengan mode Maestro Chess dan kemampuan aktual repository.

## 4. Fitur yang tidak boleh diasumsikan berlaku untuk semua mode

- **Premove** adalah perilaku Live Chess, bukan kebutuhan otomatis papan analisis.
- **Clock, matchmaking, chat, resign/draw requests, server acknowledgement** merupakan konteks permainan live.
- **Pre/post-game celebration** bukan perilaku inti renderer papan.
- **Set Up Position** adalah mode editor, bukan gerak bidak normal.
- **Cloud Analysis** adalah fitur layanan Chess.com; Maestro Chess menggunakan arsitektur engine lokalnya sendiri sesuai README.
- **Right-click arrows** yang didokumentasikan untuk web tidak otomatis tersedia pada mobile.
- Pilihan setting Chess.com dapat berbeda antara web, Android dan iOS.

Jika fitur tidak ada di Maestro Chess, dokumentasikan sebagai tidak berlaku/tidak tersedia, bukan membuatnya dalam rangka menyamakan papan.

## 5. Prinsip kesetaraan

Kesetaraan yang dituju adalah kesetaraan kualitas interaksi dan konsistensi:
- gerakan terasa responsif dan dapat diprediksi;
- input tidak menghasilkan langkah ganda atau langkah ilegal;
- legal targets dan capture mudah dipahami;
- animasi jelas tetapi tidak menghambat;
- orientasi, koordinat dan highlight selalu benar;
- preferensi dapat mengubah presentasi tanpa mengubah aturan;
- keyboard/touch tetap dapat digunakan;
- mode analisis/editor/latihan tidak tercampur.

Tidak perlu meniru pixel-perfect layout, warna, piece set, sound asset, atau animasi dekoratif Chess.com.

## 6. Verifikasi sumber

Tautan di atas merupakan dokumentasi resmi Help Center yang diperiksa saat penyusunan skill pada 2 Desember 2026. Periksa ulang isi dan ketersediaannya sebelum membuat keputusan implementasi di masa mendatang.
