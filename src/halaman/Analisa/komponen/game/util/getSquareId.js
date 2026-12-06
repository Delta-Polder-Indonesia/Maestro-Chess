export function getSquareId(column, row) {
  const columnId = String.fromCharCode(97 + column);
  const rowId = 8 - row;
  return columnId + rowId;
}
