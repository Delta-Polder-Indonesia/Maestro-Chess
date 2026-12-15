export default function KartuDukungan({ ui }) {
  return (
    <aside aria-label={ui.emailDukungan} className="min-w-0 self-start rounded-[6px] border border-border bg-backgroundBox p-4" data-uji="bantuan-kartu-dukungan">
      <dl className="space-y-5 text-[13px] leading-5">
        <div>
          <dt className="font-semibold text-foreground">{ui.emailDukungan}</dt>
          <dd className="mt-1 break-words text-foregroundGrey"><a href="mailto:bantuan@maestrochess.app" className="underline hover:text-backgroundBoxBoxHighlightedHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-borderHighlighted">bantuan@maestrochess.app</a></dd>
        </div>
        <div>
          <dt className="font-semibold text-foreground">{ui.judulTanggapan}</dt>
          <dd className="mt-1 text-foregroundGrey">{ui.jadwalTanggapan}</dd>
        </div>
        <div>
          <dt className="font-semibold text-foreground">{ui.judulPrivasi}</dt>
          <dd className="mt-1 text-foregroundGrey">{ui.catatanPrivasi}</dd>
        </div>
        <div>
          <dt className="font-semibold text-foreground">{ui.versi}</dt>
          <dd className="mt-1 text-foregroundGrey">v1.0.0 · build 2026.02</dd>
        </div>
      </dl>
    </aside>
  );
}
