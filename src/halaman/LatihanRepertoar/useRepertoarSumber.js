// State diadaptasi dari ChessClub (MIT); penyimpanan tetap memakai Maestro.
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { useTeksSumber } from "./teksSumber.js";
import { SUARA, mainkanSuara, mainkanSuaraLangkah } from "../../lib/suara.js";
import { ConfigContext } from "../../modul/sesi/preferensi.js";
import {
  buatKartuDariJalur,
  cocokLangkahBuku,
  idJalurPembukaan,
  indeksJalurPembukaan,
  jadwalkanKartu,
  kartuBerikutnya,
  kelompokkanPerPembukaan,
  posisiAkhirJalur,
  susunDaftarRepertoar,
  uraiUci,
} from "./repertoarLogika.js";
import { useKoleksi } from "./useKoleksi.js";
const FEN_AWAL = new Chess().fen();
import {
  BATAS_WAKTU_LANGKAH_MS,
  KUNCI_REKOR,
  bacaRekor,
  catatRekor,
  nilaiLangkahTantangan,
  ringkasTantangan,
  susunTantangan,
} from "./tantanganLogika.js";
import { useTandaBantu } from "../TekaTeki/logika/tandaBantu.js";


import { muatGarisPembukaan } from "../../modul/analisis/garisPembukaan.js";
import { POLA_PETAK } from "./sumberKonstanta.js";
function bacaSemuaRekor() {
  try {
    const mentah = JSON.parse(globalThis.localStorage?.getItem(KUNCI_REKOR) || "{}");
    return mentah && typeof mentah === "object" ? mentah : {};
  } catch {
    return {};
  }
}


export default function useRepertoarSumber({ aktif, onKembali, onJelajah }) {
const { t } = useTeksSumber();



const config = useContext(ConfigContext);
const hidup = useRef(false);
const aktifRef = useRef(aktif); aktifRef.current = aktif;
const tulisRef = useRef(false);
const jawabRef = useRef(false);
const tantanganRef = useRef(null);
const akhirTantanganRef = useRef(false);
useEffect(() => { hidup.current = true; return () => { hidup.current = false; }; }, []);
const pp = { bidak: config?.pieceSet?.[0] ?? "cburnett", warnaPapan: config?.boardTheme?.[0] ?? 0, tampilKoordinat: ({ no: "tidak", edge: "tepi", all: "semua" })[config?.coordinates?.[0] ?? "edge"], tampilTitikLangkah: config?.showLegalMoves?.[0] ?? true, sorotLangkahAkhir: config?.moveHighlight?.[0] ?? true };
const suara = { mainkan: (jenis) => { if (config?.boardSounds?.[0] ?? true) mainkanSuara(jenis); }, mainkanLangkah: (langkah, game) => { if (config?.boardSounds?.[0] ?? true) mainkanSuaraLangkah(langkah, game); } };


const [tampilan, setTampilan] = useState("koleksi");

const [jalurBuku, setJalurBuku] = useState([]);

const [bukuSiap, setBukuSiap] = useState(false);

const [memuatKatalogRepertoar, setMemuatKatalogRepertoar] = useState(false);

const [galatBuku, setGalatBuku] = useState(false);

const [pencarian, setPencarian] = useState("");

const [jalurTerpilih, setJalurTerpilih] = useState(null);

const [warnaLatihan, setWarnaLatihan] = useState("w");

const [pesan, setPesan] = useState("");

const [sekarang, setSekarang] = useState(Date.now());

const [jalurAktif, setJalurAktif] = useState(null);

const [kartuAktif, setKartuAktif] = useState(null);

const [fen, setFen] = useState(FEN_AWAL);

const [langkahAkhir, setLangkahAkhir] = useState(null);

const [terpilih, setTerpilih] = useState(null);

const [sasaran, setSasaran] = useState([]);

const [statusLatihan, setStatusLatihan] = useState("menunggu");

const [langkahSalah, setLangkahSalah] = useState(null);

const [menyimpan, setMenyimpan] = useState(false);

const [jalurAkanDihapus, setJalurAkanDihapus] = useState(null);

const [pembukaanAktif, setPembukaanAktif] = useState(null);

const [indeksGaris, setIndeksGaris] = useState(0);

const [massalAktif, setMassalAktif] = useState(false);

const [antreanMassal, setAntreanMassal] = useState([]);

const [rekorPerJalur, setRekorPerJalur] = useState(() => bacaSemuaRekor());

const [tantangan, setTantangan] = useState(null);

tantanganRef.current = tantangan;

const [detikTantangan, setDetikTantangan] = useState(0);

const [rekorTantangan, setRekorTantangan] = useState({ streakTerbaik: 0, poin: 0, baru: false });

const { tanda, tandaPetak, tandaPanah, hapusSemuaTanda } = useTandaBantu();

const { kartu, repertoar = [], buat, memuat: memuatKartu, sibuk, simpan, hapus, hapusRepertoar } = useKoleksi(aktif, () => setPesan(t("papan.repertoarPenyimpananTerbatas")));


useEffect(() => {
    if (!aktif) return undefined;
    setSekarang(Date.now());
    const timer = setInterval(() => setSekarang(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [aktif]);

const selesaikanTantangan = useCallback(
    ({ benar, streakTerbaik, poin, alasan = null, san = null }) => {
      if (!aktifRef.current || !tantangan || tantangan.selesai || akhirTantanganRef.current) return;
      akhirTantanganRef.current = true;
      const ringkasan = ringkasTantangan({
        total: tantangan.soal.length,
        benar,
        streakTerbaik,
        poin,
        alasan,
      });
      const hasil = catatRekor(tantangan.lineId, ringkasan);
      if (hasil.baru && !hasil.tersimpan) setPesan(t("papan.repertoarPenyimpananTerbatas"));
      setRekorTantangan({ ...hasil.rekor, baru: hasil.baru });
      setRekorPerJalur(bacaSemuaRekor());
      setTantangan((lama) => (lama ? { ...lama, selesai: ringkasan, jawabanSalah: san } : lama));
    },
    [tantangan, t],
  );

useEffect(() => {
    if (!aktif || tampilan !== "tantangan" || !tantangan || tantangan.selesai) return undefined;
    const hitung = () => {
      const sisaMs = BATAS_WAKTU_LANGKAH_MS - (Date.now() - tantangan.mulaiMs);
      setDetikTantangan(Math.max(0, Math.ceil(sisaMs / 1000)));
    };
    hitung();
    const jam = setInterval(hitung, 250);
    return () => clearInterval(jam);
  }, [aktif, tampilan, tantangan]);

useEffect(() => {
    if (!aktif || tampilan !== "tantangan" || !tantangan || tantangan.selesai) return;
    if (detikTantangan > 0) return;
    selesaikanTantangan({
      benar: tantangan.indeks,
      streakTerbaik: tantangan.streakTerbaik,
      poin: tantangan.poin,
      alasan: "waktu",
      san: tantangan.soal[tantangan.indeks]?.expectedSan ?? null,
    });
  }, [aktif, detikTantangan, tampilan, tantangan, selesaikanTantangan]);



async function muatKatalogRepertoar() {
    if (bukuSiap || memuatKatalogRepertoar) return;
    if (!aktifRef.current) return;
    setMemuatKatalogRepertoar(true);
    setGalatBuku(false);
    try {
      const data = await muatGarisPembukaan();
      if (!hidup.current) return;
      setJalurBuku(indeksJalurPembukaan(data));
      setBukuSiap(true);
    } catch {
      if (hidup.current) setGalatBuku(true);
    } finally {
      if (hidup.current) setMemuatKatalogRepertoar(false);
    }
  }

function bukaTambah() {
    if (!aktifRef.current || sibuk) return;
    setTampilan("tambah");
    setPesan("");
    void muatKatalogRepertoar();
  }

const [batasKatalog, setBatasKatalog] = useState(60);

useEffect(() => {
    setBatasKatalog(60);
  }, [pencarian]);

const jalurCocok = useMemo(() => {
    const term = pencarian.trim().toLowerCase();
    if (!term) return jalurBuku;
    return jalurBuku.filter((jalur) => `${jalur.eco} ${jalur.nama}`.toLowerCase().includes(term));
  }, [jalurBuku, pencarian]);

const jalurTersaring = useMemo(
    () => jalurCocok.slice(0, batasKatalog),
    [jalurCocok, batasKatalog],
  );

const pratinjauJalur = useMemo(
    () => posisiAkhirJalur(jalurTerpilih?.moves),
    [jalurTerpilih],
  );

const teksLangkahPratinjau = useMemo(() => {
    if (!pratinjauJalur) return "";
    return pratinjauJalur.san
      .map((langkah, indeks) =>
        indeks % 2 === 0 ? `${Math.floor(indeks / 2) + 1}. ${langkah}` : langkah,
      )
      .join(" ");
  }, [pratinjauJalur]);

const daftarRepertoar = useMemo(() => susunDaftarRepertoar(kartu, sekarang), [kartu, sekarang]);

const daftarPembukaan = useMemo(
    () => kelompokkanPerPembukaan(daftarRepertoar),
    [daftarRepertoar],
  );

const pembukaanTerpilih = useMemo(() => {
    const lama = daftarPembukaan.find((grup) => grup.kunci === pembukaanAktif);
    if (lama) return lama;
    const baru = repertoar.find((item) => item.id === pembukaanAktif);
    if (!baru) return null;
    // Repertoar bernama menampilkan garis miliknya sendiri (kartu dengan
    // repertoarId sesuai) — statistiknya memang per repertoar.
    const milik = susunDaftarRepertoar(
      kartu.filter((item) => item.repertoarId === baru.id),
      sekarang,
    );
    if (milik.length) {
      return { kunci: baru.id, eco: "", nama: baru.nama, garis: milik,
        jumlah: milik.reduce((jml, garis) => jml + garis.jumlah, 0),
        jatuhTempo: milik.reduce((jml, garis) => jml + garis.jatuhTempo, 0) };
    }
    // Belum ada jalur: ringkasan tampilan saja, tidak membuat kartu atau jadwal.
    return { kunci: baru.id, garis: [{ lineId: baru.id, nama: baru.nama, warna: baru.warna,
      eco: "", jumlah: 0, jatuhTempo: 0, persen: 0, matang: 0, daftarKartu: [], fenAkhir: FEN_AWAL }] };
  }, [daftarPembukaan, pembukaanAktif, repertoar, kartu, sekarang]);

const garisAktif = pembukaanTerpilih?.garis[indeksGaris] || null;

function bukaPembukaan(jalur) {
    if (!aktifRef.current || sibuk) return;
    const kunci = `${jalur.eco}|${jalur.nama}`;
    const grup = daftarPembukaan.find((item) => item.kunci === kunci);
    if (!grup) return;
    const posisi = grup.garis.findIndex((item) => item.lineId === jalur.lineId);
    setPembukaanAktif(kunci);
    setIndeksGaris(posisi >= 0 ? posisi : 0);
    setTampilan("pembukaan");
    setPesan("");
  }

function kembaliSetelahLatihan() {
    if (!aktifRef.current || sibuk || menyimpan || tulisRef.current || statusLatihan !== "selesai") return;
    const jalur = daftarRepertoar.find((item) => item.lineId === jalurAktif);
    setMassalAktif(false);
    setAntreanMassal([]);
    if (jalur) bukaPembukaan(jalur);
    else setTampilan("koleksi");
  }

function bukaRepertoarKosong(id) {
    if (!aktifRef.current || sibuk || !repertoar.some((item) => item.id === id)) return;
    setPembukaanAktif(id);
    setIndeksGaris(0);
    setTampilan("pembukaan");
  }

async function buatRepertoar(nama, warna) {
    if (!aktifRef.current || sibuk || tulisRef.current || !nama.trim() || nama.trim().length > 100 || !["w", "b"].includes(warna)) return false;
    // Nama unik (tanpa peduli huruf besar/kecil): tombol Masuk bergantung
    // pada pencocokan nama tunggal agar tidak ambigu.
    if (repertoar.some((item) => item.nama.trim().toLowerCase() === nama.trim().toLowerCase())) return false;
    tulisRef.current = true;
    try {
      const id = `repertoar:${globalThis.crypto.randomUUID()}`;
      const sukses = await buat({ id, nama: nama.trim(), warna, createdAt: Date.now() });
      if (!sukses || !hidup.current) return false;
      setPembukaanAktif(id);
      setIndeksGaris(0);
      // Sisi repertoar langsung menjadi sisi latihan yang dipilih, supaya
      // jalur pertama yang ditambahkan mengikuti sisi repertoar.
      setWarnaLatihan(warna);
      setTampilan("tambah");
      setPesan("");
      void muatKatalogRepertoar();
      return true;
    } finally { tulisRef.current = false; }
  }

function pindahGaris(arah) {
    if (!aktifRef.current || sibuk) return;
    if (!pembukaanTerpilih) return;
    const total = pembukaanTerpilih.garis.length;
    setIndeksGaris((lama) => (lama + arah + total) % total);
  }

async function tambahJalur() {
    if (!aktifRef.current || sibuk) return;
    if (!jalurTerpilih) return;
    const lineId = idJalurPembukaan({
      eco: jalurTerpilih.eco,
      nama: jalurTerpilih.nama,
      warna: warnaLatihan,
    });
    const repertoarAktifId = repertoar.some((item) => item.id === pembukaanAktif) ? pembukaanAktif : null;
    const sebidang = kartu.filter((item) => item.lineId === lineId);
    if (sebidang.length) {
      const pemilik = sebidang.find((item) => item.repertoarId)?.repertoarId ?? null;
      if (pemilik && pemilik !== repertoarAktifId) {
        // Satu jalur hanya bisa dimiliki satu repertoar (id kartu = lineId:ply,
        // jadwalnya memang tunggal) — tolak dengan pesan yang jujur.
        setPesan(t("papan.repertoarSudahMilikLain"));
        return;
      }
      if (pemilik === repertoarAktifId || !repertoarAktifId) {
        setPesan(t("papan.repertoarSudahAda"));
        return;
      }
      // Jalur global + repertoar aktif → klaim kepemilikan; jadwal SRS ikut
      // karena kartunya yang sama, hanya repertoarId yang ditambahkan.
      const stempel = Date.now();
      const klaim = sebidang.map((item) => ({
        ...item,
        repertoarId: repertoarAktifId,
        diperbarui: Math.max(stempel, Number(item.diperbarui) || 0),
      }));
      const berhasilKlaim = await simpan(klaim);
      if (!berhasilKlaim || !hidup.current) return;
      setSekarang(Date.now());
      setPesan(t("papan.repertoarKlaimBerhasil"));
      setTampilan("koleksi");
      return;
    }
    const baru = buatKartuDariJalur(jalurTerpilih, warnaLatihan);
    // Jalur yang ditambahkan saat repertoar bernama terbuka menjadi miliknya
    // (kartu tanpa repertoarId tetap dihitung global).
    if (repertoarAktifId) {
      for (const kartuBaru of baru) kartuBaru.repertoarId = repertoarAktifId;
    }
    if (!baru.length) {
      setPesan(t("papan.repertoarJalurKosong"));
      return;
    }
    const berhasil = await simpan(baru);
    if (!berhasil || !hidup.current) return;
    setSekarang(Date.now());
    setPesan(t("papan.repertoarBerhasilTambah", { jumlah: baru.length }));
    setTampilan("koleksi");
  }

function bukaKartuLatihan(kartuBerikut, lineId) {
    jawabRef.current = false;
    setJalurAktif(lineId);
    setKartuAktif(kartuBerikut);
    setFen(kartuBerikut.fen);
    setLangkahAkhir(null);
    setTerpilih(null);
    setSasaran([]);
    setLangkahSalah(null);
    setStatusLatihan("menunggu");
    hapusSemuaTanda();
    setTampilan("latihan");
    setPesan("");
  }

function mulaiLatihan(lineId) {
    if (!aktifRef.current || sibuk) return;
    const berikutnya = kartuBerikutnya(kartu, lineId, Date.now());
    if (!berikutnya) {
      setPesan(t("papan.repertoarBelumJatuhTempo"));
      return;
    }
    setMassalAktif(false);
    setAntreanMassal([]);
    bukaKartuLatihan(berikutnya, lineId);
  }

function mulaiLatihanMassal() {
    if (!aktifRef.current || sibuk) return;
    const waktu = Date.now();
    const siap = kartu
      .filter((item) => Number(item.dueAt) <= waktu)
      .slice()
      .sort((a, b) => Number(a.dueAt) - Number(b.dueAt) || Number(a.ply) - Number(b.ply));
    if (!siap.length) {
      setPesan(t("papan.repertoarMassalKosong"));
      return;
    }
    setMassalAktif(true);
    setAntreanMassal(siap.map((item) => item.id));
    bukaKartuLatihan(siap[0], siap[0].lineId);
  }

function pilihPetak(square) {
    if (!aktifRef.current || sibuk) return;
    if (statusLatihan !== "menunggu" || !kartuAktif || jawabRef.current) return;
    if (!POLA_PETAK.test(square)) {
      setTerpilih(null);
      setSasaran([]);
      return;
    }
    if (terpilih === square) {
      setTerpilih(null);
      setSasaran([]);
      return;
    }
    try {
      const game = new Chess(fen);
      const piece = game.get(square);
      if (piece && piece.color === kartuAktif.warna && game.turn() === kartuAktif.warna) {
        setTerpilih(square);
        setSasaran(game.moves({ square, verbose: true }).map((move) => move.to));
      } else {
        setTerpilih(null);
        setSasaran([]);
      }
    } catch {
      setTerpilih(null);
      setSasaran([]);
    }
  }

function jawabLangkah(from, to) {
    if (!aktifRef.current || sibuk) return;
    if (statusLatihan !== "menunggu" || !kartuAktif) return;
    if (!POLA_PETAK.test(from) || !POLA_PETAK.test(to)) return;
    const game = new Chess(fen);
    let pindah;
    const piece = game.get(from);
    const promotion = piece?.type === "p" && (to.endsWith("1") || to.endsWith("8")) ? "q" : undefined;
    try {
      pindah = game.move({ from, to, ...(promotion ? { promotion } : {}) });
    } catch {
      pindah = null;
    }
    if (!pindah) {
      // Langkah ilegal (mis. seret jatuh ke petak yang tidak sah) — beri
      // feedback singkat ke pengguna alih-alih diam saja.
      setPesan(t("papan.repertoarLangkahIlegal"));
      setTerpilih(null);
      setSasaran([]);
      suara.mainkan(SUARA.ilegal);
      return;
    }

    jawabRef.current = true;
    setTerpilih(null);
    setSasaran([]);
    setLangkahSalah(null);
    setPesan("");
    if (cocokLangkahBuku(pindah, kartuAktif.expectedUci)) {
      // Papan dimajukan dengan langkah BUKU, bukan langkah pemain: pada
      // promosi, pilihan bidak pemain boleh berbeda dari buku tanpa membuat
      // jawabannya salah — posisi berikutnya harus tetap posisi buku.
      const buku = new Chess(fen);
      const urai = uraiUci(kartuAktif.expectedUci);
      let langkahBuku;
      try {
        langkahBuku = urai ? buku.move(urai) : null;
      } catch {
        langkahBuku = null;
      }
      if (langkahBuku) {
        setFen(buku.fen());
        setLangkahAkhir({ from: langkahBuku.from, to: langkahBuku.to });
        setStatusLatihan("benar");
        suara.mainkanLangkah(langkahBuku, buku);
      } else {
        setLangkahSalah(pindah.san);
        setStatusLatihan("salah");
        suara.mainkan(SUARA.tekaTekiSalah);
      }
    } else {
      setLangkahSalah(pindah.san);
      setStatusLatihan("salah");
      suara.mainkan(SUARA.tekaTekiSalah);
    }
  }

async function nilaiKartu(nilai) {
    if (!aktifRef.current || sibuk) return;
    if (!kartuAktif || !jalurAktif || menyimpan || tulisRef.current || !["benar", "salah"].includes(statusLatihan)) return;
    tulisRef.current = true;
    setMenyimpan(true);
    try {
      const waktu = Date.now();
      const diperbarui = jadwalkanKartu(kartuAktif, nilai, waktu);
      const berhasil = await simpan([diperbarui]);
      if (!berhasil || !hidup.current) return;
      const daftarBaru = kartu.map((item) => (item.id === diperbarui.id ? diperbarui : item));

      setSekarang(waktu);

      /*
       * Antrean massal hanya mengganti cara memilih kartu BERIKUTNYA. Kartu
       * yang baru dinilai sudah dijadwalkan ulang (`dueAt` ke depan), jadi
       * sisa antrean disaring ulang dan yang tidak lagi jatuh tempo dilewati.
       * Mode per jalur tetap memakai `kartuBerikutnya` apa adanya.
       */
      let berikutnya;
      if (massalAktif) {
        const sisa = antreanMassal.filter((id) => id !== kartuAktif.id);
        const berikutId = sisa.find((id) => {
          const calon = daftarBaru.find((item) => item.id === id);
          return calon && Number(calon.dueAt) <= waktu;
        });
        berikutnya = berikutId
          ? daftarBaru.find((item) => item.id === berikutId) || null
          : null;
        setAntreanMassal(berikutId ? sisa.slice(sisa.indexOf(berikutId)) : []);
      } else {
        berikutnya = kartuBerikutnya(daftarBaru, jalurAktif, waktu);
      }
      jawabRef.current = false;
      setKartuAktif(berikutnya);
      setLangkahSalah(null);
      setTerpilih(null);
      setSasaran([]);
      if (berikutnya) {
        if (massalAktif) setJalurAktif(berikutnya.lineId);
        setFen(berikutnya.fen);
        setLangkahAkhir(null);
        setStatusLatihan("menunggu");
      } else {
        setStatusLatihan("selesai");
      }
      if (!berhasil) setPesan(t("papan.repertoarPenyimpananTerbatas"));
    } finally {
      tulisRef.current = false;
      setMenyimpan(false);
    }
  }

async function hapusJalur(lineId) {
    if (!aktifRef.current || sibuk) return;
    const berhasil = await hapus(lineId);
    if (!hidup.current) return;
    if (!berhasil) setPesan(t("papan.repertoarPenyimpananTerbatas"));
    else { setJalurAkanDihapus(null); setTampilan("koleksi"); setSekarang(Date.now()); setPesan(""); }
  }

/** Hapus repertoar yang sedang dibuka beserta seluruh jalur miliknya
 *  (penyimpanan menombstone metadata + lineId miliknya). */
async function hapusRepertoarAktif() {
    if (!aktifRef.current || sibuk) return;
    const id = pembukaanTerpilih?.kunci;
    if (!id || !repertoar.some((item) => item.id === id)) return;
    const berhasil = await hapusRepertoar(id);
    if (!hidup.current) return;
    if (!berhasil) { setPesan(t("papan.repertoarPenyimpananTerbatas")); return; }
    setJalurAkanDihapus(null);
    setPembukaanAktif(null);
    setIndeksGaris(0);
    setTampilan("koleksi");
    setSekarang(Date.now());
    setPesan("");
  }

function mulaiTantangan(jalur, asalPaksa = null) {
    if (!aktifRef.current || sibuk) return;
    const soal = susunTantangan(jalur?.daftarKartu);
    if (!soal.length) {
      setPesan(t("papan.repertoarTantanganKosong"));
      return;
    }
    akhirTantanganRef.current = false;
    setRekorTantangan({ ...bacaRekor(jalur.lineId), baru: false });
    setTantangan({
      asal: asalPaksa ?? (tampilan === "pembukaan" ? "pembukaan" : "koleksi"),
      lineId: jalur.lineId,
      nama: jalur.nama,
      eco: jalur.eco,
      warna: jalur.warna,
      soal,
      indeks: 0,
      streak: 0,
      streakTerbaik: 0,
      poin: 0,
      mulaiMs: Date.now(),
      selesai: null,
      jawabanSalah: null,
    });
    setDetikTantangan(Math.ceil(BATAS_WAKTU_LANGKAH_MS / 1000));
    setFen(soal[0].fen);
    setLangkahAkhir(null);
    setTerpilih(null);
    setSasaran([]);
    setLangkahSalah(null);
    setPesan("");
    hapusSemuaTanda();
    setTampilan("tantangan");
  }

function cobaLagiTantangan() {
    if (!aktifRef.current || sibuk) return;
    const jalur = daftarRepertoar.find((item) => item.lineId === tantangan?.lineId);
    if (jalur) mulaiTantangan(jalur, tantangan.asal);
  }

function pilihPetakTantangan(square) {
    if (!aktifRef.current || sibuk) return;
    if (!tantangan || tantangan.selesai) return;
    if (!POLA_PETAK.test(square)) {
      setTerpilih(null);
      setSasaran([]);
      return;
    }
    if (terpilih === square) {
      setTerpilih(null);
      setSasaran([]);
      return;
    }
    try {
      const game = new Chess(fen);
      const piece = game.get(square);
      if (piece && piece.color === tantangan.warna && game.turn() === tantangan.warna) {
        setTerpilih(square);
        setSasaran(game.moves({ square, verbose: true }).map((move) => move.to));
      } else {
        setTerpilih(null);
        setSasaran([]);
      }
    } catch {
      setTerpilih(null);
      setSasaran([]);
    }
  }

function jawabTantangan(from, to) {
    if (!aktifRef.current || sibuk) return;
    if (!tantangan || tantangan.selesai || tantanganRef.current !== tantangan) return;
    if (!POLA_PETAK.test(from) || !POLA_PETAK.test(to)) return;
    const soal = tantangan.soal[tantangan.indeks];
    if (!soal) return;

    const game = new Chess(fen);
    const piece = game.get(from);
    const promotion = piece?.type === "p" && (to.endsWith("1") || to.endsWith("8")) ? "q" : undefined;
    let pindah = null;
    try {
      pindah = game.move({ from, to, ...(promotion ? { promotion } : {}) });
    } catch {
      // Langkah ilegal: `pindah` tetap null dan pesan ditampilkan di bawah.
    }
    if (!pindah) {
      setPesan(t("papan.repertoarLangkahIlegal"));
      setTerpilih(null);
      setSasaran([]);
      suara.mainkan(SUARA.ilegal);
      return;
    }

    tantanganRef.current = null;
    setTerpilih(null);
    setSasaran([]);
    setPesan("");

    const nilai = nilaiLangkahTantangan({
      expectedUci: soal.expectedUci,
      jawabanUci: `${pindah.from}${pindah.to}${pindah.promotion || ""}`,
      durasiMs: Date.now() - tantangan.mulaiMs,
    });

    // Salah atau lewat batas waktu: percobaan berhenti di langkah ini.
    if (!nilai.benar) {
      setLangkahSalah(pindah.san);
      suara.mainkan(SUARA.tekaTekiSalah);
      selesaikanTantangan({
        benar: tantangan.indeks,
        streakTerbaik: tantangan.streakTerbaik,
        poin: tantangan.poin,
        alasan: nilai.alasan,
        san: soal.expectedSan || null,
      });
      return;
    }

    // Papan dimajukan dengan langkah BUKU (aturan yang sama dengan latihan).
    const buku = new Chess(soal.fen);
    const urai = uraiUci(soal.expectedUci);
    let langkahBuku = null;
    try {
      langkahBuku = urai ? buku.move(urai) : null;
    } catch {
      // Kartu rusak: papan tetap di posisi soal berikutnya, tanpa sorotan.
    }
    if (langkahBuku) suara.mainkanLangkah(langkahBuku, buku);

    const indeksBaru = tantangan.indeks + 1;
    const streakBaru = tantangan.streak + 1;
    const streakTerbaik = Math.max(tantangan.streakTerbaik, streakBaru);
    const poinBaru = tantangan.poin + nilai.poin;
    setLangkahSalah(null);

    if (indeksBaru >= tantangan.soal.length) {
      if (langkahBuku) {
        setFen(buku.fen());
        setLangkahAkhir({ from: langkahBuku.from, to: langkahBuku.to });
      }
      setTantangan((lama) =>
        lama ? { ...lama, indeks: indeksBaru, streak: streakBaru, streakTerbaik, poin: poinBaru } : lama,
      );
      selesaikanTantangan({ benar: indeksBaru, streakTerbaik, poin: poinBaru });
      return;
    }

    const berikut = tantangan.soal[indeksBaru];
    setTantangan((lama) =>
      lama
        ? {
            ...lama,
            indeks: indeksBaru,
            streak: streakBaru,
            streakTerbaik,
            poin: poinBaru,
            mulaiMs: Date.now(),
          }
        : lama,
    );
    setDetikTantangan(Math.ceil(BATAS_WAKTU_LANGKAH_MS / 1000));
    setFen(berikut.fen);
    // Posisi soal berikutnya sudah melewati balasan lawan, jadi sorotan
    // langkah terakhir dikosongkan agar tidak menunjuk bidak yang keliru.
    setLangkahAkhir(null);
  }

function kembaliKeInduk() {
    if (!aktifRef.current || sibuk) return;
    if (tampilan !== "koleksi") {
      setTampilan("koleksi");
      setKartuAktif(null);
      setJalurAktif(null);
      return;
    }
    // Halaman ini mandiri (bukan mode di dalam sidebar Workspace), jadi
    // tanpa riwayat pengguna dikembalikan ke halaman penjelas mode ini —
    // bukan ke papan Analisa yang sudah jadi alamat lain.
    onKembali?.();
  }

const jumlahJatuhTempo = kartu.filter((item) => Number(item.dueAt) <= sekarang).length;

const sesiLatihan = useMemo(() => {
    if (!jalurAktif) return null;
    const kartuJalur = kartu
      .filter((item) => item.lineId === jalurAktif)
      .slice()
      .sort((a, b) => a.ply - b.ply);
    const ringkas = daftarRepertoar.find((item) => item.lineId === jalurAktif) || null;
    const dinilai = kartuJalur.filter((item) => item.lastGrade);
    const langsungBenar = dinilai.filter(
      (item) => item.lastGrade === "good" || item.lastGrade === "easy",
    );
    return {
      nama: ringkas?.nama || "",
      eco: ringkas?.eco || "",
      warna: ringkas?.warna || "w",
      total: kartuJalur.length,
      posisi: kartuAktif
        ? kartuJalur.filter((item) => item.ply <= kartuAktif.ply).length
        : statusLatihan === "selesai" ? kartuJalur.length : 0,
      persen: ringkas?.persen ?? 0,
      matang: ringkas?.matang ?? 0,
      jatuhTempo: ringkas?.jatuhTempo ?? 0,
      dinilai: dinilai.length,
      benar: langsungBenar.length,
      akurasi: dinilai.length ? Math.round((langsungBenar.length / dinilai.length) * 100) : null,
      riwayat: kartuAktif ? kartuJalur.filter((item) => item.ply < kartuAktif.ply) : statusLatihan === "selesai" ? kartuJalur : [],
    };
  }, [kartu, kartuAktif, daftarRepertoar, jalurAktif, statusLatihan]);
return { t, pp, repertoar, buatRepertoar, bukaRepertoarKosong, tampilan, setTampilan, jalurBuku, setJalurBuku, bukuSiap, setBukuSiap, memuatKatalogRepertoar, setMemuatKatalogRepertoar, galatBuku, setGalatBuku, pencarian, setPencarian, jalurTerpilih, setJalurTerpilih, warnaLatihan, setWarnaLatihan, pesan, setPesan, sekarang, setSekarang, jalurAktif, setJalurAktif, kartuAktif, setKartuAktif, fen, setFen, langkahAkhir, setLangkahAkhir, terpilih, setTerpilih, sasaran, setSasaran, statusLatihan, setStatusLatihan, langkahSalah, setLangkahSalah, menyimpan, setMenyimpan, jalurAkanDihapus, setJalurAkanDihapus, pembukaanAktif, setPembukaanAktif, indeksGaris, setIndeksGaris, massalAktif, setMassalAktif, antreanMassal, setAntreanMassal, rekorPerJalur, setRekorPerJalur, tantangan, setTantangan, detikTantangan, setDetikTantangan, rekorTantangan, setRekorTantangan, tanda, tandaPetak, tandaPanah, hapusSemuaTanda, kartu, memuatKartu, simpan, hapus, selesaikanTantangan, muatKatalogRepertoar, bukaTambah, batasKatalog, setBatasKatalog, jalurCocok, jalurTersaring, pratinjauJalur, teksLangkahPratinjau, daftarRepertoar, daftarPembukaan, pembukaanTerpilih, garisAktif, bukaPembukaan, pindahGaris, tambahJalur, bukaKartuLatihan, mulaiLatihan, mulaiLatihanMassal, pilihPetak, jawabLangkah, nilaiKartu, kembaliSetelahLatihan, hapusJalur, hapusRepertoarAktif, mulaiTantangan, cobaLagiTantangan, pilihPetakTantangan, jawabTantangan, kembaliKeInduk, jumlahJatuhTempo, sesiLatihan, aktif, sibuk, onJelajah };
}
