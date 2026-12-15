export default function PeringkatKuis({ daftar, ui }) {
  return <aside className="min-w-0 rounded-[6px] border border-border bg-backgroundBox p-4">
    <h2 className="mb-3 text-sm font-bold text-foreground">{ui.peringkat}</h2>
    {daftar.length ? <ol className="space-y-2 text-[13px]">{daftar.map((p) => <li key={p.nama} className="flex items-start justify-between gap-3"><span className="min-w-0 break-words text-foreground">{p.nama}</span><span className="shrink-0 text-foregroundGrey">{p.benar} / {p.total}</span></li>)}</ol> : <p className="text-[13px] text-foregroundGrey">{ui.kosong}</p>}
  </aside>;
}
