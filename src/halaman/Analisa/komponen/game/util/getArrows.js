export function getArrows(arrows, moveNumber, customLine) {
  if (customLine.moveNumber < 0) {
    return arrows[moveNumber];
  }
  return customLine.arrows[customLine.moveNumber];
}
