# Avatar Play Bots — inventaris dan pemetaan

Sumber: [Delta-Polder-Indonesia/developer-code, branch `main`, folder `CarakterBots`](https://github.com/Delta-Polder-Indonesia/developer-code/tree/main/CarakterBots), revisi `f7d5b7a043f5847534292a0cb31a61a9fd1f514d`. Seluruh 30 berkas disalin apa adanya ke `public/images/bots/`, tanpa mengubah nama atau byte. Semua berformat PNG, 384×384 piksel, dan dapat didekode. Nama bot, rating, dan ID aplikasi tidak berubah.

## Pemetaan bot standar

| Bot (ID) | Elo | Berkas sumber / tujuan | Penggunaan |
| --- | ---: | --- | --- |
| Pip (`pip`) | 250 | `FajarNugroho.png` | `neutral` |
| Lola (`lola`) | 400 | `NadiaPutri.png` | `neutral` |
| Teo (`teo`) | 600 | `DimasSaputra.png` | `neutral` |
| Marga (`marga`) | 800 | `AyuLestari.png` | `neutral` |
| Iván (`ivan`) | 1000 | `BudiSantoso.png` | `neutral` |
| Noa (`noa`) | 1200 | `DewiAnggraini.png` | `neutral` |
| Rafa (`rafa`) | 1400 | `AndiKurniawan.png` | `neutral` |
| Kira (`kira`) | 1600 | `SitiRahmawati.png` | `neutral` |
| Óscar (`oscar`) | 1800 | `Rizky_Pratama.png` | `neutral` |
| Vera (`vera`) | 2000 | `IntanPermata.png` | `neutral` |
| Boris (`boris`) | 2200 | `ArifHidayat.png` | `neutral` |
| Elena (`elena`) | 2500 | `FitriHandayani.png` | `neutral` |
| Stockfish (`stockfish`) | 3200 | `Engine.png` | `neutral` |

Sumber tidak menyertakan pasangan ekspresi `neutral`/`happy`/`sad`. Masing-masing berkas di atas adalah satu gambar tetap; beberapa karakter memang tersenyum secara bawaan. `happy` dan `sad` tetap menggunakan aset lama, yaitu `<id>-happy.svg` / `<id>-sad.svg` untuk 12 bot manusia dan `stockfish-happy.webp` / `stockfish-sad.webp` untuk Stockfish. Seluruh 75 aset lama dipertahankan; avatar rival `rival-0`–`rival-11` tetap memakai SVG lama dan tidak dipetakan ulang. Avatar clone tetap memakai inisial.

## 17 berkas tambahan (tidak dipetakan ke bot standar)

Nama berkas ini tidak menyebut bot atau ekspresi. Semua menampilkan karakter berbeda, bukan set ekspresi untuk bot standar; tidak ada pemetaan otomatis ke bot atau rival.

| Berkas sumber / tujuan | Karakter / ekspresi bawaan |
| --- | --- |
| `577717284.d79fb09d.384x384o.11491413c143.png` | Karakter perempuan rambut biru, senyum tipis |
| `577717368.93ff1ef5.384x384o.605f0e63758a.png` | Raja berjanggut dan bermahkota, ekspresi tegas |
| `586180682.19b50cac.384x384o.d46d42721994.png` | Perempuan berambut cokelat, tersenyum |
| `595311444.b579a591.384x384o.81a9fc9a9349.png` | Laki-laki berambut hitam, tersenyum |
| `596498326.b2c9b107.384x384o.0d2a8b90d856.png` | Karakter abu-abu bertelinga panjang, mata merah |
| `604688818.3e84cdf0.384x384o.266c2b19e04b.png` | Laki-laki berjanggut dan berjaket merah, ekspresi tenang |
| `607299580.e023ee0a.384x384o.84fa3fe0c013.png` | Laki-laki berambut pirang dan berjaket biru, ekspresi tegas |
| `607302206.4816ad5c.384x384o.4c21ace85c94.png` | Laki-laki berambut pendek pirang dan bersinglet putih, tersenyum |
| `627467392.ddc7fdab.384x384o.677cce59e832.png` | Laki-laki berambut hitam dan berkaus hitam, ekspresi tenang |
| `627918314.5e46aaf0.384x384o.951a8f63240b.png` | Karakter primata krem, mulut terbuka |
| `627918930.25f2e0ce.384x384o.db1009625422.png` | Perempuan berambut hitam, berkacamata hitam dan berjaket biru |
| `627919630.6c0af1c8.384x384o.0016966da708.png` | Karakter hijau, mata menyipit |
| `627920146.5909885e.384x384o.c7332bc6c48a.png` | Karakter pirang dengan aksesori kepala putih, tersenyum |
| `627920490.78cecfba.384x384o.e36969c3afda.png` | Laki-laki berambut panjang, berkacamata dan berjanggut, ekspresi tenang |
| `642900754.4167df17.384x384o.70b301c896d9.png` | Laki-laki berkulit gelap, bertopi dan berkacamata hitam, tersenyum |
| `647382402.80003e9e.384x384o.d7b7bde3699e.png` | Laki-laki berjanggut dan mengenakan headphone merah, ekspresi tenang |
| `648372284.42a067fc.384x384o.2bdb07dce6bf.png` | Laki-laki berjanggut dengan latar gelap, mulut terbuka |

## Integrasi

- `BotAvatar.tsx` memetakan gambar baru untuk `neutral`; pemetaan dipakai oleh profil setup, kategori dan tile `BotGrid`, kartu bot saat bermain, serta avatar native di papan Play Bots melalui `botPortrait`.
- Semua URL memakai `berkasPublik` sehingga tetap benar dengan `NEXT_PUBLIC_BASE_PATH`. Ukuran kotak dan rasio 1:1 tetap sama; `object-cover` digunakan tanpa mengubah dimensi atau memotong aset secara permanen.
- `BotAvatar` dipakai bersama oleh Variants: bot standar dan avatar Stockfish yang dipinjam challenge ikut memakai gambar neutral baru; logika permainan serta file fitur Variants tidak diubah. Rival dan clone tetap seperti sebelumnya.

## Verifikasi

- `npm run lint`, `npm run typecheck`, dan `npm run build`: lulus.
- `npm test`: 1.995/1.995 lulus; tes terkait Play Bots + Variants: 21/21 lulus. Tes memeriksa pemetaan, ekspresi lama, rival, clone, serta CRC/dekompresi seluruh 30 PNG.
- Browser Chromium desktop 1366×768 dan mobile 390×844: seluruh 13 avatar diperiksa pada kategori, tile, profil setup, kartu permainan, dan avatar native papan; seluruh 105 aset HTTP/didekode; tidak ada 404 atau galat halaman. Semua avatar yang dipetakan tampil persegi dan memakai `object-cover`.
- 30 berkas baru dibandingkan byte demi byte dengan sumber; 75 aset lama tetap utuh. Tidak ada commit atau push.
