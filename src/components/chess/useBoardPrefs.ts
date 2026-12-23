import { useGameBoardPrefs } from '../../modul/sesi/permainan'

/** The settings every game board follows; the Sesi context also honours reduced motion. */
export function useBoardPrefs() {
  return useGameBoardPrefs()
}
