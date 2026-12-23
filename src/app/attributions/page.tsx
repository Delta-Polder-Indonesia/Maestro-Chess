/* Sebelum melakukan pekerjaan pada halaman Atribusi & lisensi, baca terlebih dahulu panduan di src/app/attributions/README.md. */
import type { Metadata } from "next";
import Link from "next/link";
import RailAtribusi from "./RailAtribusi";
import RingkasanLisensiMIT from "./RingkasanLisensiMIT";
import "../../styles/ringkasan-lisensi-mit.css";
import "../../styles/attributions.css";

export const metadata: Metadata = {
  title: "Atribusi dan Lisensi — Maestro Chess",
  description: "Atribusi, lisensi, dan kode sumber perangkat lunak serta aset yang digunakan Maestro Chess.",
};

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const file = (path: string) => `${basePath}/${path}`;
const linkStyle = "landing-tautan";
const focusStyle = "landing-fokus";

const pageLinks = [
  ["#daftar-atribusi", "Komponen"],
  ["#sumber-stockfish", "Sumber & NNUE"],
  ["#catatan-merek", "Merek"],
];

export default function Attributions() {
  // The root layout locks the body; anchoring this scroll area prevents fragment
  // navigation from scrolling the hidden body as well as the page content.
  return (
    <main className="atribusi fixed inset-0 overflow-x-hidden overflow-y-auto">
      <a href="#konten-atribusi" className={`sr-only z-50 landing-skip rounded-[4px] bg-backgroundBoxDarker px-4 py-2 font-semibold text-foreground outline outline-2 focus:not-sr-only focus:absolute focus:left-4 focus:top-4 ${focusStyle}`}>
        Lewati ke isi
      </a>

      <RailAtribusi hrefBeranda={file("")} />
      <div className="atribusi-lembar">
        <article id="konten-atribusi" tabIndex={-1} className="outline-none">
          <header className="atribusi-hero">
            {/* Static export needs the configured base path. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={file("images/garuda-pancasila.svg")} alt="Lambang Garuda Pancasila" width={72} height={78} className="atribusi-hero-lambang" />
            <p className="atribusi-hero-label">Atribusi dan Lisensi</p>
            <p className="atribusi-hero-proyek"><strong>Maestro Chess</strong></p>
            <h1 className="judul-halaman-atas">Tautan ke kode sumber dan daftar atribusi proyek.</h1>
          </header>
          <div className="atribusi-hero-akses">
            <p className="teks-artikel">
              Terima kasih kepada pembuat perangkat lunak dan aset yang digunakan dalam aplikasi analisa mandiri ini.
              Setiap komponen tetap mengikuti lisensinya masing-masing.
            </p>
            <nav aria-label="Bagian halaman" className="atribusi-nav">
              <ul>
                {pageLinks.map(([href, label], index) => (
                  <li key={href}><a href={href} className={linkStyle}><span aria-hidden="true">0{index + 1} / </span>{label} <span aria-hidden="true">↗</span></a></li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="atribusi-strip" aria-hidden="true"><span>● &nbsp; KODE TERBUKA</span><span>● &nbsp; PERANGKAT LUNAK</span><span>● &nbsp; ASET & DATA</span><span>● &nbsp; LISENSI</span></div>

          <RingkasanLisensiMIT hrefLisensi={file("licenses/maestro-chess-MIT.txt")} />

          <section id="daftar-atribusi" aria-label="Daftar komponen dan aset" className="atribusi-daftar scroll-mt-8">
            <div className="atribusi-section-head"><span aria-hidden="true">01 / INDEKS</span><p className="judul-halaman-artikel">Komponen utama</p><span aria-hidden="true">PERANGKAT LUNAK / MESIN</span></div>
            <div className="atribusi-baris">
              <AttributionCard id="antarmuka" number="01" title="Antarmuka & analisis" featured resources={
                <ul className="space-y-2">
                  <li><Local href="licenses/chessclub-MIT.txt">Lisensi ChessClub</Local></li>
                  <li><Local href="licenses/brilliant-chess-MIT.txt">Lisensi Brilliant-Chess</Local></li>
                  <li><Local href="licenses/chess-game-reviewer-MIT.txt">Lisensi ChessGameReviewer</Local></li>
                </ul>
              }>
                <p className="kartu-paragraf">Diadaptasi dari <External href="https://github.com/Delta-Polder-Indonesia/ChessClub">ChessClub</External> (MIT, © 2025–2026 Delta-Polder-Indonesia), termasuk bank soal dan mekanik Kuis Catur serta antarmuka, aturan latihan berjadwal dan tantangan Latihan Repertoar serta aturan varian lokal Hand &amp; Brain dan mekanik Turing Test beserta impor PGN Lichess. ChessClub mengadaptasi <External href="https://github.com/wdeloo/Brilliant-Chess">Brilliant-Chess</External> (MIT, © 2025 Delo). Sebagian komponen juga diadaptasi dari <External href="https://github.com/SheyBoiCarti/ChessGameReviewer">ChessGameReviewer</External> (MIT, © 2026 Chess Game Reviewer contributors).</p>
              </AttributionCard>

              <AttributionCard id="stockfish" number="02" title="Engine Stockfish" featured resources={
                <ul className="space-y-2">
                  <li><Local href="engine/source/COPYING.txt">Lisensi GPL-3.0</Local></li>
                  <li><Local href="engine/source/AUTHORS.txt">Penulis Stockfish</Local></li>
                  <li><a href="#sumber-stockfish" className={linkStyle}>Kode sumber dan jaringan NNUE</a></li>
                </ul>
              }>
                <p className="kartu-paragraf">Mesin Stockfish dan distribusi <External href="https://github.com/nmrugg/stockfish.js">stockfish.js</External> dilisensikan GPL-3.0. Semua pilihan memakai satu utas dan berjalan lokal di peramban. Stockfish 18 Lite (JS 18.0.8) memakai WASM yang sama dengan Stockfish 18 Lite bawaan, dengan pemuat JavaScript berbeda.</p>
              </AttributionCard>
            </div>

            <div className="atribusi-section-head"><span aria-hidden="true">01 / LANJUTAN</span><h2 className="judul-halaman-artikel">Komponen & aset lainnya</h2><span aria-hidden="true">PERANGKAT LUNAK / ASET / DATA</span></div>
            <div className="atribusi-baris">
              <AttributionCard id="bendera" number="03" title="Bendera & huruf" resources={
                <ul className="space-y-1">
                  <li><Local href="licenses/flag-icons-MIT.txt">Lisensi bendera</Local></li>
                  <li><Local href="licenses/geist-OFL-1.1.txt">Lisensi huruf Geist</Local></li>
                  <li><Local href="licenses/archivo-OFL-1.1.txt">Lisensi huruf Archivo</Local></li>
                  <li><Local href="licenses/ibm-plex-mono-OFL-1.1.txt">Lisensi huruf IBM Plex Mono</Local></li>
                </ul>
              }>
                <p className="kartu-paragraf">Bendera dari <External href="https://github.com/lipis/flag-icons">flag-icons</External> (MIT, © 2013 Panayiotis Lipiridis). Huruf Geist Variable oleh <External href="https://github.com/vercel/geist-font">The Geist Project Authors</External> (SIL OFL 1.1). Archivo oleh <External href="https://github.com/Omnibus-Type/Archivo">The Archivo Project Authors</External> (© 2020, SIL OFL 1.1). IBM Plex Mono oleh <External href="https://github.com/IBM/plex">IBM Corp.</External> (© 2017, SIL OFL 1.1).</p>
              </AttributionCard>

              <AttributionCard id="bidak" number="04" title="Bidak catur" resources={
                <p className="kartu-paragraf"><External href="https://creativecommons.org/licenses/by-sa/3.0/">Lisensi CC BY-SA 3.0</External></p>
              }>
                <p className="kartu-paragraf">Desain bidak oleh <External href="https://en.wikipedia.org/wiki/User:Cburnett">Cburnett</External>, diadaptasi sebagai komponen SVG.</p>
                <p className="kartu-paragraf">Set bidak tambahan (Alpha, California, Cardinal, Chessnut, Merida, Maestro, dan lainnya) disalin dari repositori ChessClub milik pemilik yang bersumber dari koleksi aset lichess-org/lila. Lisensi tiap set berbeda, termasuk CC BY-SA, Apache 2.0, GPLv2+ dan CC BY-NC-SA; sebagian aset bermerek dapat bersifat hak milik. Rincian penulis dan lisensi ada di public/bidak/CREDITS.md.</p>
              </AttributionCard>

              <AttributionCard id="suara" number="05" title="Suara papan" resources={
                <p className="kartu-paragraf"><Local href="licenses/lichess-AGPL-3.0.txt">Lisensi AGPL-3.0</Local></p>
              }>
                <p className="kartu-paragraf">Suara dari set standar <External href="https://github.com/lichess-org/lila/tree/master/public/sound/standard">Lichess</External>, AGPL-3.0. Beberapa nama berkas menggunakan suara yang sama.</p>
                <p className="kartu-paragraf">Koleksi suara tambahan (Futuristic, Lisp, NES, Piano, Robot, SFX, WoodLand) disalin dari <External href="https://github.com/franciscoBSalgueiro/en-croissant">En Croissant</External> (GPL-3.0), yang mendistribusikan ulang set suara <External href="https://github.com/lichess-org/lila/tree/master/public/sound">Lichess</External> (AGPL-3.0). Tiap koleksi menyediakan Move/Capture/Check (lisp juga Castles); peristiwa papan lainnya tetap memakai suara standar.</p>
              </AttributionCard>

              <AttributionCard id="pembukaan" number="06" title="Buku pembukaan" resources={
                <p className="kartu-paragraf"><Local href="licenses/chess-openings-CC0.txt">Lisensi CC0</Local></p>
              }>
                <p className="kartu-paragraf">Tabel pembukaan ChessClub diolah dari <External href="https://github.com/lichess-org/chess-openings">lichess-org/chess-openings</External>, CC0 1.0.</p>
                <p className="kartu-paragraf">Buku analisis Maestro memperkaya tabel itu menjadi 27.826 posisi teori: skrip <code>scripts/generasi-buku-analisa.mjs</code> mencatat posisi sepanjang 18.713 garis pembukaan (bukan hanya posisi akhirnya), dengan label lama dipertahankan apa adanya.</p>
              </AttributionCard>

              <AttributionCard id="teka-teki" number="07" title="Teka-teki" resources={
                <p className="kartu-paragraf"><Local href="licenses/chess-openings-CC0.txt">Lisensi CC0</Local></p>
              }>
                <p className="kartu-paragraf">Koleksi teka-teki skakmat (5.486 soal) disalin dari ChessClub dan bersumber dari <External href="https://database.lichess.org/#puzzles">basis data puzzle Lichess</External>, CC0 1.0. Subset taktik berating <code>teka-teki-rating.json</code> (240 soal, rating 1001–1598, 49 tema) juga diturunkan dari basis data Lichess berlisensi CC0 1.0 untuk mode Soal Rating, Kilat, Bertahan, dan Rentetan.</p>
                <p className="kartu-paragraf">Teka-teki harian (7.097 soal, 2007–2026) berasal dari <External href="https://www.chess.com/daily-puzzle">soal harian publik Chess.com</External> melalui <External href="https://github.com/samuraitruong/chess.com-daily-puzzle">arsip publik</External>; hanya tanggal, posisi FEN, dan langkah solusi yang disimpan — judul, penulis, dan media tidak diambil.</p>
                <p className="kartu-paragraf">Koleksi taktik + video (6.551 soal, 1.681 dengan video) memakai metadata soal Chess.com beserta tautan video pembahasannya. Seluruh data teka-teki disimpan di <code>public/data/</code> dan dimuat malas oleh fitur Teka-Teki menurut sumber aktif (skakmat, rating, video, atau harian per tahun). Tautan video pembahasan belum diputar karena kebijakan keamanan konten aplikasi hanya mengizinkan media dari domain sendiri.</p>
              </AttributionCard>

              <AttributionCard id="maia" number="08" title="Maia 3" resources={
                <ul className="space-y-1">
                  <li><Local href="engine/maia3/LICENSE-maia-chess-GPL-3.0.txt">Teks GPL-3.0</Local></li>
                  <li><Local href="engine/maia3/LICENSE-onnxruntime-MIT.txt">Lisensi ONNX Runtime</Local></li>
                  <li><Local href="engine/maia3/README.md">Asal model dan catatan lisensi</Local></li>
                </ul>
              }>
                <p className="kartu-paragraf">Model ONNX disalin dari ChessClub dan identik byte dengan model pada <External href="https://github.com/CSSLab/maia-platform-frontend/tree/0013cc8e6ec52c88f5b3d694781d4cc8427cb91a">revisi frontend Maia CSSLab</External> dan <External href="https://github.com/Psyyke/A.C.A.S/tree/aa2b26ac3b64bd98a8d24159381c4c590d88e2f1">revisi A.C.A.S.</External> Git blob ID: <code>f8a21282b2a8e8a44257fba20d4b40f9b9678c38</code>.</p>
                <p className="kartu-paragraf">Frontend CSSLab dan A.C.A.S. mencantumkan GPL-3.0; integrasi Maestro diadaptasi dari ChessClub. Asal kode, izin bobot, dan pemenuhan kewajiban GPL untuk tiap distribusi masih perlu dipastikan; identitas model tidak menetapkan lisensinya sendiri. Rinciannya ada pada catatan lisensi.</p>
              </AttributionCard>

              <AttributionCard id="fairy-stockfish" number="09" title="Variants & Fairy-Stockfish" resources={
                <ul className="space-y-2">
                  <li><Local href="engine/source/maestro-fairy-build/README.md">Resep build Fairy-Stockfish</Local></li>
                  <li><Local href="engine/source/maestro-fairy-build/LICENSE-open-chess">Lisensi GPL-3.0 open-chess</Local></li>
                  <li><External href="https://github.com/jupiutrera/open-chess">Repositori open-chess</External></li>
                  <li><External href="https://github.com/ianfab/Fairy-Stockfish">Repositori Fairy-Stockfish</External></li>
                </ul>
              }>
                <p className="kartu-paragraf">Aturan langkah seluruh varian berjalan dari <code>fairy/fairy-stockfish.js</code> dan <code>fairy/ffish.js</code> — build WASM single-thread tanpa eksekusi dinamis milik open-chess — di dalam web worker terpisah, dilisensikan GPL-3.0. Resep build, varian kustom, uji aturan, dan lisensinya tersimpan pada <code>engine/source/maestro-fairy-build</code>.</p>
                <p className="kartu-paragraf">Kode Variants berasal dari open-chess (GPL-3.0-or-later). Katalog dan layar khusus berada di <code>src/halaman/Variants</code>; komponen, domain, terjemahan, dan aset yang dapat dipakai bersama dipindahkan ke area bersama Maestro. Papan analisis biasa tetap memakai mesin Stockfish seperti sebelumnya.</p>
              </AttributionCard>
            </div>
          </section>

          <section id="sumber-stockfish" aria-labelledby="judul-sumber-stockfish" className="atribusi-sumber scroll-mt-8">
            <div className="atribusi-section-head"><span aria-hidden="true">02 / SUMBER</span><h2 id="judul-sumber-stockfish" className="judul-halaman-artikel">Kode sumber dan jaringan NNUE</h2></div>
            <div className="kartu-wrapper">
              <div className="kartu-inner grid gap-8 md:grid-cols-2 md:gap-12">
                <div>
                  <h3 className="landing-subjudul">Kode sumber Stockfish</h3>
                  <p className="mt-3"><Local href="engine/source/stockfish.js-efc5758a1cf72ec7644fa771a1f17fcbfdae410e-no-networks.tar.gz">16</Local> · <Local href="engine/source/stockfish.js-215df8c6a72847e306644d399733de18fb8e0d6c-source-only.tar.gz">16.1</Local> · <Local href="engine/source/stockfish.js-602fd7e1a571a2be71f242942db90483731f2a1f-source-only.tar.gz">17.1</Local> · <Local href="engine/source/stockfish.js-082eeba46b0c5f8f8065e5386750aa0ecfa2062c.tar.gz">18</Local> · <Local href="engine/source/stockfish.js-93c994592dcf3b4b21052ab925e9b534df9c0918.tar.gz">18 (JS 18.0.8)</Local> · <Local href="engine/source/stockfish.js-0d5dd7944f88c817c07a26bc4fb1905d5f9c46d6.tar.gz">19</Local></p>
                </div>
                <div>
                  <h3 className="landing-subjudul">Jaringan NNUE</h3>
                  <p className="mt-3"><Local href="engine/nn-5af11540bbfe.nnue">16</Local> · <Local href="engine/source/nn-9067e33176e8.nnue">Lite 16.1–18</Local> · <Local href="engine/source/nn-61e7af4bb97d.nnue">Lite 19</Local>.</p>
                  <p className="mt-3">Salin jaringan yang sesuai ke direktori <code>src/</code> sumber jika membangun ulang engine.</p>
                </div>
              </div>
            </div>
          </section>

          <footer id="catatan-merek" className="atribusi-merek landing-garis scroll-mt-8">
            <h2 className="landing-subjudul"><span className="atribusi-label" aria-hidden="true">03 / MEREK &nbsp; </span>Catatan merek</h2>
            <p className="landing-muted mt-3">
              Nama dan logo Chess.com serta Lichess merupakan merek pemiliknya masing-masing dan hanya digunakan untuk menunjukkan layanan yang didukung.
            </p>
            <p className="landing-muted mt-4">
              Referensi tampilan sebelumnya: <External href="https://github.com/codebucks27/Next.js-Developer-Portfolio-Starter-Code">Next.js Developer Portfolio oleh CodeBucks</External>. Tampilan halaman ini terinspirasi oleh <External href="https://github.com/Delta-Polder-Indonesia/Ekstensi-CSS-Viewer---periksa-salin-CSS">Inspect Copy</External>.
            </p>
            <p className="landing-muted mt-4">
              Lambang Garuda Pancasila: <External href="https://upload.wikimedia.org/wikipedia/commons/9/90/National_emblem_of_Indonesia_Garuda_Pancasila.svg">Wikimedia Commons</External> (salinan dari <External href="https://github.com/Delta-Polder-Indonesia/developer-code">developer-code</External>).
            </p>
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
                <h2 id="judul-pembaruan" className="atribusi-pembaruan-label text-xs font-semibold uppercase tracking-wide">Pembaruan proyek</h2>
                <p className="atribusi-pembaruan-pesan mt-3">
                  Dirilis dengan lisensi terbuka. Jangan lupa sertakan kredit pembuat asli saat menyalin atau memodifikasi kode ini.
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
                Analisa PGN dan FEN dengan Stockfish lokal, sepenuhnya berjalan di peramban.
              </p>
              <p className="landing-muted mt-5">
                Dikembangkan oleh <External href="https://github.com/Delta-Polder-Indonesia/ChessClub">Delta-Polder-Indonesia</External>.
              </p>
            </div>
            <nav aria-label="Tautan footer" className="grid gap-6 sm:grid-cols-3">
              <FooterGroup judul="Proyek">
                <li><Link href="/" className={linkStyle}>Beranda</Link></li>
                <li><a href="#daftar-atribusi" className={linkStyle}>Komponen & aset</a></li>
                <li><External href="https://github.com/Delta-Polder-Indonesia/Maestro-Chess">Kode sumber</External></li>
              </FooterGroup>
              <FooterGroup judul="Sumber">
                <li><a href="#sumber-stockfish" className={linkStyle}>Kode sumber Stockfish & NNUE</a></li>
                <li><External href="https://github.com/Delta-Polder-Indonesia/ChessClub">ChessClub</External></li>
              </FooterGroup>
              <FooterGroup judul="Dukungan">
                <li><a href="#catatan-merek" className={linkStyle}>Catatan merek</a></li>
              </FooterGroup>
            </nav>
          </div>

          <div className="landing-garis landing-muted mt-10 flex flex-col gap-4 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Delta-Polder-Indonesia. Setiap komponen tetap mengikuti lisensinya masing-masing.</p>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <a href="#konten-atribusi" className={linkStyle}>Kembali ke atas</a>
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}

function AttributionCard({ id, number, title, children, resources, featured = false }: {
  id: string;
  number: string;
  title: string;
  children: React.ReactNode;
  resources: React.ReactNode;
  featured?: boolean;
}) {
  const titleId = `judul-${id}`;
  const Heading = featured ? "h2" : "h3";
  return (
    <article id={id} aria-labelledby={titleId} className="atribusi-item scroll-mt-8">
      <span aria-hidden="true" className="landing-nomor">{number}</span>
      <div className="atribusi-item-content">
        <div className="atribusi-item-body">
          <Heading id={titleId} className="kartu-judul">{title}</Heading>
          <div className="atribusi-item-copy">{children}</div>
        </div>
        <div className="atribusi-resources"><span aria-hidden="true">DOKUMEN / TAUTAN</span>{resources}</div>
      </div>
    </article>
  );
}

function FooterGroup({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <details open className="landing-garis group rounded-[6px] border px-4 py-3 sm:border-0 sm:px-0 sm:py-0">
      <summary className={`landing-ringkasan flex cursor-pointer list-none items-center justify-between text-sm font-semibold marker:hidden ${focusStyle}`}>
        {judul}
        <span aria-hidden="true" className="landing-muted transition-transform group-open:rotate-180 sm:hidden">▾</span>
      </summary>
      <ul role="list" className="mt-4 space-y-2">{children}</ul>
    </details>
  );
}

function External({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className={linkStyle}>{children}<span aria-hidden="true" className="ml-0.5">↗</span><span className="sr-only"> (terbuka di tab baru)</span></a>;
}

function Local({ href, children }: { href: string; children: React.ReactNode }) {
  // Version numbers alone would be ambiguous in a screen reader's link list.
  const label = typeof children !== "string" ? undefined
    : href.endsWith(".tar.gz")
      ? `Kode sumber ${href.includes("fairy-stockfish") ? "Fairy-Stockfish" : "Stockfish"} ${children}`
      : href.endsWith(".nnue") ? `Jaringan NNUE ${children}`
        : undefined;
  return <a href={file(href)} aria-label={label} className={linkStyle}>{children}</a>;
}
