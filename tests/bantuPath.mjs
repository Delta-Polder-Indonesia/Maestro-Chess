import * as path from "node:path";

/** Path repo untuk assertion/graf, bukan path native untuk operasi filesystem. */
export function relative(from, to, implementasi = path) {
  return implementasi.relative(from, to).split(implementasi.sep).join("/");
}
