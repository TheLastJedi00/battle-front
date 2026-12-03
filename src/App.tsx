import { Leva } from 'leva'
import { useEffect } from 'react'
import { GameCanvas } from './scene/GameCanvas'
import { useAudioStore } from './state/audioStore'
import { useWorldStore } from './state/worldStore'
import { AudioControl } from './ui/AudioControl'
import { DialogueBox } from './ui/DialogueBox'
import { ResultsBoard } from './ui/ResultsBoard'
import { TransitionOverlay } from './ui/TransitionOverlay'

const DEFAULT_MAP_URL = '/maps/battle-frontier/frontier.json'

export default function App() {
  const status = useWorldStore((s) => s.status)
  const map = useWorldStore((s) => s.map)
  const error = useWorldStore((s) => s.error)

  useEffect(() => {
    const mapUrl = import.meta.env.VITE_MAP_URL || DEFAULT_MAP_URL
    void useWorldStore.getState().loadInitial(mapUrl)
    void useAudioStore.getState().bootstrap()

    const handleFirstGesture = () => {
      useAudioStore.getState().unlock()
    }
    window.addEventListener('keydown', handleFirstGesture, { once: true })
    window.addEventListener('pointerdown', handleFirstGesture, { once: true })
    return () => {
      window.removeEventListener('keydown', handleFirstGesture)
      window.removeEventListener('pointerdown', handleFirstGesture)
    }
  }, [])

  if (status === 'error') {
    const isMissingFrontier = error?.includes('404')
    return (
      <div style={{ color: '#fff', padding: 16, fontFamily: 'sans-serif', lineHeight: 1.5 }}>
        <div>Erro ao carregar mapa: {error}</div>
        {isMissingFrontier && (
          <div style={{ marginTop: 8, color: '#9fc5ff' }}>
            Execute <code>npm run map:import</code> no terminal para importar a Battle Frontier do{' '}
            <code>pokeemerald-expansion</code>.
          </div>
        )}
      </div>
    )
  }

  if (status !== 'ready' || !map) {
    return (
      <div style={{ color: '#fff', padding: 16, fontFamily: 'sans-serif' }}>Carregando…</div>
    )
  }

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Leva hidden={!import.meta.env.DEV} />
      <GameCanvas map={map} />
      <AudioControl />
      <DialogueBox />
      <ResultsBoard />
      <TransitionOverlay />
    </div>
  )
}
