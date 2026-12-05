/*
 * Layar "Akun" — daftar akun.
 */
import { useContext, useEffect, useRef, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import PanelLayar from "../Analisa/komponen/nav/PanelLayar.jsx";
import DaftarAkun from "./komponen/DaftarAkun.jsx";
import PanelTarikPartai from "./komponen/PanelTarikPartai.jsx";
import { bacaDaftarAkun, tambahKeDaftar, hapusDariDaftar } from "../Analisa/akun/daftarAkun.js";
import { bacaRevisiBasis, hapusKoleksi, langgananRevisi, pastikanKoleksi } from "../Analisa/basisData.js";
import { bukaDB } from "../Analisa/database/migrasi.js";
import { AnalyzeContext } from "../../modul/sesi/analisa.js";
import { ErrorsContext, pushPageWarning } from "../../modul/sesi/galat.js";
import { bersihkanCacheAntiCheat } from "../Analisa/akun/antiCheatRiwayat.js";
import { akunSedangDihapus, aktifkanKembaliAkun, denganKunciAkun, mulaiPenghapusanAkun, tandaiPenghapusanAkun } from "../Analisa/akun/koordinasiAkun.js";

export default function LayarAkun({ onAkunDihapus, akunTab, aktif = true }) {
  const { t } = useI18n();
  const analyzeContext = useContext(AnalyzeContext);
  const setErrors = useContext(ErrorsContext).errors[1];
  const aktifRef = useRef(aktif);
  aktifRef.current = aktif;
  useEffect(() => () => { aktifRef.current = false; }, []);
  const [username, setUsername] = akunTab ?? analyzeContext.akun;
  const usernameRef = useRef(username);
  usernameRef.current = username;
  const [daftar, setDaftar] = useState(() => bacaDaftarAkun());
  const [revisiBasis, setRevisiBasis] = useState(() => bacaRevisiBasis());
  const kendaliTarikRef = useRef(null);
  const hapusBerjalanRef = useRef(false);
  const [sedangHapus, setSedangHapus] = useState(false);
  const [galatHapus, setGalatHapus] = useState(false);
  const [galatKoleksi, setGalatKoleksi] = useState({});
  const permintaanKoleksi = useRef(new Map());
  const terpasang = useRef(false);
  useEffect(() => {
    terpasang.current = true;
    return () => { terpasang.current = false; permintaanKoleksi.current.clear(); };
  }, []);

  function pastikanKoleksiAkun(platform, nama) {
    const kunci = `${platform}:${String(nama || "").trim().toLowerCase()}`;
    if (permintaanKoleksi.current.has(kunci)) return permintaanKoleksi.current.get(kunci);
    const permintaan = Promise.resolve()
      .then(() => pastikanKoleksi({ platform, username: nama }))
      .catch(() => null)
      .then((hasil) => {
        if (!terpasang.current || permintaanKoleksi.current.get(kunci) !== permintaan) return hasil;
        permintaanKoleksi.current.delete(kunci);
        setGalatKoleksi((lama) => {
          const baru = { ...lama };
          if (hasil === null) baru[kunci] = true;
          else delete baru[kunci];
          return baru;
        });
        return hasil;
      });
    permintaanKoleksi.current.set(kunci, permintaan);
    return permintaan;
  }
  const akunSedangDipilih = (platform, nama) =>
    usernameRef.current?.platform === platform &&
    String(usernameRef.current?.username || "").toLowerCase() === String(nama || "").toLowerCase();

  // Daftar akun dan jumlah partai adalah data bersama. Segarkan saat kembali
  // ke tab ini serta ketika basis berubah, tanpa mereset pilihan akun lokal.
  useEffect(() => {
    if (!aktif) return undefined;
    const segarkan = () => {
      setDaftar(bacaDaftarAkun());
      setRevisiBasis(bacaRevisiBasis());
    };
    segarkan();
    return langgananRevisi(segarkan);
  }, [aktif]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.addEventListener) return undefined;
    const sinkronkan = (event) => {
      if (event.key !== "maestro-analisa-daftar-akun") return;
      const list = bacaDaftarAkun();
      setDaftar(list);
      const terpilih = usernameRef.current;
      if (!terpilih?.username || !akunSedangDihapus(terpilih.platform, terpilih.username)) return;
      kendaliTarikRef.current?.abort();
      const berikut = list[0];
      onAkunDihapus?.(terpilih.platform, terpilih.username, berikut);
      setUsername(berikut ? { platform: berikut.platform, username: berikut.username } : { platform: "", username: "" });
    };
    window.addEventListener("storage", sinkronkan);
    return () => window.removeEventListener("storage", sinkronkan);
  }, [onAkunDihapus, setUsername]);

  useEffect(() => {
    let hidup = true;
    void (async () => {
      const list = await denganKunciAkun(() => {
        const sekarang = bacaDaftarAkun();
        if (!hidup || !username?.username || akunSedangDihapus(username.platform, username.username)) return sekarang;
        const ada = sekarang.some((a) => a.platform === username.platform &&
          String(a.username || "").toLowerCase() === String(username.username || "").toLowerCase());
        return ada ? sekarang : tambahKeDaftar({ platform: username.platform, username: username.username });
      });
      if (!hidup) return;
      // Semua koleksi diselaraskan, dengan pemeriksaan generasi masing-masing.
      for (const a of list) {
        if (a?.platform && a?.username) void pastikanKoleksiAkun(a.platform, a.username);
      }
      setDaftar(list);
    })();
    return () => { hidup = false; };
  }, [username?.username, username?.platform]);

  async function tambahAkunHandler(platform, nama) {
    if (hapusBerjalanRef.current) return;
    const list = await denganKunciAkun(() => {
      if (hapusBerjalanRef.current || !aktifkanKembaliAkun(platform, nama)) return null;
      return tambahKeDaftar({ platform, username: nama });
    });
    if (!list) {
      if (!hapusBerjalanRef.current) pushPageWarning(setErrors, t("analisa.akun.tambahBaru"), t("analisa.akun.aktifkanGagal"), { persisten: true });
      return;
    }
    if (!akunSedangDipilih(platform, nama)) kendaliTarikRef.current?.abort();
    setDaftar(list);
    setUsername({ platform, username: nama });
    void pastikanKoleksiAkun(platform, nama);
  }

  async function pilihAkunHandler(platform, nama) {
    if (hapusBerjalanRef.current) return;
    const list = await denganKunciAkun(() => {
      if (hapusBerjalanRef.current || akunSedangDihapus(platform, nama)) return null;
      return tambahKeDaftar({ platform, username: nama });
    });
    if (!list) return;
    if (!akunSedangDipilih(platform, nama)) kendaliTarikRef.current?.abort();
    setDaftar(list);
    setUsername({ platform, username: nama });
    void pastikanKoleksiAkun(platform, nama);
  }

  function laporHapusGagal() {
    setGalatHapus(true);
    // Penghapusan dapat selesai setelah pengguna berpindah tab; peringatan
    // global tetap terlihat, sedangkan panel aktif memiliki pesan inline.
    if (!aktifRef.current) pushPageWarning(setErrors, t("analisa.akun.hapus"), t("analisa.akun.hapusGagal"), { persisten: true });
  }

  async function hapusAkunHandler(platform, nama) {
    if (hapusBerjalanRef.current) return;
    // Semua unduhan, tulisan dan deteksi untuk akun ini di tab workspace
    // lain dibatalkan sebelum transaksi penghapusan dimulai.
    const selesai = mulaiPenghapusanAkun(platform, nama);
    if (!selesai) return;
    hapusBerjalanRef.current = true;
    setSedangHapus(true);
    setGalatHapus(false);
    const dipilih = akunSedangDipilih(platform, nama);
    if (dipilih) kendaliTarikRef.current?.abort();
    try {
      const koleksiId = `${platform}:${String(nama || "").trim().toLowerCase()}`;
      const hasil = await denganKunciAkun(async () => {
        // Pemulihan harus selesai sebelum penanda diubah; tidak boleh ada
        // migrasi cadangan atau tulisan akun lain di tengah penghapusan.
        const db = await bukaDB({ terkunci: true });
        const penanda = tandaiPenghapusanAkun(platform, nama);
        if (!penanda) return null;
        let berhasil = false;
        try {
          if (!(await hapusKoleksi(koleksiId, { terkunci: true, dbTerbuka: db })) || !bersihkanCacheAntiCheat()) return null;
          const hasilDaftar = hapusDariDaftar(platform, nama);
          if (!hasilDaftar.tersimpan || !penanda.selesai(true)) return null;
          berhasil = true;
          return hasilDaftar;
        } finally {
          if (!berhasil) penanda.selesai(false);
        }
      }, { wajib: true });
      if (!hasil) {
        laporHapusGagal();
        return;
      }
      const list = hasil.daftar;
      const kunciKoleksi = `${platform}:${String(nama || "").trim().toLowerCase()}`;
      permintaanKoleksi.current.delete(kunciKoleksi);
      setGalatKoleksi((lama) => {
        const baru = { ...lama };
        delete baru[kunciKoleksi];
        return baru;
      });
      setDaftar(list);
      // Pilihan di tab lain diganti hanya setelah setiap langkah berhasil.
      onAkunDihapus?.(platform, nama, list[0]);
      if (akunSedangDipilih(platform, nama)) {
        const berikut = list[0];
        if (!berikut) {
          // Tetap di layar Akun agar daftar kosong dan tombol tambah akun
          // terlihat; penghapusan bukan permintaan untuk membuka papan.
          setUsername({ platform: "", username: "" });
        } else {
          setUsername({ platform: berikut.platform, username: berikut.username });
        }
      }
    } catch {
      laporHapusGagal();
    } finally {
      selesai();
      hapusBerjalanRef.current = false;
      setSedangHapus(false);
    }
  }

  return (
    <PanelLayar kelasKonten="pt-3 pl-3 pr-0 pb-4 sm:pt-4 sm:pl-5 sm:pr-0 sm:pb-5">
      <h1 className="sr-only">{t("analisa.nav.akun")}</h1>
      {Object.keys(galatKoleksi).length > 0 ? <p role="alert" data-uji="koleksi-akun-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed">{t("analisa.basisData.sinkronKoleksiGagal")}</p> : null}
      {galatHapus ? <p role="alert" data-uji="hapus-akun-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed">{t("analisa.akun.hapusGagal")}</p> : null}
      <div className="relative flex min-h-0 flex-1 flex-col gap-3 sm:gap-4 lg:flex-row">
        {/* Status "menghapus" mengapung (absolute, di luar aliran layout)
            supaya konten tidak bergeser turun lalu naik lagi saat status
            muncul ketika penghapusan mulai dan hilang ketika selesai. */}
        {sedangHapus ? (
          <p
            role="status"
            className="pointer-events-none absolute left-1/2 top-2 z-10 -translate-x-1/2 whitespace-nowrap rounded-borderRoundness border border-border bg-backgroundBox px-3 py-1.5 text-sm text-foregroundGrey shadow-lg"
          >
            {t("analisa.akun.menghapus")}
          </p>
        ) : null}
        {/* Kolom kiri: daftar akun - di HP max 45vh biar statistik tetap kelihatan */}
        <div className="flex w-full min-w-0 flex-col gap-3 lg:flex-1 lg:basis-0 lg:min-h-0 max-h-[45vh] sm:max-h-[38vh] lg:max-h-none overflow-y-auto lg:overflow-visible">
          <DaftarAkun
            daftar={daftar}
            aktif={username}
            tabAktif={aktif}
            revisi={revisiBasis}
            disabled={sedangHapus}
            onPilih={pilihAkunHandler}
            onHapus={hapusAkunHandler}
            onTambah={tambahAkunHandler}
          />
        </div>

        {/* Kolom kanan: tarik partai akun aktif */}
        <div className="flex min-h-0 min-w-0 w-full flex-1 basis-0 flex-col gap-2 overflow-y-auto">
          <div className="min-h-0 min-w-0 flex-1 flex flex-col" data-uji="akun-kartu-kanan">
            <PanelTarikPartai
              akun={username}
              disabled={sedangHapus}
              abortRef={kendaliTarikRef}
              onSelesai={() => setRevisiBasis(bacaRevisiBasis())}
            />
          </div>
        </div>
      </div>
    </PanelLayar>
  );
}
