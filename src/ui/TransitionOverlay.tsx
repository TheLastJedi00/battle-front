import { useWorldStore } from '../state/worldStore'

export function TransitionOverlay() {
  const phase = useWorldStore((s) => s.transitionPhase)
  const opacity = phase === 'fading-out' ? 1 : 0

  return (
    <div
      data-testid="transition-overlay"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        backgroundColor: '#05080f',
        opacity,
        pointerEvents: phase === 'idle' ? 'none' : 'auto',
        transition: 'opacity 180ms ease-in-out',
      }}
    />
  )
}
