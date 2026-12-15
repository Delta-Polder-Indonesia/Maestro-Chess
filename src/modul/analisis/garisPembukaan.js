import { berkasPublik } from "../../lib/asets.js";

let janji;
/** Buku garis lokal yang sama untuk Database dan Repertoar; galat dapat dicoba ulang. */
export function muatGarisPembukaan() {
  if (!janji) janji = fetch(berkasPublik("data/buku-pembukaan.json"))
    .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then((data) => { if (!Array.isArray(data)) throw new Error("invalidBook"); return data; })
    .catch((error) => { janji = null; throw error; });
  return janji;
}
