import { Leva } from 'leva'
import { useEffect } from 'react'
import { GameCanvas } from './scene/GameCanvas'
import { useMapStore } from './state/mapStore'

export default function App() {
  const status = useMapStore((s) => s.status)
  const map = useMapStore((s) => s.map)
  const error = useMapStore((s) => s.error)

  useEffect(() => {
    void useMapStore.getState().load('/maps/hub.json')
  }, [])

  if (status === 'error') {
    return (
      <div style={{ color: '#fff', padding: 16, fontFamily: 'sans-serif' }}>
        Erro ao carregar mapa: {error}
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
    </div>
  )
}
