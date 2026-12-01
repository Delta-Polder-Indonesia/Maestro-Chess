/**
 * Kartu pintu masuk latihan Teka-Teki di beranda Papan.
 *
 * Kenapa kartu ini tinggal di sini, bukan di `layarPapan.jsx`:
 * beranda Papan dulu menampung satu kartu besar "Teka-Teki" yang mewakili
 * seluruh latihan. Kini latihan dipecah per mode (review, rated, rush, survival,
 * streak, harian, kesalahan sendiri), dan tiap mode punya kartu sendiri. Daftar
 * mode itu milik fitur Teka-Teki, jadi bentuk dan isi kartunya juga milik fitur
 * ini — beranda Papan cukup merender daftar yang diterima lewat prop `kartu`.
 *
 * Gaya visualnya SENGAJA mengikuti kartu beranda Papan (padding 24px, radius,
 * ikon 60px, tombol setinggi 42px dengan aksen hijau) supaya kedua kelompok
 * kartu terbaca sebagai satu halaman, bukan dua desain yang ditempel.
 */

/** Ikon garis monokrom untuk satu mode latihan; warnanya ikut teks kartu. */
function Ikon({ nama }) {
  const umum = {
    className: "h-[60px] w-[60px]",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (nama === "review") {
    // papan dengan tanda centang: meninjau kembali partai yang dimainkan
    return (
      <svg {...umum}>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M8 12.5l2.5 2.5L16 9.5" />
      </svg>
    );
  }

  if (nama === "rating") {
    // grafik menanjak: rating yang bergerak naik
    return (
      <svg {...umum}>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="M7 15l4-4 3 2 4-5" />
        <path d="M15 8h3v3" />
      </svg>
    );
  }

  if (nama === "kilat") {
    // petir: mode berjalan cepat mengejar waktu
    return (
      <svg {...umum}>
        <path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z" />
      </svg>
    );
  }

  if (nama === "bertahan") {
    // gelang tanpa ujung: bermain selama mungkin
    return (
      <svg {...umum}>
        <path d="M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0" />
        <path d="M12 8v4l2.5 2" />
      </svg>
    );
  }

  if (nama === "rentetan") {
    // api: rentetan yang harus dijaga tetap hidup
    return (
      <svg {...umum}>
        <path d="M12 22c3.9 0 6.5-2.6 6.5-6.2 0-4.3-3.7-6.4-3.1-11.8-2.6.9-4.3 3-4.3 5.3 0 1.4.6 2.2.6 3.2 0 .9-.7 1.6-1.6 1.6-1.1 0-1.9-1-1.9-2.4-1.2 1.3-1.7 3-1.7 4.6C6.5 19.6 8.6 22 12 22z" />
      </svg>
    );
  }

  if (nama === "harian") {
    // kalender dengan tanggal: satu soal per hari
    return (
      <svg {...umum}>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4" />
        <path d="M16 3v4" />
        <path d="M3 10h18" />
        <rect x="8" y="13" width="4" height="4" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  // kesalahan: target dengan tanda seru — posisi tempat Anda keliru
  return (
    <svg {...umum}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v5" />
      <path d="M12 16h.01" />
    </svg>
  );
}

/**
 * Satu kartu mode latihan.
 *
 * `segera` menampilkan lencana dan menonaktifkan tombol, persis pola kartu
 * beranda Papan yang sudah dipakai untuk fitur yang belum tersedia.
 * `beta` memakai lencana yang sama tetapi tombolnya tetap bisa ditekan: mode
 * sudah bisa dimainkan, hanya belum dianggap final.
 */
function KartuModeTekaTeki({ kunci, ikon, judul, deskripsi, labelTombol, segera, beta, onClick, labelSegera, labelBeta }) {
  return (
    <div
      data-uji={`teka-kartu-${kunci}`}
      className="relative flex h-full flex-col items-center justify-between rounded-[6px] border-2 border-border bg-backgroundBoxBox p-6 text-center shadow-sm"
    >
      {segera || beta ? (
        <span className="absolute right-2.5 top-2.5 rounded bg-backgroundBoxBoxHover px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-foreground">
          {segera ? labelSegera : labelBeta}
        </span>
      ) : null}

      <span className="flex items-center justify-center text-foreground">
        <Ikon nama={ikon} />
      </span>

      <div className="w-full">
        <h3 className="text-base font-medium leading-6 text-foreground">{judul}</h3>
        <p className="mt-1 text-sm leading-5 text-foregroundGrey">{deskripsi}</p>
      </div>

      <button
        type="button"
        onClick={onClick}
        disabled={segera}
        data-uji={`teka-tombol-${kunci}`}
        className={`mt-4 h-[42px] w-full rounded-lg px-4 text-sm font-medium transition-colors ${
          segera
            ? "cursor-not-allowed bg-backgroundBoxBoxHover text-foregroundGrey opacity-60"
            : "cursor-pointer bg-backgroundBoxBoxHighlightedHover font-bold text-black hover:bg-backgroundBoxBoxHighlighted"
        }`}
      >
        {labelTombol}
      </button>
    </div>
  );
}

export default KartuModeTekaTeki;
