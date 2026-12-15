import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const OWNER_NAME = "Delta-Polder-Indonesia";
export const OWNER_EMAIL = "anakkostbgusop2@gmail.com";
const OWNER_NOREPLY = "159487648+Delta-Polder-Indonesia@users.noreply.github.com";
const OWNER_IDENTITAS = `${OWNER_NAME} <${OWNER_EMAIL}>`.toLowerCase();
const TRAILER_ATRIBUSI = /^\s*(co-authored-by|signed-off-by|acked-by|reviewed-by|helped-by|reported-by|suggested-by)\s*:/i;
const POLA_AGEN = [
  /\barena-ai-coding-agent\b/i,
  /\barena-agent\b/i,
  /\b298482267\+arena-ai-coding-agent\[bot\]@users\.noreply\.github\.com\b/i,
  /\b297053741\+arena-agent@users\.noreply\.github\.com\b/i,
];
const POLA_METADATA_AGEN = /^\s*(generated-by|agent|x-agent|ai-generated|ai-agent)\s*:/i;

export function masalahIdentitas(commit) {
  const { authorName, authorEmail, committerName, committerEmail, parents, message } = commit;
  const masalah = [];
  // Pengecualian hanya merge otomatis GitHub, bukan commit kerja biasa.
  const mergeGitHub = parents.length > 1
    && [OWNER_NAME, "Bintang Toba"].includes(authorName)
    && [OWNER_EMAIL, OWNER_NOREPLY].includes(authorEmail)
    && committerName === "GitHub" && committerEmail === "noreply@github.com";
  if (!mergeGitHub) {
    if (authorName !== OWNER_NAME || authorEmail !== OWNER_EMAIL) masalah.push("author bukan identitas pemilik");
    if (committerName !== OWNER_NAME || committerEmail !== OWNER_EMAIL) masalah.push("committer bukan identitas pemilik");
  }
  // Trailer atribusi tidak boleh menyelundupkan akun/agen lain ke commit pemilik.
  for (const baris of message.split(/\r?\n/)) {
    const cocokTrailer = baris.match(TRAILER_ATRIBUSI);
    if (cocokTrailer) {
      const nilai = baris.slice(cocokTrailer[0].length).trim().toLowerCase();
      if (nilai !== OWNER_IDENTITAS) masalah.push("footer atribusi bukan identitas pemilik");
    }
    if (POLA_AGEN.some((pola) => pola.test(baris))) {
      masalah.push("pesan commit menyebut identitas agen");
    }
    if (POLA_METADATA_AGEN.test(baris)) {
      masalah.push("metadata agen terdeteksi di pesan commit");
    }
  }
  return masalah;
}

export function rentangEvent(eventName, event, git) {
  if (eventName === "pull_request") {
    const base = event.pull_request?.base?.sha, head = event.pull_request?.head?.sha;
    sahSha(base); sahSha(head);
    return { base: git(["merge-base", base, head]).trim(), head };
  }
  if (eventName === "push") {
    const base = event.before, head = event.after;
    sahSha(base); sahSha(head);
    if (/^0+$/.test(head)) throw new Error("Push penghapusan tidak memiliki head untuk diperiksa.");
    return { base: /^0+$/.test(base) ? null : base, head };
  }
  throw new Error("Event pemeriksaan identitas tidak didukung.");
}
function sahSha(sha) {
  if (typeof sha !== "string" || !/^[a-f0-9]{40,64}$/.test(sha)) throw new Error("SHA event tidak sah.");
}
export function periksaRentang({ base, head }, git) {
  sahSha(head); if (base) sahSha(base);
  const daftar = git(["rev-list", base ? `${base}..${head}` : head]).trim().split(/\s+/).filter(Boolean);
  if (!daftar.length) throw new Error("DITOLAK: rentang commit kosong, pemeriksaan tidak boleh dianggap lulus.");
  const gagal = [];
  for (const sha of daftar) {
    const fields = git(["show", "-s", "--format=%an%x00%ae%x00%cn%x00%ce%x00%P%x00%B", sha]).split("\0");
    const masalah = masalahIdentitas({ authorName: fields[0], authorEmail: fields[1], committerName: fields[2], committerEmail: fields[3], parents: fields[4].split(" ").filter(Boolean), message: fields.slice(5).join("\0") });
    if (masalah.length) gagal.push(`${sha}: ${masalah.join("; ")}`);
  }
  if (gagal.length) throw new Error(`DITOLAK:\n${gagal.join("\n")}`);
  return daftar.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const git = (args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
    const jumlah = periksaRentang(rentangEvent(process.env.GITHUB_EVENT_NAME, event, git), git);
    console.log(`SUKSES: ${jumlah} commit lolos pemeriksaan identitas pemilik dan footer co-author.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
