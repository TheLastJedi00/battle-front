import type { MusicTrackId } from '../audio/types'
import { useAudioStore } from '../state/audioStore'

export function AudioControl() {
  const muted = useAudioStore((s) => s.muted)
  const unlocked = useAudioStore((s) => s.unlocked)
  const currentTrack = useAudioStore((s) => s.currentTrack)
  const tracks = useAudioStore((s) => s.tracks)

  return (
    <div
      data-testid="audio-control"
      style={{
        position: 'fixed',
        bottom: 16,
        left: 16,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        background: 'rgba(20, 34, 48, 0.88)',
        border: '2px solid #7fa0bc',
        borderRadius: 10,
        padding: '6px 10px',
        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.4)',
        fontFamily: '"Courier New", Consolas, monospace',
        userSelect: 'none',
      }}
    >
      <button
        type="button"
        data-testid="sound-toggle"
        aria-label={muted ? 'Unmute GBA audio' : 'Mute GBA audio'}
        title={muted ? 'Áudio GBA: Mudo (clique para ativar)' : 'Áudio GBA: Ligado (clique para silenciar)'}
        onClick={() => useAudioStore.getState().toggleMuted()}
        style={{
          background: muted ? 'rgba(130, 50, 50, 0.45)' : 'rgba(56, 128, 112, 0.55)',
          color: '#f5f8fc',
          border: '1px solid #9db7ce',
          borderRadius: 6,
          padding: '4px 8px',
          fontFamily: 'inherit',
          fontSize: 12,
          fontWeight: 700,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        {muted ? 'AUDIO OFF' : 'AUDIO ON'}
      </button>

      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          color: '#cfe0ef',
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        <span aria-hidden="true" style={{ color: '#f2d06b' }}>
          ♪
        </span>
        <select
          data-testid="music-select"
          aria-label="Battle Frontier music track"
          value={currentTrack}
          onChange={(e) => {
            useAudioStore.getState().setTrack(e.target.value as MusicTrackId)
            // Blur select so arrow keys return immediately to player movement
            e.currentTarget.blur()
          }}
          style={{
            background: '#162738',
            color: '#f5f8fc',
            border: '1px solid #6b8fae',
            borderRadius: 6,
            padding: '3px 6px',
            fontFamily: 'inherit',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {tracks.map((track) => (
            <option key={track.id} value={track.id}>
              {track.title}
            </option>
          ))}
        </select>
      </label>

      {!unlocked && !muted && (
        <span
          style={{
            fontSize: 10,
            color: '#9db7ce',
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
          }}
        >
          (clique ou tecla)
        </span>
      )}
    </div>
  )
}
