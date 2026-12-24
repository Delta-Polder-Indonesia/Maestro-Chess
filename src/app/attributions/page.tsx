/* Sebelum melakukan pekerjaan pada halaman Atribusi & lisensi, baca terlebih dahulu panduan di src/app/attributions/README.md. */
import type { Metadata } from "next";
import Link from "next/link";
import RailAtribusi from "./RailAtribusi";
import RingkasanLisensiMIT from "./RingkasanLisensiMIT";
import TeksLisensiMIT from "./TeksLisensiMIT";
import BahasaAtribusi, { ElemenAtribusi, TeksAtribusi } from "./BahasaAtribusi";
import "../../styles/ringkasan-lisensi-mit.css";
import "../../styles/attributions.css";

const judulId = "Atribusi dan Lisensi — Maestro Chess";
const deskripsiId = "Atribusi, lisensi, dan kode sumber perangkat lunak serta aset yang digunakan Maestro Chess.";
export const metadata: Metadata = { title: judulId, description: deskripsiId };

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const file = (path: string) => `${basePath}/${path}`;
const linkStyle = "landing-tautan";
const focusStyle = "landing-fokus";

export default function Attributions() {
  // The root layout locks the body; anchoring this scroll area prevents fragment
  // navigation from scrolling the hidden body as well as the page content.
  return (
    <BahasaAtribusi judulId={judulId} judulEn="Attributions and Licenses — Maestro Chess" deskripsiId={deskripsiId} deskripsiEn="Attributions, licenses, and source code for the software and assets used by Maestro Chess.">
    <main className="atribusi fixed inset-0 overflow-x-hidden overflow-y-auto" data-base-path={basePath || undefined}>
      <a href="#konten-atribusi" className={`sr-only z-50 landing-skip rounded-[4px] bg-backgroundBoxDarker px-4 py-2 font-semibold text-foreground outline outline-2 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 ${focusStyle}`}>
        <TeksAtribusi en="Skip to content">Lewati ke isi</TeksAtribusi>
      </a>

      <RailAtribusi hrefBeranda={file("")} />
      <div className="atribusi-lembar">
        <article id="konten-atribusi" tabIndex={-1} className="outline-none">
          <div className="atribusi-kop">
            <header className="atribusi-hero">
              {/* Static export needs the configured base path. */}
              <ElemenAtribusi tag="img" src={file("images/garuda-pancasila.svg")} alt="Lambang Garuda Pancasila" en={{ alt: "Garuda Pancasila emblem" }} width={100} height={100} draggable={false} className="atribusi-hero-lambang" />
              <p className="atribusi-hero-proyek">Maestro Chess</p>
              <h1 className="judul-halaman-atas"><TeksAtribusi en="Attributions and Licenses">Atribusi dan Lisensi</TeksAtribusi></h1>
              <p className="atribusi-hero-meta"><TeksAtribusi en="Document: MC/ATR/2026/01 · Updated: 2026">Dokumen: MC/ATR/2026/01 · Pembaruan: 2026</TeksAtribusi></p>
            </header>
          </div>

          <TeksLisensiMIT />
          <RingkasanLisensiMIT hrefLisensi={file("licenses/maestro-chess-MIT.txt")} />

          <ElemenAtribusi tag="section" id="daftar-atribusi" aria-label="Daftar komponen dan aset" en={{ "aria-label": "List of components and assets" }} className="atribusi-daftar scroll-mt-8">
            <div className="atribusi-section-head"><span aria-hidden="true"><TeksAtribusi en="01 / INDEX">01 / INDEKS</TeksAtribusi></span><h2 className="judul-halaman-artikel"><TeksAtribusi en="Main components">Komponen utama</TeksAtribusi></h2><span aria-hidden="true"><TeksAtribusi en="SOFTWARE / ENGINE">PERANGKAT LUNAK / MESIN</TeksAtribusi></span></div>
            <div className="atribusi-baris">
              <AttributionCard id="antarmuka" number="01" title="Antarmuka & analisis" titleEn="Interface & analysis" resources={
                <ul className="space-y-2">
                  <li><Local href="licenses/chessclub-MIT.txt"><TeksAtribusi en="ChessClub license">Lisensi ChessClub</TeksAtribusi></Local></li>
                  <li><Local href="licenses/brilliant-chess-MIT.txt"><TeksAtribusi en="Brilliant-Chess license">Lisensi Brilliant-Chess</TeksAtribusi></Local></li>
                  <li><Local href="licenses/chess-game-reviewer-MIT.txt"><TeksAtribusi en="ChessGameReviewer license">Lisensi ChessGameReviewer</TeksAtribusi></Local></li>
                </ul>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="Adapted from ">Diadaptasi dari </TeksAtribusi><External href="https://github.com/Delta-Polder-Indonesia/ChessClub">ChessClub</External><TeksAtribusi en=" (MIT, © 2025–2026 Delta-Polder-Indonesia), including the question bank and Chess Quiz mechanics, as well as the interface, scheduled practice rules and Repertoire Training challenges, local Hand &amp; Brain variant rules, Turing Test mechanics, and Lichess PGN import. ChessClub adapts "> (MIT, © 2025–2026 Delta-Polder-Indonesia), termasuk bank soal dan mekanik Kuis Catur serta antarmuka, aturan latihan berjadwal dan tantangan Latihan Repertoar serta aturan varian lokal Hand &amp; Brain dan mekanik Turing Test beserta impor PGN Lichess. ChessClub mengadaptasi </TeksAtribusi><External href="https://github.com/wdeloo/Brilliant-Chess">Brilliant-Chess</External><TeksAtribusi en=" (MIT, © 2025 Delo). Some components are also adapted from "> (MIT, © 2025 Delo). Sebagian komponen juga diadaptasi dari </TeksAtribusi><External href="https://github.com/SheyBoiCarti/ChessGameReviewer">ChessGameReviewer</External> (MIT, © 2026 Chess Game Reviewer contributors).</p>
              </AttributionCard>

              <AttributionCard id="stockfish" number="02" title="Engine Stockfish" titleEn="Stockfish engine" resources={
                <ul className="space-y-2">
                  <li><Local href="engine/source/COPYING.txt"><TeksAtribusi en="GPL-3.0 license">Lisensi GPL-3.0</TeksAtribusi></Local></li>
                  <li><Local href="engine/source/AUTHORS.txt"><TeksAtribusi en="Stockfish authors">Penulis Stockfish</TeksAtribusi></Local></li>
                  <li><a href="#sumber-stockfish" className={linkStyle}><TeksAtribusi en="Source code and NNUE networks">Kode sumber dan jaringan NNUE</TeksAtribusi></a></li>
                </ul>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="The Stockfish engine and the ">Mesin Stockfish dan distribusi </TeksAtribusi><External href="https://github.com/nmrugg/stockfish.js">stockfish.js</External><TeksAtribusi en=" distribution are licensed under GPL-3.0. All options are single-threaded and run locally in the browser. Stockfish 18 Lite (JS 18.0.8) uses the same WASM as the built-in Stockfish 18 Lite, with a different JavaScript loader."> dilisensikan GPL-3.0. Semua pilihan memakai satu utas dan berjalan lokal di peramban. Stockfish 18 Lite (JS 18.0.8) memakai WASM yang sama dengan Stockfish 18 Lite bawaan, dengan pemuat JavaScript berbeda.</TeksAtribusi></p>
              </AttributionCard>
            </div>

            <div className="atribusi-section-head"><span aria-hidden="true"><TeksAtribusi en="02 / CONTINUED">02 / LANJUTAN</TeksAtribusi></span><h2 className="judul-halaman-artikel"><TeksAtribusi en="Other components & assets">Komponen & aset lainnya</TeksAtribusi></h2><span aria-hidden="true"><TeksAtribusi en="SOFTWARE / ASSETS / DATA">PERANGKAT LUNAK / ASET / DATA</TeksAtribusi></span></div>
            <div className="atribusi-baris">
              <AttributionCard id="bendera" number="03" title="Bendera & huruf" titleEn="Flags & fonts" resources={
                <ul className="space-y-1">
                  <li><Local href="licenses/flag-icons-MIT.txt"><TeksAtribusi en="Flag license">Lisensi bendera</TeksAtribusi></Local></li>
                  <li><Local href="licenses/geist-OFL-1.1.txt"><TeksAtribusi en="Geist font license">Lisensi huruf Geist</TeksAtribusi></Local></li>
                  <li><Local href="licenses/archivo-OFL-1.1.txt"><TeksAtribusi en="Archivo font license">Lisensi huruf Archivo</TeksAtribusi></Local></li>
                  <li><Local href="licenses/ibm-plex-mono-OFL-1.1.txt"><TeksAtribusi en="IBM Plex Mono font license">Lisensi huruf IBM Plex Mono</TeksAtribusi></Local></li>
                </ul>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="Flags from ">Bendera dari </TeksAtribusi><External href="https://github.com/lipis/flag-icons">flag-icons</External><TeksAtribusi en=" (MIT, © 2013 Panayiotis Lipiridis). Geist Variable font by "> (MIT, © 2013 Panayiotis Lipiridis). Huruf Geist Variable oleh </TeksAtribusi><External href="https://github.com/vercel/geist-font">The Geist Project Authors</External><TeksAtribusi en=" (SIL OFL 1.1). Archivo by "> (SIL OFL 1.1). Archivo oleh </TeksAtribusi><External href="https://github.com/Omnibus-Type/Archivo">The Archivo Project Authors</External><TeksAtribusi en=" (© 2020, SIL OFL 1.1). IBM Plex Mono by "> (© 2020, SIL OFL 1.1). IBM Plex Mono oleh </TeksAtribusi><External href="https://github.com/IBM/plex">IBM Corp.</External> (© 2017, SIL OFL 1.1).</p>
              </AttributionCard>

              <AttributionCard id="bidak" number="04" title="Bidak catur" titleEn="Chess pieces" resources={
                <p className="kartu-paragraf"><External href="https://creativecommons.org/licenses/by-sa/3.0/"><TeksAtribusi en="CC BY-SA 3.0 license">Lisensi CC BY-SA 3.0</TeksAtribusi></External></p>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="Piece designs by ">Desain bidak oleh </TeksAtribusi><External href="https://en.wikipedia.org/wiki/User:Cburnett">Cburnett</External><TeksAtribusi en=", adapted as SVG components.">, diadaptasi sebagai komponen SVG.</TeksAtribusi></p>
                <p className="kartu-paragraf"><TeksAtribusi en="Additional piece sets (Alpha, California, Cardinal, Chessnut, Merida, Maestro, and others) were copied from the owner’s ChessClub repository, which sources assets from the lichess-org/lila collection. Each set has its own license, including CC BY-SA, Apache 2.0, GPLv2+, and CC BY-NC-SA; some branded assets may be proprietary. Author and license details are in public/bidak/CREDITS.md.">Set bidak tambahan (Alpha, California, Cardinal, Chessnut, Merida, Maestro, dan lainnya) disalin dari repositori ChessClub milik pemilik yang bersumber dari koleksi aset lichess-org/lila. Lisensi tiap set berbeda, termasuk CC BY-SA, Apache 2.0, GPLv2+ dan CC BY-NC-SA; sebagian aset bermerek dapat bersifat hak milik. Rincian penulis dan lisensi ada di public/bidak/CREDITS.md.</TeksAtribusi></p>
              </AttributionCard>

              <AttributionCard id="suara" number="05" title="Suara papan" titleEn="Board sounds" resources={
                <p className="kartu-paragraf"><Local href="licenses/lichess-AGPL-3.0.txt"><TeksAtribusi en="AGPL-3.0 license">Lisensi AGPL-3.0</TeksAtribusi></Local></p>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="Sounds from the standard ">Suara dari set standar </TeksAtribusi><External href="https://github.com/lichess-org/lila/tree/master/public/sound/standard">Lichess</External><TeksAtribusi en=" set, AGPL-3.0. Some filenames use the same sound.">, AGPL-3.0. Beberapa nama berkas menggunakan suara yang sama.</TeksAtribusi></p>
                <p className="kartu-paragraf"><TeksAtribusi en="Additional sound collections (Futuristic, Lisp, NES, Piano, Robot, SFX, WoodLand) were copied from ">Koleksi suara tambahan (Futuristic, Lisp, NES, Piano, Robot, SFX, WoodLand) disalin dari </TeksAtribusi><External href="https://github.com/franciscoBSalgueiro/en-croissant">En Croissant</External><TeksAtribusi en=" (GPL-3.0), which redistributes the "> (GPL-3.0), yang mendistribusikan ulang set suara </TeksAtribusi><External href="https://github.com/lichess-org/lila/tree/master/public/sound">Lichess</External><TeksAtribusi en=" sound set (AGPL-3.0). Each collection provides Move/Capture/Check (lisp also provides Castles); other board events still use the standard sounds."> (AGPL-3.0). Tiap koleksi menyediakan Move/Capture/Check (lisp juga Castles); peristiwa papan lainnya tetap memakai suara standar.</TeksAtribusi></p>
              </AttributionCard>

              <AttributionCard id="pembukaan" number="06" title="Buku pembukaan" titleEn="Opening book" resources={
                <p className="kartu-paragraf"><Local href="licenses/chess-openings-CC0.txt"><TeksAtribusi en="CC0 license">Lisensi CC0</TeksAtribusi></Local></p>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="The ChessClub opening table is built from ">Tabel pembukaan ChessClub diolah dari </TeksAtribusi><External href="https://github.com/lichess-org/chess-openings">lichess-org/chess-openings</External>, CC0 1.0.</p>
                <p className="kartu-paragraf"><TeksAtribusi en="Maestro’s analysis book expands that table to 27,826 theoretical positions: the ">Buku analisis Maestro memperkaya tabel itu menjadi 27.826 posisi teori: skrip </TeksAtribusi><code>scripts/generasi-buku-analisa.mjs</code><TeksAtribusi en=" script records positions along 18,713 opening lines (not just their final positions), preserving the previous labels as they were."> mencatat posisi sepanjang 18.713 garis pembukaan (bukan hanya posisi akhirnya), dengan label lama dipertahankan apa adanya.</TeksAtribusi></p>
              </AttributionCard>

              <AttributionCard id="teka-teki" number="07" title="Teka-teki" titleEn="Puzzles" resources={
                <p className="kartu-paragraf"><Local href="licenses/chess-openings-CC0.txt"><TeksAtribusi en="CC0 license">Lisensi CC0</TeksAtribusi></Local></p>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="The checkmate puzzle collection (5,486 puzzles) was copied from ChessClub and comes from the ">Koleksi teka-teki skakmat (5.486 soal) disalin dari ChessClub dan bersumber dari </TeksAtribusi><External href="https://database.lichess.org/#puzzles"><TeksAtribusi en="Lichess puzzle database">basis data puzzle Lichess</TeksAtribusi></External><TeksAtribusi en=", CC0 1.0. The rated tactics subset ">, CC0 1.0. Subset taktik berating </TeksAtribusi><code>teka-teki-rating.json</code><TeksAtribusi en=" (240 puzzles, rating 1001–1598, 49 themes) is also derived from the CC0 1.0 Lichess database for Rated Puzzles, Blitz, Survival, and Streak modes."> (240 soal, rating 1001–1598, 49 tema) juga diturunkan dari basis data Lichess berlisensi CC0 1.0 untuk mode Soal Rating, Kilat, Bertahan, dan Rentetan.</TeksAtribusi></p>
                <p className="kartu-paragraf"><TeksAtribusi en="Daily puzzles (7,097 puzzles, 2007–2026) come from ">Teka-teki harian (7.097 soal, 2007–2026) berasal dari </TeksAtribusi><External href="https://www.chess.com/daily-puzzle"><TeksAtribusi en="Chess.com’s public daily puzzles">soal harian publik Chess.com</TeksAtribusi></External><TeksAtribusi en=" via a "> melalui </TeksAtribusi><External href="https://github.com/samuraitruong/chess.com-daily-puzzle"><TeksAtribusi en="public archive">arsip publik</TeksAtribusi></External><TeksAtribusi en="; only the date, FEN position, and solution moves are stored — titles, authors, and media are not collected.">; hanya tanggal, posisi FEN, dan langkah solusi yang disimpan — judul, penulis, dan media tidak diambil.</TeksAtribusi></p>
                <p className="kartu-paragraf"><TeksAtribusi en="The tactics + video collection (6,551 puzzles, 1,681 with video) uses Chess.com puzzle metadata and links to explanatory videos. All puzzle data is stored in ">Koleksi taktik + video (6.551 soal, 1.681 dengan video) memakai metadata soal Chess.com beserta tautan video pembahasannya. Seluruh data teka-teki disimpan di </TeksAtribusi><code>public/data/</code><TeksAtribusi en=" and lazily loaded by the Puzzles feature according to the active source (checkmate, rating, video, or daily by year). The explanatory videos are not played because the app’s content security policy only allows media from its own domain."> dan dimuat malas oleh fitur Teka-Teki menurut sumber aktif (skakmat, rating, video, atau harian per tahun). Tautan video pembahasan belum diputar karena kebijakan keamanan konten aplikasi hanya mengizinkan media dari domain sendiri.</TeksAtribusi></p>
              </AttributionCard>

              <AttributionCard id="maia" number="08" title="Maia 3" titleEn="Maia 3" resources={
                <ul className="space-y-1">
                  <li><Local href="engine/maia3/LICENSE-maia-chess-GPL-3.0.txt"><TeksAtribusi en="GPL-3.0 text">Teks GPL-3.0</TeksAtribusi></Local></li>
                  <li><Local href="engine/maia3/LICENSE-onnxruntime-MIT.txt"><TeksAtribusi en="ONNX Runtime license">Lisensi ONNX Runtime</TeksAtribusi></Local></li>
                  <li><Local href="engine/maia3/README.md"><TeksAtribusi en="Model origin and license notes">Asal model dan catatan lisensi</TeksAtribusi></Local></li>
                </ul>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="The ONNX model was copied from ChessClub and is byte-identical to the model in the ">Model ONNX disalin dari ChessClub dan identik byte dengan model pada </TeksAtribusi><External href="https://github.com/CSSLab/maia-platform-frontend/tree/0013cc8e6ec52c88f5b3d694781d4cc8427cb91a"><TeksAtribusi en="CSSLab Maia frontend revision">revisi frontend Maia CSSLab</TeksAtribusi></External><TeksAtribusi en=" and the "> dan </TeksAtribusi><External href="https://github.com/Psyyke/A.C.A.S/tree/aa2b26ac3b64bd98a8d24159381c4c590d88e2f1"><TeksAtribusi en="A.C.A.S. revision">revisi A.C.A.S.</TeksAtribusi></External> Git blob ID: <code>f8a21282b2a8e8a44257fba20d4b40f9b9678c38</code>.</p>
                <p className="kartu-paragraf"><TeksAtribusi en="The CSSLab and A.C.A.S. frontends list GPL-3.0; Maestro’s integration is adapted from ChessClub. The code origin, weight permissions, and compliance with GPL obligations for each distribution still need to be verified; model identity alone does not determine its license. Details are available in the license notes.">Frontend CSSLab dan A.C.A.S. mencantumkan GPL-3.0; integrasi Maestro diadaptasi dari ChessClub. Asal kode, izin bobot, dan pemenuhan kewajiban GPL untuk tiap distribusi masih perlu dipastikan; identitas model tidak menetapkan lisensinya sendiri. Rinciannya ada pada catatan lisensi.</TeksAtribusi></p>
              </AttributionCard>

              <AttributionCard id="fairy-stockfish" number="09" title="Variants & Fairy-Stockfish" titleEn="Variants & Fairy-Stockfish" resources={
                <ul className="space-y-2">
                  <li><Local href="engine/source/maestro-fairy-build/README.md"><TeksAtribusi en="Fairy-Stockfish build recipe">Resep build Fairy-Stockfish</TeksAtribusi></Local></li>
                  <li><Local href="engine/source/maestro-fairy-build/LICENSE-open-chess"><TeksAtribusi en="open-chess GPL-3.0 license">Lisensi GPL-3.0 open-chess</TeksAtribusi></Local></li>
                  <li><External href="https://github.com/jupiutrera/open-chess"><TeksAtribusi en="open-chess repository">Repositori open-chess</TeksAtribusi></External></li>
                  <li><External href="https://github.com/ianfab/Fairy-Stockfish"><TeksAtribusi en="Fairy-Stockfish repository">Repositori Fairy-Stockfish</TeksAtribusi></External></li>
                </ul>
              }>
                <p className="kartu-paragraf"><TeksAtribusi en="Move rules for all variants run from ">Aturan langkah seluruh varian berjalan dari </TeksAtribusi><code>fairy/fairy-stockfish.js</code><TeksAtribusi en=" and "> dan </TeksAtribusi><code>fairy/ffish.js</code><TeksAtribusi en=" — open-chess’s single-threaded WASM build without dynamic execution — in a separate web worker, licensed under GPL-3.0. The build recipe, custom variants, rule tests, and licenses are stored in "> — build WASM single-thread tanpa eksekusi dinamis milik open-chess — di dalam web worker terpisah, dilisensikan GPL-3.0. Resep build, varian kustom, uji aturan, dan lisensinya tersimpan pada </TeksAtribusi><code>engine/source/maestro-fairy-build</code>.</p>
                <p className="kartu-paragraf"><TeksAtribusi en="The Variants code comes from open-chess (GPL-3.0-or-later). The catalog and dedicated screens are in ">Kode Variants berasal dari open-chess (GPL-3.0-or-later). Katalog dan layar khusus berada di </TeksAtribusi><code>src/halaman/Variants</code><TeksAtribusi en="; reusable components, domain logic, translations, and assets were moved to Maestro’s shared area. The standard analysis board still uses the Stockfish engine as before.">; komponen, domain, terjemahan, dan aset yang dapat dipakai bersama dipindahkan ke area bersama Maestro. Papan analisis biasa tetap memakai mesin Stockfish seperti sebelumnya.</TeksAtribusi></p>
              </AttributionCard>
            </div>
          </ElemenAtribusi>

          <section id="sumber-stockfish" aria-labelledby="judul-sumber-stockfish" className="atribusi-sumber scroll-mt-8">
            <div className="atribusi-section-head"><span aria-hidden="true"><TeksAtribusi en="03 / SOURCES">03 / SUMBER</TeksAtribusi></span><h2 id="judul-sumber-stockfish" className="judul-halaman-artikel"><TeksAtribusi en="Source code and NNUE networks">Kode sumber dan jaringan NNUE</TeksAtribusi></h2></div>
            <div className="kartu-wrapper">
              <div className="kartu-inner grid gap-8 md:grid-cols-2 md:gap-12">
                <div>
                  <h3 className="landing-subjudul"><TeksAtribusi en="Stockfish source code">Kode sumber Stockfish</TeksAtribusi></h3>
                  <p className="mt-3"><Local href="engine/source/stockfish.js-efc5758a1cf72ec7644fa771a1f17fcbfdae410e-no-networks.tar.gz">16</Local> · <Local href="engine/source/stockfish.js-215df8c6a72847e306644d399733de18fb8e0d6c-source-only.tar.gz">16.1</Local> · <Local href="engine/source/stockfish.js-602fd7e1a571a2be71f242942db90483731f2a1f-source-only.tar.gz">17.1</Local> · <Local href="engine/source/stockfish.js-082eeba46b0c5f8f8065e5386750aa0ecfa2062c.tar.gz">18</Local> · <Local href="engine/source/stockfish.js-93c994592dcf3b4b21052ab925e9b534df9c0918.tar.gz">18 (JS 18.0.8)</Local> · <Local href="engine/source/stockfish.js-0d5dd7944f88c817c07a26bc4fb1905d5f9c46d6.tar.gz">19</Local></p>
                </div>
                <div>
                  <h3 className="landing-subjudul"><TeksAtribusi en="NNUE networks">Jaringan NNUE</TeksAtribusi></h3>
                  <p className="mt-3"><Local href="engine/nn-5af11540bbfe.nnue">16</Local> · <Local href="engine/source/nn-9067e33176e8.nnue">Lite 16.1–18</Local> · <Local href="engine/source/nn-61e7af4bb97d.nnue">Lite 19</Local>.</p>
                  <p className="mt-3"><TeksAtribusi en="Copy the matching network to the source ">Salin jaringan yang sesuai ke direktori </TeksAtribusi><code>src/</code><TeksAtribusi en=" directory when rebuilding the engine."> sumber jika membangun ulang engine.</TeksAtribusi></p>
                </div>
              </div>
            </div>
          </section>

          <footer id="catatan-merek" aria-labelledby="judul-catatan-merek" className="atribusi-merek landing-garis scroll-mt-8">
            <div className="atribusi-section-head"><span aria-hidden="true"><TeksAtribusi en="04 / TRADEMARKS">04 / MEREK</TeksAtribusi></span><h2 id="judul-catatan-merek" className="judul-halaman-artikel"><TeksAtribusi en="Trademark notices">Catatan merek</TeksAtribusi></h2></div>
            <div className="atribusi-merek-isi">
              <p className="landing-muted">
                <TeksAtribusi en="The Chess.com and Lichess names and logos are trademarks of their respective owners and are used only to identify supported services.">Nama dan logo Chess.com serta Lichess merupakan merek pemiliknya masing-masing dan hanya digunakan untuk menunjukkan layanan yang didukung.</TeksAtribusi>
              </p>
              <p className="landing-muted mt-4">
                <TeksAtribusi en="Previous design reference: ">Referensi tampilan sebelumnya: </TeksAtribusi><External href="https://github.com/codebucks27/Next.js-Developer-Portfolio-Starter-Code"><TeksAtribusi en="Next.js Developer Portfolio by CodeBucks">Next.js Developer Portfolio oleh CodeBucks</TeksAtribusi></External><TeksAtribusi en=". This page’s design is inspired by ">. Tampilan halaman ini terinspirasi oleh </TeksAtribusi><External href="https://github.com/Delta-Polder-Indonesia/Ekstensi-CSS-Viewer---periksa-salin-CSS">Inspect Copy</External>.
              </p>
              <p className="landing-muted mt-4">
                <TeksAtribusi en="Garuda Pancasila emblem: ">Lambang Garuda Pancasila: </TeksAtribusi><External href="https://upload.wikimedia.org/wikipedia/commons/9/90/National_emblem_of_Indonesia_Garuda_Pancasila.svg">Wikimedia Commons</External><TeksAtribusi en=" (copy from "> (salinan dari </TeksAtribusi><External href="https://github.com/Delta-Polder-Indonesia/developer-code">developer-code</External>).
              </p>
            </div>
          </footer>

          <section
            aria-labelledby="judul-pembaruan"
            className="atribusi-pembaruan kartu-wrapper relative overflow-hidden"
          >
            {/* Decorative background; an element keeps style-src-attr 'none' intact. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={file("images/atribusi-editorial.jpg")} alt="" aria-hidden="true" loading="lazy" className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(20,19,15,0.72)_0%,rgba(20,19,15,0.28)_46%,rgba(20,19,15,0)_82%)]" />
            <div className="kartu-inner relative">
              <div className="relative w-full max-w-[422px]">
                <h2 id="judul-pembaruan" className="atribusi-pembaruan-label text-xs font-semibold uppercase tracking-wide"><TeksAtribusi en="Project updates">Pembaruan proyek</TeksAtribusi></h2>
                <p className="atribusi-pembaruan-pesan mt-3">
                  <TeksAtribusi en="Released under an open license. Remember to credit the original creators when copying or modifying this code.">Dirilis dengan lisensi terbuka. Jangan lupa sertakan kredit pembuat asli saat menyalin atau memodifikasi kode ini.</TeksAtribusi>
                </p>
              </div>
            </div>
          </section>
        </article>

        <footer className="atribusi-footer landing-garis">
          <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-16">
            <div>
              <p className="landing-subjudul">Maestro Chess</p>
              <p className="landing-muted mt-3 max-w-sm">
                <TeksAtribusi en="Analyze PGN and FEN with local Stockfish, entirely in your browser.">Analisa PGN dan FEN dengan Stockfish lokal, sepenuhnya berjalan di peramban.</TeksAtribusi>
              </p>
              <p className="landing-muted mt-5">
                <TeksAtribusi en="Developed by ">Dikembangkan oleh </TeksAtribusi><External href="https://github.com/Delta-Polder-Indonesia/ChessClub">Delta-Polder-Indonesia</External>.
              </p>
            </div>
            <ElemenAtribusi tag="nav" aria-label="Tautan footer" en={{ "aria-label": "Footer links" }} className="grid gap-6 sm:grid-cols-3">
              <FooterGroup judul="Proyek" judulEn="Project">
                <li><Link href="/" className={linkStyle}><TeksAtribusi en="Home">Beranda</TeksAtribusi></Link></li>
                <li><a href="#daftar-atribusi" className={linkStyle}><TeksAtribusi en="Components & assets">Komponen & aset</TeksAtribusi></a></li>
                <li><External href="https://github.com/Delta-Polder-Indonesia/Maestro-Chess"><TeksAtribusi en="Source code">Kode sumber</TeksAtribusi></External></li>
              </FooterGroup>
              <FooterGroup judul="Sumber" judulEn="Sources">
                <li><a href="#sumber-stockfish" className={linkStyle}><TeksAtribusi en="Stockfish source code & NNUE">Kode sumber Stockfish & NNUE</TeksAtribusi></a></li>
                <li><External href="https://github.com/Delta-Polder-Indonesia/ChessClub">ChessClub</External></li>
              </FooterGroup>
              <FooterGroup judul="Dukungan" judulEn="Support">
                <li><a href="#catatan-merek" className={linkStyle}><TeksAtribusi en="Trademark notices">Catatan merek</TeksAtribusi></a></li>
              </FooterGroup>
            </ElemenAtribusi>
          </div>

          <div className="landing-garis landing-muted mt-10 flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p><TeksAtribusi en="© 2026 Delta-Polder-Indonesia. Each component remains subject to its own license.">© 2026 Delta-Polder-Indonesia. Setiap komponen tetap mengikuti lisensinya masing-masing.</TeksAtribusi></p>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <a href="#konten-atribusi" className={linkStyle}><TeksAtribusi en="Back to top">Kembali ke atas</TeksAtribusi></a>
            </div>
          </div>
        </footer>
      </div>
    </main>
    </BahasaAtribusi>
  );
}

function AttributionCard({ id, number, title, titleEn, children, resources }: {
  id: string;
  number: string;
  title: string;
  titleEn: string;
  children: React.ReactNode;
  resources: React.ReactNode;
}) {
  const titleId = `judul-${id}`;
  return (
    <article id={id} aria-labelledby={titleId} className="atribusi-item scroll-mt-8">
      <span aria-hidden="true" className="landing-nomor">{number}</span>
      <div className="atribusi-item-content">
        <div className="atribusi-item-body">
          <h3 id={titleId} className="kartu-judul"><TeksAtribusi en={titleEn}>{title}</TeksAtribusi></h3>
          <div className="atribusi-item-copy">{children}</div>
        </div>
        <div className="atribusi-resources"><span aria-hidden="true"><TeksAtribusi en="DOCUMENTS / LINKS">DOKUMEN / TAUTAN</TeksAtribusi></span>{resources}</div>
      </div>
    </article>
  );
}

function FooterGroup({ judul, judulEn, children }: { judul: string; judulEn: string; children: React.ReactNode }) {
  return (
    <details open className="landing-garis group rounded-[6px] border px-4 py-3 sm:border-0 sm:px-0 sm:py-0">
      <summary className={`landing-ringkasan flex cursor-pointer list-none items-center justify-between text-sm font-semibold marker:hidden ${focusStyle}`}>
        <TeksAtribusi en={judulEn}>{judul}</TeksAtribusi>
        <span aria-hidden="true" className="landing-muted transition-transform group-open:rotate-180 sm:hidden">▾</span>
      </summary>
      <ul role="list" className="mt-4 space-y-2">{children}</ul>
    </details>
  );
}

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={linkStyle}>{children}<span aria-hidden="true" className="ml-0.5">↗</span><span className="sr-only"><TeksAtribusi en=" (opens in a new tab)"> (terbuka di tab baru)</TeksAtribusi></span></a>;
}

function Local({ href, children }: { href: string; children: React.ReactNode }) {
  // Version numbers alone would be ambiguous in a screen reader's link list.
  const label = typeof children !== "string" ? undefined
    : href.endsWith(".tar.gz")
      ? `Kode sumber ${href.includes("fairy-stockfish") ? "Fairy-Stockfish" : "Stockfish"} ${children}`
      : href.endsWith(".nnue") ? `Jaringan NNUE ${children}`
        : undefined;
  const labelEn = typeof children !== "string" ? undefined
    : href.endsWith(".tar.gz")
      ? `${href.includes("fairy-stockfish") ? "Fairy-Stockfish" : "Stockfish"} source code ${children}`
      : href.endsWith(".nnue") ? `NNUE network ${children}`
        : undefined;
  return <ElemenAtribusi tag="a" href={file(href)} aria-label={label} en={labelEn ? { "aria-label": labelEn } : {}} className={linkStyle}>{children}</ElemenAtribusi>;
}
