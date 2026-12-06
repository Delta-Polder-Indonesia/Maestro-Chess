export function formatPlayerLabel(player, fallbackName) {
  const name = String(player?.name ?? "").trim() || String(fallbackName ?? "");
  const elo = String(player?.elo ?? "").trim();
  return elo && elo !== "NOELO" ? `${name} (${elo})` : name;
}
