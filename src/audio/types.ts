export type MusicTrackId =
  | 'mus_b_frontier'
  | 'mus_b_tower'
  | 'mus_b_dome'
  | 'mus_b_dome_lobby'
  | 'mus_b_palace'
  | 'mus_b_arena'
  | 'mus_b_factory'
  | 'mus_b_pike'
  | 'mus_b_pyramid'
  | 'mus_b_pyramid_top'
  | 'mus_b_tower_rs'
  | 'mus_lilycove_museum'
  | 'mus_petalburg_woods'
  | 'mus_poke_center'
  | 'mus_poke_mart'

export type MusicTrackMeta = {
  id: MusicTrackId
  title: string
}

export type M4aDirectSoundVoice = {
  type: 'directsound'
  baseKey: number
  pan: number
  sampleId: string
  attack: number
  decay: number
  sustain: number
  release: number
  fixedPitch?: boolean
}

export type M4aSquareVoice = {
  type: 'square'
  baseKey: number
  pan: number
  sweep: number
  dutyCycle: number
  attack: number
  decay: number
  sustain: number
  release: number
}

export type M4aWaveVoice = {
  type: 'wave'
  baseKey: number
  pan: number
  waveId: string
  attack: number
  decay: number
  sustain: number
  release: number
}

export type M4aNoiseVoice = {
  type: 'noise'
  baseKey: number
  pan: number
  period: number
  attack: number
  decay: number
  sustain: number
  release: number
}

export type M4aKeysplitVoice = {
  type: 'keysplit'
  subGroup: string
  table: string
}

export type M4aDrumsetVoice = {
  type: 'drumset'
  subGroup: string
}

export type M4aVoiceDef =
  | M4aDirectSoundVoice
  | M4aSquareVoice
  | M4aWaveVoice
  | M4aNoiseVoice
  | M4aKeysplitVoice
  | M4aDrumsetVoice

export type KeysplitTable = {
  minNote: number
  splits: { voiceIndex: number; maxNote: number }[]
}

export type M4aSampleMeta = {
  url: string
  sampleRate: number
  baseKey: number
  loopStartSample: number
  loopEndSample: number
  looped: boolean
}

export type M4aMidiEvent =
  | { t: number; ch: number; type: 'noteOn'; note: number; vel: number }
  | { t: number; ch: number; type: 'noteOff'; note: number }
  | { t: number; ch: number; type: 'program'; program: number }
  | { t: number; ch: number; type: 'cc'; cc: number; value: number }
  | { t: number; ch: number; type: 'pitchBend'; value: number }

export type ParsedM4aSong = {
  id: string
  voicegroup: string
  masterVolume: number
  durationSec: number
  loopStartSec: number
  loopEndSec: number
  events: M4aMidiEvent[]
}

export type AudioManifest = {
  version: 1
  tracks: MusicTrackMeta[]
  music: Record<MusicTrackId, ParsedM4aSong>
  sfx: Record<string, ParsedM4aSong>
  cries: Record<string, { url: string; sampleRate: number }>
  voicegroups: Record<string, M4aVoiceDef[]>
  voicegroupOffsets?: Record<string, number>
  keysplits: Record<string, KeysplitTable>
  samples: Record<string, M4aSampleMeta>
  waves: Record<string, number[]>
}
