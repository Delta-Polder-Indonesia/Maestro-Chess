import { createContext, createElement, useCallback, useContext, useMemo, useRef, type ReactNode } from 'react'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { Capacitor } from '@capacitor/core'
import type { SoundSet } from '../modul/sesi/permainan'
import { aturKoleksiPengguna, aturSuaraAktif, aturVolumePengguna, bacaKoleksiPengguna, mainkanSuara, SUARA } from './suara.js'
import { berkasPublik } from './asets.js'

/**
 * Recorded board sounds, one folder per set in public/sounds (see
 * scripts/build-sounds.mjs for sources and licences). Each file is fetched and
 * decoded once, with the mp3 encoder's leading silence trimmed so a move sounds
 * the instant it lands.
 */
export type SoundKind =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promote'
  | 'end'
  | 'win'
  | 'lose'
  | 'draw'
  | 'correct'
  | 'wrong'
  | 'start'
  | 'lowtime'

const KINDS: SoundKind[] = ['move', 'capture', 'check', 'castle', 'promote', 'end', 'win', 'lose', 'draw', 'correct', 'wrong', 'start', 'lowtime']
const NAMA_MAESTRO: Record<SoundKind, string> = {
  move: SUARA.langkahSendiri, capture: SUARA.makan, check: SUARA.skak, castle: SUARA.rokade, promote: SUARA.promosi,
  end: SUARA.selesai, win: SUARA.menang, lose: SUARA.kalah, draw: SUARA.remis, correct: SUARA.tekaTekiBenar,
  wrong: SUARA.tekaTekiSalah, start: SUARA.mulai, lowtime: SUARA.waktuSedikit,
}

/** Satu sinkronisasi idempoten dari ConfigContext ke mesin suara Maestro. */
export function sinkronSuara({ sound, volume, collection }: { sound: boolean; volume: number; collection: SoundSet }) {
  aturSuaraAktif(sound)
  aturVolumePengguna(volume / 100)
  aturKoleksiPengguna(collection)
}

interface SoundScope { boleh: () => boolean; haptics: () => boolean }
const LingkupSuara = createContext<SoundScope | null>(null)

/** Tab tersembunyi tetap hidup, tetapi tidak memutar suara baru atau yang masih menunggu decode. */
export function GameSoundProvider({ aktif, haptics = true, children }: { aktif: boolean; haptics?: boolean; children: ReactNode }) {
  const current = useRef({ aktif, haptics })
  current.current = { aktif, haptics }
  const scope = useMemo(() => ({ boleh: () => current.current.aktif, haptics: () => current.current.haptics }), [])
  return createElement(LingkupSuara.Provider, { value: scope }, children)
}

export function useGameSound() {
  const scope = useContext(LingkupSuara)
  return useCallback((kind: SoundKind) => {
    if (scope && !scope.boleh()) return
    play(kind, { boleh: scope?.boleh, haptics: scope?.haptics() ?? true })
  }, [scope])
}

let ctx: AudioContext | null = null
const buffers = new Map<string, Promise<AudioBuffer | null>>()

function audio(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext()
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function trimLeadingSilence(a: AudioContext, buf: AudioBuffer): AudioBuffer {
  const data = buf.getChannelData(0)
  let start = 0
  while (start < data.length && Math.abs(data[start]) < 0.003) start++
  start = Math.max(0, start - Math.floor(buf.sampleRate * 0.002))
  if (start < buf.sampleRate * 0.003 || start >= data.length) return buf
  const out = a.createBuffer(buf.numberOfChannels, buf.length - start, buf.sampleRate)
  for (let ch = 0; ch < buf.numberOfChannels; ch++) out.copyToChannel(buf.getChannelData(ch).subarray(start), ch)
  return out
}

/**
 * Nama berkas cadangan bila koleksi terpusat tidak memakai pola 13-kind
 * open-chess: "Move/Capture/Check/Castles" (koleksi lisp/robot/woodland —
 * lihat lib/suara.js Maestro) dan nama standard Maestro (move-self/move-check).
 */
const NAMA_CADANGAN: Partial<Record<SoundKind, string[]>> = {
  move: ['Move', 'move-self'],
  capture: ['Capture'],
  check: ['Check', 'move-check'],
  castle: ['Castles', 'move'],
  promote: ['Move'],
}

async function ambilBerkas(a: AudioContext, set: SoundSet, nama: string): Promise<AudioBuffer | null> {
  try {
    const r = await fetch(berkasPublik(`sounds/${set}/${nama}.mp3`))
    if (!r.ok) return null
    const bytes = await r.arrayBuffer()
    const buf = await a.decodeAudioData(bytes)
    return trimLeadingSilence(a, buf)
  } catch {
    return null
  }
}

async function muatPenuh(a: AudioContext, set: SoundSet, kind: SoundKind): Promise<AudioBuffer | null> {
  for (const nama of [kind, ...(NAMA_CADANGAN[kind] ?? [])]) {
    const buf = await ambilBerkas(a, set, nama)
    if (buf) return buf
  }
  return null
}

function load(set: SoundSet, kind: SoundKind): Promise<AudioBuffer | null> {
  const key = `${set}/${kind}`
  let p = buffers.get(key)
  if (!p) {
    const a = audio()
    p = !a
      ? Promise.resolve(null)
      : muatPenuh(a, set, kind).then((buf) => {
          // a chunk that fails to load (offline) leaves the cache clear for a retry
          if (!buf) buffers.delete(key)
          return buf
        })
    buffers.set(key, p)
  }
  return p
}

/** The shared audio context and a decoded sound of the chosen set, for mixing into a recording. */
export function soundContext(): AudioContext | null {
  return audio()
}
export function soundBuffer(kind: SoundKind, set: SoundSet = bacaKoleksiPengguna()): Promise<AudioBuffer | null> {
  return load(set, kind)
}

/** The sound of a move read from its SAN alone (for moves replayed without flags). */
export function sanSound(san: string): SoundKind {
  if (/[+#]/.test(san)) return 'check'
  if (san.includes('=')) return 'promote'
  if (san.startsWith('O-O')) return 'castle'
  if (san.includes('x')) return 'capture'
  return 'move'
}

/** Fetches and decodes a whole set ahead of time. */
export function preloadSounds(set: SoundSet = bacaKoleksiPengguna()) {
  for (const k of KINDS) void load(set, k)
}

export function play(kind: SoundKind, { boleh, haptics = true }: { boleh?: () => boolean; haptics?: boolean } = {}) {
  if (boleh && !boleh()) return
  if (haptics && Capacitor.isNativePlatform() && (kind === 'move' || kind === 'capture' || kind === 'check' || kind === 'castle')) {
    void Haptics.impact({ style: kind === 'move' ? ImpactStyle.Light : ImpactStyle.Medium })
  }
  mainkanSuara(NAMA_MAESTRO[kind], { boleh })
}

/** Picks the right sound for a chess.js move: its SAN marks checks, promotions, castling and captures. */
export function playMoveSound(m: { san: string }, options?: { boleh?: () => boolean; haptics?: boolean }) {
  play(sanSound(m.san), options)
}
