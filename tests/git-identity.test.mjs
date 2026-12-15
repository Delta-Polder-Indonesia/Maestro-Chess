import test from "node:test";
import assert from "node:assert/strict";
import { masalahIdentitas, rentangEvent, periksaRentang, OWNER_NAME, OWNER_EMAIL } from "../scripts/verify-git-identity.mjs";
const base = "a".repeat(40), head = "b".repeat(40), ancestor = "c".repeat(40);
const bersih = { authorName: OWNER_NAME, authorEmail: OWNER_EMAIL, committerName: OWNER_NAME, committerEmail: OWNER_EMAIL, parents: [base], message: "Perbarui fitur" };
test("identitas pemilik lulus; author, committer dan co-author yang salah ditolak", () => {
  assert.deepEqual(masalahIdentitas(bersih), []);
  for (const field of ["authorName", "authorEmail", "committerName", "committerEmail"]) {
    assert.ok(masalahIdentitas({ ...bersih, [field]: "bukan-pemilik" }).length);
  }
  assert.ok(masalahIdentitas({ ...bersih, message: "Fitur\n\nCo-authored-by: arena-ai-coding-agent[bot] <bot@example.invalid>" }).length);
  assert.ok(masalahIdentitas({ ...bersih, message: "Fitur\r\n  CO-AUTHORED-BY: Akun lain <lain@example.invalid>" }).length);
  assert.ok(masalahIdentitas({ ...bersih, message: "Fitur\n\nSigned-off-by: arena-ai-coding-agent[bot] <bot@example.invalid>" }).length);
});
test("merge otomatis GitHub yang sah dikecualikan, bukan commit kerja atau merge dengan footer bot", () => {
  const merge = { ...bersih, authorEmail: "159487648+Delta-Polder-Indonesia@users.noreply.github.com", committerName: "GitHub", committerEmail: "noreply@github.com", parents: [base, head] };
  assert.deepEqual(masalahIdentitas(merge), []);
  assert.ok(masalahIdentitas({ ...merge, parents: [base] }).length);
  assert.ok(masalahIdentitas({ ...merge, authorEmail: "lain@example.invalid" }).length);
  assert.ok(masalahIdentitas({ ...merge, message: "Co-authored-by: bot <bot@example.invalid>" }).length);
});
test("PR memeriksa head PR sejak merge-base, bukan commit merge sintetis checkout", () => {
  const range = rentangEvent("pull_request", { pull_request: { base: { sha: base }, head: { sha: head } } }, args => {
    assert.deepEqual(args, ["merge-base", base, head]); return ancestor;
  });
  assert.deepEqual(range, { base: ancestor, head });
});
test("push memakai before..after walau checkout sama dengan origin/main; push pertama memeriksa seluruh riwayat", () => {
  assert.deepEqual(rentangEvent("push", { before: base, after: head }), { base, head });
  assert.deepEqual(rentangEvent("push", { before: "0".repeat(40), after: head }), { base: null, head });
  assert.throws(() => rentangEvent("push", { before: "--all", after: head }), /SHA/);
});
test("pemeriksaan menolak rentang kosong dan benar-benar memeriksa footer setiap commit", () => {
  assert.throws(() => periksaRentang({ base, head }, () => ""), /rentang commit kosong/);
  let message = "Bersih";
  const git = args => args[0] === "rev-list" ? head : [OWNER_NAME, OWNER_EMAIL, OWNER_NAME, OWNER_EMAIL, base, message].join("\0");
  assert.equal(periksaRentang({ base, head }, git), 1);
  message = "Co-authored-by: arena-ai-coding-agent[bot] <bot@example.invalid>";
  assert.throws(() => periksaRentang({ base, head }, git), /footer/);
  message = "Generated-by: arena-agent";
  assert.throws(() => periksaRentang({ base, head }, git), /metadata agen/);
});
