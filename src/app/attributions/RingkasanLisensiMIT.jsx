import { Scale, Check, X, Info } from "lucide-react";
import { TeksAtribusi } from "./BahasaAtribusi";

const rincian = [
  { judul: "Izin", judulEn: "Permissions", Ikon: Check, kelas: "izin", isi: [["Penggunaan komersial", "Commercial use"], ["Modifikasi", "Modification"], ["Distribusi", "Distribution"], ["Penggunaan pribadi", "Private use"]] },
  { judul: "Keterbatasan", judulEn: "Limitations", Ikon: X, kelas: "batas", isi: [["Tanpa tanggung jawab", "No liability"], ["Tanpa garansi", "No warranty"]] },
  { judul: "Ketentuan", judulEn: "Conditions", Ikon: Info, kelas: "syarat", isi: [["Sertakan pemberitahuan lisensi dan hak cipta", "Include the license and copyright notices"]] },
];

/** Ringkasan informatif; teks lisensi lengkap tetap menjadi rujukan. */
export default function RingkasanLisensiMIT({ hrefLisensi }) {
  return (
    <section className="ringkasan-mit" aria-labelledby="judul-lisensi-mit">
      <div className="ringkasan-mit-pengantar">
        <div className="ringkasan-mit-judul">
          <Scale size={32} aria-hidden="true" focusable="false" />
          <div>
            <p className="ringkasan-mit-subjudul"><TeksAtribusi en="Original contributions to Delta-Polder-Indonesia/Maestro-Chess are licensed under">Kontribusi asli Delta-Polder-Indonesia/Maestro-Chess dilisensikan di bawah</TeksAtribusi></p>
            <h2 id="judul-lisensi-mit"><TeksAtribusi en="MIT License">Lisensi MIT</TeksAtribusi></h2>
          </div>
        </div>
        <p><TeksAtribusi en="A permissive license that allows use, modification, and distribution, including for commercial purposes, provided that the copyright and license notices are included.">Lisensi permisif yang mengizinkan penggunaan, modifikasi, dan distribusi, termasuk untuk keperluan komersial, dengan tetap menyertakan pemberitahuan hak cipta dan lisensi.</TeksAtribusi></p>
        <p><TeksAtribusi en="Third-party code, assets, and components remain subject to their respective licenses. This summary does not replace the full license text.">Kode, aset, dan komponen pihak ketiga tetap mengikuti lisensinya masing-masing. Ringkasan ini tidak menggantikan teks lisensi lengkap.</TeksAtribusi></p>
        <a className="landing-tautan landing-fokus" href={hrefLisensi}><TeksAtribusi en="Read the full MIT License">Baca teks lengkap Lisensi MIT</TeksAtribusi></a>
      </div>
      <div className="ringkasan-mit-rincian">
        {rincian.map(({ judul, judulEn, Ikon, kelas, isi }) => (
          <div key={kelas}>
            <h3><TeksAtribusi en={judulEn}>{judul}</TeksAtribusi></h3>
            <ul>
              {isi.map(([teks, teksEn]) => (
                <li key={teks}>
                  <Ikon className={`ringkasan-mit-ikon ringkasan-mit-${kelas}`} size={16} aria-hidden="true" focusable="false" />
                  <span><TeksAtribusi en={teksEn}>{teks}</TeksAtribusi></span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
