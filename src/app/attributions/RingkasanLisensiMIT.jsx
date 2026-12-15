import { Scale, Check, X, Info } from "lucide-react";

const rincian = [
  { judul: "Izin", Ikon: Check, kelas: "izin", isi: ["Penggunaan komersial", "Modifikasi", "Distribusi", "Penggunaan pribadi"] },
  { judul: "Keterbatasan", Ikon: X, kelas: "batas", isi: ["Tanpa tanggung jawab", "Tanpa garansi"] },
  { judul: "Ketentuan", Ikon: Info, kelas: "syarat", isi: ["Sertakan pemberitahuan lisensi dan hak cipta"] },
];

/** Ringkasan informatif; teks lisensi lengkap tetap menjadi rujukan. */
export default function RingkasanLisensiMIT({ hrefLisensi }) {
  return (
    <section className="ringkasan-mit" aria-labelledby="judul-lisensi-mit">
      <div className="ringkasan-mit-pengantar">
        <div className="ringkasan-mit-judul">
          <Scale size={32} aria-hidden="true" focusable="false" />
          <div>
            <p className="ringkasan-mit-subjudul">Kontribusi asli Delta-Polder-Indonesia/Maestro-Chess dilisensikan di bawah</p>
            <h2 id="judul-lisensi-mit">Lisensi MIT</h2>
          </div>
        </div>
        <p>Lisensi permisif yang mengizinkan penggunaan, modifikasi, dan distribusi, termasuk untuk keperluan komersial, dengan tetap menyertakan pemberitahuan hak cipta dan lisensi.</p>
        <p>Kode, aset, dan komponen pihak ketiga tetap mengikuti lisensinya masing-masing. Ringkasan ini tidak menggantikan teks lisensi lengkap.</p>
        <a className="landing-tautan landing-fokus" href={hrefLisensi}>Baca teks lengkap Lisensi MIT</a>
      </div>
      <div className="ringkasan-mit-rincian">
        {rincian.map(({ judul, Ikon, kelas, isi }) => (
          <div key={judul}>
            <h3>{judul}</h3>
            <ul>
              {isi.map((teks) => (
                <li key={teks}>
                  <Ikon className={`ringkasan-mit-ikon ringkasan-mit-${kelas}`} size={16} aria-hidden="true" focusable="false" />
                  <span>{teks}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
