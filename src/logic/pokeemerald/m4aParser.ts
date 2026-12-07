import type {
  KeysplitTable,
  M4aMidiEvent,
  M4aVoiceDef,
  ParsedM4aSong,
} from '../../audio/types'

export type RawWavMeta = {
  sampleRate: number
  baseKey: number
  loopStartSample: number
  loopEndSample: number
  looped: boolean
}

export type MidiCfgEntry = {
  voicegroup: string
  volume: number
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1]
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]
  )
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8)
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      ((bytes[offset + 3] << 24) >>> 0)) >>>
    0
  )
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = ''
  for (let i = 0; i < length && offset + i < bytes.length; i++) {
    out += String.fromCharCode(bytes[offset + i])
  }
  return out
}

function readVlq(bytes: Uint8Array, offset: number): { value: number; next: number } {
  let value = 0
  let pos = offset
  for (let i = 0; i < 4 && pos < bytes.length; i++) {
    const byte = bytes[pos++]
    value = (value << 7) | (byte & 0x7f)
    if ((byte & 0x80) === 0) break
  }
  return { value, next: pos }
}

type RawTickEvent =
  | { tick: number; order: number; ch: number; type: 'noteOn'; note: number; vel: number }
  | { tick: number; order: number; ch: number; type: 'noteOff'; note: number }
  | { tick: number; order: number; ch: number; type: 'program'; program: number }
  | { tick: number; order: number; ch: number; type: 'cc'; cc: number; value: number }
  | { tick: number; order: number; ch: number; type: 'pitchBend'; value: number }

type TempoChange = {
  tick: number
  usPerQuarter: number
}

function roundTime(sec: number): number {
  return Math.round(sec * 100000) / 100000
}

export function parseSmfMidi(
  bytes: Uint8Array,
  id: string,
  voicegroup: string,
  masterVolume = 127,
): ParsedM4aSong {
  if (bytes.length < 14 || readAscii(bytes, 0, 4) !== 'MThd') {
    throw new Error(`Invalid SMF MIDI header for "${id}"`)
  }

  const headerLen = readUint32BE(bytes, 4)
  const trackCount = readUint16BE(bytes, 10)
  const division = readUint16BE(bytes, 12)
  const tpqn = division > 0 ? division : 24

  let offset = 8 + headerLen
  const rawEvents: RawTickEvent[] = []
  const tempoChanges: TempoChange[] = []
  let loopStartTick: number | null = null
  let loopEndTick: number | null = null
  let maxTick = 0
  let globalOrder = 0

  for (let trackIdx = 0; trackIdx < trackCount && offset + 8 <= bytes.length; trackIdx++) {
    const tag = readAscii(bytes, offset, 4)
    const chunkLen = readUint32BE(bytes, offset + 4)
    offset += 8
    const trackEnd = Math.min(bytes.length, offset + chunkLen)

    if (tag !== 'MTrk') {
      offset = trackEnd
      continue
    }

    let pos = offset
    let tick = 0
    let runningStatus = 0

    while (pos < trackEnd) {
      const dt = readVlq(bytes, pos)
      tick += dt.value
      pos = dt.next
      if (pos >= trackEnd) break

      if (tick > maxTick) maxTick = tick

      let status = bytes[pos]
      if (status < 0x80) {
        status = runningStatus
      } else {
        pos++
        if (status < 0xf0) {
          runningStatus = status
        }
      }

      if (status === 0xff) {
        // Meta event
        if (pos >= trackEnd) break
        const metaType = bytes[pos++]
        const lenInfo = readVlq(bytes, pos)
        pos = lenInfo.next
        const dataEnd = Math.min(trackEnd, pos + lenInfo.value)

        if (metaType === 0x51 && lenInfo.value === 3 && pos + 3 <= trackEnd) {
          const usPerQuarter = (bytes[pos] << 16) | (bytes[pos + 1] << 8) | bytes[pos + 2]
          tempoChanges.push({ tick, usPerQuarter })
        } else if (metaType === 0x01 || metaType === 0x06 || metaType === 0x07) {
          const text = readAscii(bytes, pos, dataEnd - pos).trim()
          if (text === '[' && (loopStartTick === null || tick < loopStartTick)) {
            loopStartTick = tick
          } else if (text === ']' && (loopEndTick === null || tick > loopEndTick)) {
            loopEndTick = tick
          }
        }
        pos = dataEnd
        continue
      }

      if (status === 0xf0 || status === 0xf7) {
        // SysEx
        const lenInfo = readVlq(bytes, pos)
        pos = Math.min(trackEnd, lenInfo.next + lenInfo.value)
        continue
      }

      const cmd = status & 0xf0
      // In mid2agb / pokeemerald, each MIDI track is an independent GBA track/channel
      const ch = trackCount > 1 ? trackIdx : status & 0x0f

      if (cmd === 0x80 && pos + 2 <= trackEnd) {
        const note = bytes[pos++] & 0x7f
        pos++ // release vel
        rawEvents.push({ tick, order: globalOrder++, ch, type: 'noteOff', note })
      } else if (cmd === 0x90 && pos + 2 <= trackEnd) {
        const note = bytes[pos++] & 0x7f
        const vel = bytes[pos++] & 0x7f
        if (vel === 0) {
          rawEvents.push({ tick, order: globalOrder++, ch, type: 'noteOff', note })
        } else {
          rawEvents.push({ tick, order: globalOrder++, ch, type: 'noteOn', note, vel })
        }
      } else if (cmd === 0xa0 && pos + 2 <= trackEnd) {
        pos += 2 // poly aftertouch (ignored)
      } else if (cmd === 0xb0 && pos + 2 <= trackEnd) {
        const cc = bytes[pos++] & 0x7f
        const value = bytes[pos++] & 0x7f
        // Keep volume (7), pan (10), expression (11), RPN/pitch-bend-range (100,101,6,20)
        if (
          cc === 7 ||
          cc === 10 ||
          cc === 11 ||
          cc === 20 ||
          cc === 6 ||
          cc === 100 ||
          cc === 101 ||
          cc === 123
        ) {
          rawEvents.push({ tick, order: globalOrder++, ch, type: 'cc', cc, value })
        }
      } else if (cmd === 0xc0 && pos + 1 <= trackEnd) {
        const program = bytes[pos++] & 0x7f
        rawEvents.push({ tick, order: globalOrder++, ch, type: 'program', program })
      } else if (cmd === 0xd0 && pos + 1 <= trackEnd) {
        pos += 1 // channel pressure
      } else if (cmd === 0xe0 && pos + 2 <= trackEnd) {
        const lsb = bytes[pos++] & 0x7f
        const msb = bytes[pos++] & 0x7f
        const bend = ((msb << 7) | lsb) - 8192
        rawEvents.push({ tick, order: globalOrder++, ch, type: 'pitchBend', value: bend })
      } else {
        break
      }
    }

    offset = trackEnd
  }

  // Build sorted tempo map for exact tick -> seconds conversion
  tempoChanges.sort((a, b) => a.tick - b.tick)
  const segments: { startTick: number; startSec: number; secPerTick: number }[] = []
  let curTick = 0
  let curSec = 0
  let curUsPerQuarter = 500_000 // 120 BPM default

  segments.push({ startTick: 0, startSec: 0, secPerTick: curUsPerQuarter / 1_000_000 / tpqn })

  for (const tc of tempoChanges) {
    const dt = tc.tick - curTick
    if (dt > 0) {
      curSec += dt * (curUsPerQuarter / 1_000_000 / tpqn)
    }
    curTick = tc.tick
    curUsPerQuarter = tc.usPerQuarter
    const secPerTick = curUsPerQuarter / 1_000_000 / tpqn
    if (segments.length > 0 && segments[segments.length - 1].startTick === curTick) {
      segments[segments.length - 1] = { startTick: curTick, startSec: curSec, secPerTick }
    } else {
      segments.push({ startTick: curTick, startSec: curSec, secPerTick })
    }
  }

  const tickToSec = (t: number): number => {
    let seg = segments[0]
    for (let i = 1; i < segments.length; i++) {
      if (segments[i].startTick <= t) {
        seg = segments[i]
      } else {
        break
      }
    }
    return seg.startSec + (t - seg.startTick) * seg.secPerTick
  }

  // Sort chronologically; preserve program/cc before noteOn on the same tick
  const typePriority: Record<RawTickEvent['type'], number> = {
    program: 0,
    cc: 1,
    pitchBend: 2,
    noteOff: 3,
    noteOn: 4,
  }
  rawEvents.sort(
    (a, b) => a.tick - b.tick || typePriority[a.type] - typePriority[b.type] || a.order - b.order,
  )

  const events: M4aMidiEvent[] = rawEvents.map((ev) => {
    const t = roundTime(tickToSec(ev.tick))
    switch (ev.type) {
      case 'noteOn':
        return { t, ch: ev.ch, type: 'noteOn', note: ev.note, vel: ev.vel }
      case 'noteOff':
        return { t, ch: ev.ch, type: 'noteOff', note: ev.note }
      case 'program':
        return { t, ch: ev.ch, type: 'program', program: ev.program }
      case 'cc':
        return { t, ch: ev.ch, type: 'cc', cc: ev.cc, value: ev.value }
      case 'pitchBend':
        return { t, ch: ev.ch, type: 'pitchBend', value: ev.value }
    }
  })

  const durationSec = roundTime(tickToSec(maxTick))
  const loopStartSec = loopStartTick !== null ? roundTime(tickToSec(loopStartTick)) : 0
  const loopEndSec =
    loopEndTick !== null && loopEndTick > (loopStartTick ?? 0)
      ? roundTime(tickToSec(loopEndTick))
      : durationSec

  return {
    id,
    voicegroup,
    masterVolume,
    durationSec,
    loopStartSec,
    loopEndSec,
    events,
  }
}

export function parseWavMeta(bytes: Uint8Array): RawWavMeta {
  let sampleRate = 13379
  let baseKey = 60
  let loopStartSample = 0
  let loopEndSample = 0
  let looped = false

  if (bytes.length < 12 || readAscii(bytes, 0, 4) !== 'RIFF') {
    return { sampleRate, baseKey, loopStartSample, loopEndSample, looped }
  }

  let off = 12
  while (off + 8 <= bytes.length) {
    const id = readAscii(bytes, off, 4)
    const size = readUint32LE(bytes, off + 4)
    const dataOff = off + 8

    if (id === 'fmt ' && size >= 16 && dataOff + 16 <= bytes.length) {
      sampleRate = readUint32LE(bytes, dataOff + 4)
    } else if (id === 'smpl' && size >= 36 && dataOff + 36 <= bytes.length) {
      baseKey = readUint32LE(bytes, dataOff + 12)
      const numLoops = readUint32LE(bytes, dataOff + 28)
      if (numLoops > 0 && size >= 60 && dataOff + 60 <= bytes.length) {
        loopStartSample = readUint32LE(bytes, dataOff + 36 + 8)
        loopEndSample = readUint32LE(bytes, dataOff + 36 + 12)
        looped = loopEndSample > loopStartSample
      }
    } else if (id === 'agbp' && size >= 4 && dataOff + 4 <= bytes.length) {
      // Optional GBA pitch adjustment chunk (baseKey stays 60 unless smpl overrides)
      readUint16LE(bytes, dataOff)
    }

    off = dataOff + size + (size % 2)
  }

  return { sampleRate, baseKey, loopStartSample, loopEndSample, looped }
}

/**
 * Converts GBA 16-byte packed 4-bit programmable wave PCM (32 nibbles, high nibble first)
 * into 32 normalized float samples in [-1, 1].
 */
export function parseProgrammableWavePcm(bytes: Uint8Array): number[] {
  const samples: number[] = []
  const count = Math.min(16, bytes.length)
  for (let i = 0; i < count; i++) {
    const b = bytes[i]
    const hi = (b >> 4) & 0x0f
    const lo = b & 0x0f
    samples.push(Math.round(((hi / 7.5) - 1) * 10000) / 10000)
    samples.push(Math.round(((lo / 7.5) - 1) * 10000) / 10000)
  }
  return samples
}

export function parseKeysplitTables(source: string): Record<string, KeysplitTable> {
  const tables: Record<string, KeysplitTable> = {}
  let currentName: string | null = null

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.replace(/@.*$/, '').trim()
    if (!line) continue

    const header = /^keysplit\s+([A-Za-z0-9_]+)\s*,\s*(\d+)/.exec(line)
    if (header) {
      currentName = `keysplit_${header[1]}`
      tables[currentName] = { minNote: Number.parseInt(header[2], 10), splits: [] }
      continue
    }

    const split = /^split\s+(\d+)\s*,\s*(\d+)/.exec(line)
    if (split && currentName) {
      tables[currentName].splits.push({
        voiceIndex: Number.parseInt(split[1], 10),
        maxNote: Number.parseInt(split[2], 10),
      })
    }
  }

  return tables
}

function parseIntArg(raw: string, fallback = 0): number {
  const n = Number.parseInt(raw.trim(), 10)
  return Number.isFinite(n) ? n : fallback
}

export type DecodedPcmWav = {
  samples: Float32Array
  sampleRate: number
  channels: number
}

/**
 * Decodes uncompressed 8-bit unsigned or 16-bit signed PCM WAV files directly from
 * raw bytes without browser `decodeAudioData` sample-rate limits (GBA samples go down to 1672 Hz).
 */
export function decodePcmWav(bytes: Uint8Array): DecodedPcmWav | null {
  if (bytes.length < 44 || readAscii(bytes, 0, 4) !== 'RIFF' || readAscii(bytes, 8, 4) !== 'WAVE') {
    return null
  }

  let audioFormat = 1
  let channels = 1
  let sampleRate = 13379
  let bitsPerSample = 8
  let dataStart = -1
  let dataSize = 0

  let off = 12
  while (off + 8 <= bytes.length) {
    const id = readAscii(bytes, off, 4)
    const size = readUint32LE(bytes, off + 4)
    const payload = off + 8

    if (id === 'fmt ' && size >= 16 && payload + 16 <= bytes.length) {
      audioFormat = readUint16LE(bytes, payload)
      channels = readUint16LE(bytes, payload + 2)
      sampleRate = readUint32LE(bytes, payload + 4)
      bitsPerSample = readUint16LE(bytes, payload + 14)
    } else if (id === 'data') {
      dataStart = payload
      dataSize = Math.min(size, bytes.length - payload)
    }

    off = payload + size + (size % 2)
  }

  if (audioFormat !== 1 || dataStart < 0 || dataSize <= 0 || channels < 1) {
    return null
  }

  if (bitsPerSample === 8) {
    const frameCount = Math.floor(dataSize / channels)
    const out = new Float32Array(frameCount)
    for (let i = 0; i < frameCount; i++) {
      let sum = 0
      for (let c = 0; c < channels; c++) {
        sum += (bytes[dataStart + i * channels + c] - 128) / 128
      }
      out[i] = sum / channels
    }
    return { samples: out, sampleRate, channels: 1 }
  }

  if (bitsPerSample === 16) {
    const frameCount = Math.floor(dataSize / (2 * channels))
    const out = new Float32Array(frameCount)
    const view = new DataView(bytes.buffer, bytes.byteOffset + dataStart, dataSize)
    for (let i = 0; i < frameCount; i++) {
      let sum = 0
      for (let c = 0; c < channels; c++) {
        sum += view.getInt16((i * channels + c) * 2, true) / 32768
      }
      out[i] = sum / channels
    }
    return { samples: out, sampleRate, channels: 1 }
  }

  return null
}

export function parseVoicegroupOffsets(source: string): Record<string, number> {
  const offsets: Record<string, number> = {}
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.replace(/@.*$/, '').trim()
    const match = /^voice_group\s+([A-Za-z0-9_]+)\s*,\s*(\d+)/.exec(line)
    if (match) {
      offsets[`voicegroup_${match[1]}`] = Number.parseInt(match[2], 10)
    }
  }
  return offsets
}

export function parseVoicegroupInc(source: string): Record<string, M4aVoiceDef[]> {
  const groups: Record<string, M4aVoiceDef[]> = {}
  let currentName: string | null = null

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.replace(/@.*$/, '').trim()
    if (!line) continue

    const groupMatch = /^voice_group\s+([A-Za-z0-9_]+)/.exec(line)
    if (groupMatch) {
      currentName = `voicegroup_${groupMatch[1]}`
      groups[currentName] = []
      continue
    }

    const labelMatch = /^(voicegroup_[A-Za-z0-9_]+)::?$/.exec(line)
    if (labelMatch) {
      currentName = labelMatch[1]
      groups[currentName] = []
      continue
    }

    if (!currentName) continue

    const cmdMatch = /^(voice_[a-z0-9_]+)\s+(.+)$/.exec(line)
    if (!cmdMatch) continue
    const cmd = cmdMatch[1]
    const args = cmdMatch[2].split(',').map((s) => s.trim())

    if (
      cmd === 'voice_directsound' ||
      cmd === 'voice_directsound_alt' ||
      cmd === 'voice_directsound_no_resample'
    ) {
      groups[currentName].push({
        type: 'directsound',
        baseKey: parseIntArg(args[0], 60),
        pan: parseIntArg(args[1], 0),
        sampleId: args[2] ?? '',
        attack: parseIntArg(args[3], 255),
        decay: parseIntArg(args[4], 0),
        sustain: parseIntArg(args[5], 255),
        release: parseIntArg(args[6], 0),
        fixedPitch: cmd === 'voice_directsound_no_resample',
      })
    } else if (cmd === 'voice_square_1' || cmd === 'voice_square_1_alt') {
      groups[currentName].push({
        type: 'square',
        baseKey: parseIntArg(args[0], 60),
        pan: parseIntArg(args[1], 0),
        sweep: parseIntArg(args[2], 0),
        dutyCycle: parseIntArg(args[3], 2),
        attack: parseIntArg(args[4], 0),
        decay: parseIntArg(args[5], 0),
        sustain: parseIntArg(args[6], 15),
        release: parseIntArg(args[7], 0),
      })
    } else if (cmd === 'voice_square_2' || cmd === 'voice_square_2_alt') {
      groups[currentName].push({
        type: 'square',
        baseKey: parseIntArg(args[0], 60),
        pan: parseIntArg(args[1], 0),
        sweep: 0,
        dutyCycle: parseIntArg(args[2], 2),
        attack: parseIntArg(args[3], 0),
        decay: parseIntArg(args[4], 0),
        sustain: parseIntArg(args[5], 15),
        release: parseIntArg(args[6], 0),
      })
    } else if (cmd === 'voice_programmable_wave' || cmd === 'voice_programmable_wave_alt') {
      groups[currentName].push({
        type: 'wave',
        baseKey: parseIntArg(args[0], 60),
        pan: parseIntArg(args[1], 0),
        waveId: args[2] ?? '',
        attack: parseIntArg(args[3], 0),
        decay: parseIntArg(args[4], 0),
        sustain: parseIntArg(args[5], 15),
        release: parseIntArg(args[6], 0),
      })
    } else if (cmd === 'voice_noise' || cmd === 'voice_noise_alt') {
      groups[currentName].push({
        type: 'noise',
        baseKey: parseIntArg(args[0], 60),
        pan: parseIntArg(args[1], 0),
        period: parseIntArg(args[2], 0),
        attack: parseIntArg(args[3], 0),
        decay: parseIntArg(args[4], 0),
        sustain: parseIntArg(args[5], 15),
        release: parseIntArg(args[6], 0),
      })
    } else if (cmd === 'voice_keysplit') {
      groups[currentName].push({
        type: 'keysplit',
        subGroup: args[0] ?? '',
        table: args[1] ?? '',
      })
    } else if (cmd === 'voice_keysplit_all') {
      groups[currentName].push({
        type: 'drumset',
        subGroup: args[0] ?? '',
      })
    }
  }

  return groups
}

export function parseDirectSoundDataInc(source: string): Record<string, string> {
  const map: Record<string, string> = {}
  let currentLabel: string | null = null

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim()
    const label = /^([A-Za-z0-9_]+)::?$/.exec(line)
    if (label) {
      currentLabel = label[1]
      continue
    }
    const incbin = /^\.incbin\s+"([^"]+)"/.exec(line)
    if (incbin && currentLabel) {
      map[currentLabel] = incbin[1].replace(/\.bin$/, '.wav')
      currentLabel = null
    }
  }

  return map
}

export function parseProgrammableWaveDataInc(source: string): Record<string, string> {
  const map: Record<string, string> = {}
  let currentLabel: string | null = null

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim()
    const label = /^([A-Za-z0-9_]+)::?$/.exec(line)
    if (label) {
      currentLabel = label[1]
      continue
    }
    const incbin = /^\.incbin\s+"([^"]+)"/.exec(line)
    if (incbin && currentLabel) {
      map[currentLabel] = incbin[1]
      currentLabel = null
    }
  }

  return map
}

export function parseMidiCfg(source: string): Record<string, MidiCfgEntry> {
  const map: Record<string, MidiCfgEntry> = {}

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const match = /^([A-Za-z0-9_.-]+\.mid):\s*(.+)$/.exec(line)
    if (!match) continue
    const file = match[1]
    const flags = match[2]
    const gMatch = /-G([A-Za-z0-9_]+)/.exec(flags)
    const vMatch = /-V(\d+)/.exec(flags)
    const rawGroup = gMatch ? gMatch[1] : ''
    const voicegroup = rawGroup.startsWith('_')
      ? `voicegroup${rawGroup}`
      : `voicegroup_${rawGroup}`
    const volume = vMatch ? Number.parseInt(vMatch[1], 10) : 127
    map[file] = { voicegroup, volume }
  }

  return map
}
