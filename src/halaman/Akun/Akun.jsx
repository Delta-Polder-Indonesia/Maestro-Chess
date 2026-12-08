/*
 * Layar "Akun" — daftar akun.
 */
import { PanelLayar } from "../../components/ui/index.js";
import { useContext, useEffect, useRef, useState } from "react";
import { useI18n } from "../../lib/i18n.jsx";
import { StatusPemulihan } from "../../components/koleksi/index.js";
import DaftarAkun from "./komponen/DaftarAkun.jsx";
import PanelTarikPartai from "./komponen/PanelTarikPartai.jsx";
import { cobaBacaDaftarAkun, cobaTambahKeDaftar, hapusDariDaftar } from "../../modul/koleksi/index.js";
import { bacaRevisiBasis, langgananRevisi, pastikanKoleksi } from "../../modul/koleksi/database.js";
import { bukaDBMutasi, denganJurnalPenghapusan } from "../../modul/koleksi/pemulihan.js";
import { AnalyzeContext } from "../../modul/sesi/analisa.js";
import { ErrorsContext, pushPageWarning } from "../../modul/sesi/galat.js";
import { bersihkanCacheAntiCheat } from "../../modul/analisis/cacheRiwayat.js";
import { akunSedangDihapus, aktifkanKembaliAkun, bacaGenerasiAkun, bacaHapusTertunda, catatHapusTertunda, denganKunciAkun, hapusCatatanTertunda, KUNCI_HAPUS_TERTUNDA, mulaiPenghapusanAkun, tandaiPenghapusanAkun } from "../../modul/koleksi/koordinasi.js";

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
  const [bacaanAwal] = useState(() => cobaBacaDaftarAkun());
  const [daftar, setDaftar] = useState(() => bacaanAwal.daftar ?? []);
  const [daftarDiketahui, setDaftarDiketahui] = useState(bacaanAwal.berhasil);
  const [galatDaftar, setGalatDaftar] = useState(!bacaanAwal.berhasil);
  const [tambahTertunda, setTambahTertunda] = useState(null);
  const [revisiBasis, setRevisiBasis] = useState(() => bacaRevisiBasis());
  const kendaliTarikRef = useRef(null);
  const hapusBerjalanRef = useRef(false);
  const [sedangHapus, setSedangHapus] = useState(false);
  const [galatHapus, setGalatHapus] = useState(false);
  const [targetHapusGagal, setTargetHapusGagal] = useState(null);
  const [hapusTertunda, setHapusTertunda] = useState(() => bacaHapusTertunda());
  const [galatKoleksi, setGalatKoleksi] = useState({});
  const permintaanKoleksi = useRef(new Map());
  const terpasang = useRef(false);
  useEffect(() => {
    terpasang.current = true;
    const permintaan = permintaanKoleksi.current;
    return () => { terpasang.current = false; permintaan.clear(); };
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

  function terapkanBacaanDaftar(bacaan) {
    if (!bacaan.berhasil) {
      setGalatDaftar(true);
      return null;
    }
    setDaftar(bacaan.daftar);
    setDaftarDiketahui(true);
    setGalatDaftar(false);
    return bacaan.daftar;
  }

  // Daftar akun dan jumlah partai adalah data bersama. Segarkan saat kembali
  // ke tab ini serta ketika basis berubah, tanpa mereset pilihan akun lokal.
  useEffect(() => {
    if (!aktif) return undefined;
    const segarkan = () => {
      setHapusTertunda(bacaHapusTertunda());
      terapkanBacaanDaftar(cobaBacaDaftarAkun());
      setRevisiBasis(bacaRevisiBasis());
    };
    segarkan();
    return langgananRevisi(segarkan);
  }, [aktif]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.addEventListener) return undefined;
    const sinkronkan = (event) => {
      if (event.key !== KUNCI_HAPUS_TERTUNDA && event.key !== "maestro-analisa-daftar-akun") return;
      const jurnal = bacaHapusTertunda();
      if (event.key === KUNCI_HAPUS_TERTUNDA) setHapusTertunda(jurnal);
      const list = terapkanBacaanDaftar(cobaBacaDaftarAkun());
      if (!list || !jurnal.berhasil) return;
      const terpilih = usernameRef.current;
      if (!terpilih?.username || jurnal.daftar.some((a) => a.platform === terpilih.platform && a.username.toLowerCase() === String(terpilih.username).toLowerCase())) return;
      if (list.some((a) => a.platform === terpilih.platform && String(a.username).toLowerCase() === String(terpilih.username).toLowerCase())) return;
      const generasi = bacaGenerasiAkun(terpilih.platform, terpilih.username);
      if (!generasi.tersedia || generasi.status !== "terhapus") return;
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
    setTambahTertunda((lama) => lama && (lama.platform !== username?.platform ||
      String(lama.nama).toLowerCase() !== String(username?.username || "").toLowerCase()) ? null : lama);
    void (async () => {
      const hasil = await denganKunciAkun(() => {
        const bacaan = cobaBacaDaftarAkun();
        if (!bacaan.berhasil) return { status: "gagalBaca" };
        if (!hidup || !username?.username || akunSedangDihapus(username.platform, username.username)) {
          return { status: "berhasil", daftar: bacaan.daftar };
        }
        return cobaTambahKeDaftar({ platform: username.platform, username: username.username });
      });
      if (!hidup) return;
      if (hasil.status === "gagalBaca") { setGalatDaftar(true); return; }
      if (hasil.status === "gagalTulis") {
        setTambahTertunda({ platform: username.platform, nama: username.username, mode: "sinkron" });
        return;
      }
      setGalatDaftar(false);
      setDaftarDiketahui(true);
      for (const a of hasil.daftar) {
        if (a?.platform && a?.username) void pastikanKoleksiAkun(a.platform, a.username);
      }
      setDaftar(hasil.daftar);
    })();
    return () => { hidup = false; };
  }, [username?.username, username?.platform]);

  async function simpanAkun(platform, nama, mode = "tambah") {
    if (hapusBerjalanRef.current) return false;
    const hasil = await denganKunciAkun(async () => {
      if (hapusBerjalanRef.current) return null;
      if (mode === "tambah" && !(await bukaDBMutasi()).siap) return null;
      if (mode === "sinkron" && !akunSedangDipilih(platform, nama)) return null;
      if (mode !== "tambah" && akunSedangDihapus(platform, nama)) return null;
      if (!cobaBacaDaftarAkun().berhasil) return { status: "gagalBaca" };
      if (mode === "tambah" && !aktifkanKembaliAkun(platform, nama)) return null;
      return cobaTambahKeDaftar({ platform, username: nama });
    });
    if (hasil?.status === "gagalBaca") { setGalatDaftar(true); return false; }
    if (hasil?.status === "gagalTulis") {
      setGalatDaftar(false);
      setTambahTertunda({ platform, nama, mode });
      return false;
    }
    if (!hasil) {
      if (mode === "tambah" && !hapusBerjalanRef.current) pushPageWarning(setErrors, t("analisa.akun.tambahBaru"), t("analisa.akun.aktifkanGagal"), { persisten: true });
      return false;
    }
    setTambahTertunda(null);
    setGalatDaftar(false);
    setDaftarDiketahui(true);
    if (mode !== "sinkron" && !akunSedangDipilih(platform, nama)) kendaliTarikRef.current?.abort();
    setDaftar(hasil.daftar);
    if (mode !== "sinkron") setUsername({ platform, username: nama });
    void pastikanKoleksiAkun(platform, nama);
    return true;
  }

  function tambahAkunHandler(platform, nama) {
    return simpanAkun(platform, nama, "tambah");
  }

  function pilihAkunHandler(platform, nama) {
    return simpanAkun(platform, nama, "pilih");
  }

  function laporHapusGagal() {
    setGalatHapus(true);
    // Penghapusan dapat selesai setelah pengguna berpindah tab; peringatan
    // global tetap terlihat, sedangkan panel aktif memiliki pesan inline.
    if (!aktifRef.current) pushPageWarning(setErrors, t("analisa.akun.hapus"), t("analisa.akun.hapusGagal"), { persisten: true });
  }

  async function hapusAkunHandler(platform, nama, ulangTertunda = false) {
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
      const hasil = await denganJurnalPenghapusan(platform, nama, async (hapusKoleksiJurnal) => {
        // Retry usang tidak boleh menghapus akun yang sudah ditambahkan kembali.
        if (ulangTertunda) {
          const jurnal = bacaHapusTertunda();
          if (!jurnal.berhasil) return null;
          if (!jurnal.daftar.some((a) => a.platform === platform && a.username.toLowerCase() === String(nama).toLowerCase())) return { usang: true };
        }
        // Jurnal mendahului setiap langkah destruktif dan disimpan sampai
        // seluruh langkah selesai, termasuk penanda dan pembersihan jurnal.
        if (!catatHapusTertunda(platform, nama)) return null;
        const penanda = tandaiPenghapusanAkun(platform, nama);
        if (!penanda) return null;
        if (!(await hapusKoleksiJurnal()) || !bersihkanCacheAntiCheat()) return null;
        const hasilDaftar = hapusDariDaftar(platform, nama);
        if (!hasilDaftar.tersimpan || !penanda.selesai(true)) return null;
        if (!hapusCatatanTertunda(platform, nama)) return null;
        return hasilDaftar;
      });
      if (!hasil) {
        setTargetHapusGagal({ platform, username: nama, ulangTertunda });
        laporHapusGagal();
        return;
      }
      if (hasil.usang) { setTargetHapusGagal(null); return; }
      setTargetHapusGagal(null);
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
      setTargetHapusGagal({ platform, username: nama, ulangTertunda });
      laporHapusGagal();
    } finally {
      setHapusTertunda(bacaHapusTertunda());
      selesai();
      hapusBerjalanRef.current = false;
      setSedangHapus(false);
    }
  }

  return (
    <PanelLayar kelasKonten="pt-3 pl-3 pr-0 pb-4 sm:pt-4 sm:pl-5 sm:pr-0 sm:pb-5">
      <StatusPemulihan />
      <h1 className="sr-only">{t("analisa.nav.akun")}</h1>
      {galatDaftar ? <div role="alert" data-uji="daftar-akun-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed"><p>{t("analisa.akun.bacaDaftarGagal")}</p><button type="button" className="mt-2 border border-current px-2 py-1" onClick={() => terapkanBacaanDaftar(cobaBacaDaftarAkun())}>{t("analisa.akun.cobaBacaLagi")}</button></div> : null}
      {tambahTertunda ? <div role="alert" data-uji="daftar-akun-tulis-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed"><p>{t("analisa.akun.tulisDaftarGagal")}</p><button type="button" disabled={sedangHapus} className="mt-2 border border-current px-2 py-1" onClick={() => void simpanAkun(tambahTertunda.platform, tambahTertunda.nama, tambahTertunda.mode)}>{t("analisa.akun.cobaSimpanLagi")}</button></div> : null}
      {Object.keys(galatKoleksi).length > 0 ? <p role="alert" data-uji="koleksi-akun-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed">{t("analisa.basisData.sinkronKoleksiGagal")}</p> : null}
      {galatHapus ? <p role="alert" data-uji="hapus-akun-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed">{t("analisa.akun.hapusGagal")}</p> : null}
      {!hapusTertunda.berhasil ? <div role="alert" data-uji="jurnal-hapus-gagal" className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed"><p>{t("analisa.akun.jurnalHapusGagal")}</p><button type="button" className="mt-2 border border-current px-2 py-1" onClick={() => setHapusTertunda(bacaHapusTertunda())}>{t("analisa.akun.cobaBacaLagi")}</button></div> : null}
      {hapusTertunda.daftar.map((akun) => (
        <div role="alert" data-uji="hapus-akun-tertunda" key={`${akun.platform}:${akun.username.toLowerCase()}`} className="rounded-borderRoundness border border-lossRed px-3 py-2 text-sm text-lossRed">
          <p>{t("analisa.akun.hapusTertunda", { platform: akun.platform, nama: akun.username })}</p>
          <button type="button" disabled={sedangHapus} className="mt-2 border border-current px-2 py-1" onClick={() => void hapusAkunHandler(akun.platform, akun.username, true)}>{t("analisa.akun.cobaHapusLagi")}</button>
        </div>
      ))}
      {targetHapusGagal && hapusTertunda.berhasil && !hapusTertunda.daftar.some((a) => a.platform === targetHapusGagal.platform && a.username.toLowerCase() === String(targetHapusGagal.username).toLowerCase()) ? <p className="text-sm text-lossRed">{t("analisa.akun.hapusCobaDariDaftar")}</p> : null}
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
          {daftarDiketahui ? <DaftarAkun
            daftar={daftar}
            aktif={username}
            tabAktif={aktif}
            revisi={revisiBasis}
            disabled={sedangHapus}
            onPilih={pilihAkunHandler}
            onHapus={hapusAkunHandler}
            onTambah={tambahAkunHandler}
          /> : null}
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
