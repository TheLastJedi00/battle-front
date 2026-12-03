import { useEffect } from 'react'
import { useInteractionStore } from '../state/interactionStore'

export function DialogueBox() {
  const active = useInteractionStore((s) => s.active)
  const mode = useInteractionStore((s) => s.mode)
  const pages = useInteractionStore((s) => s.pages)
  const pageIndex = useInteractionStore((s) => s.pageIndex)
  const revealedChars = useInteractionStore((s) => s.revealedChars)
  const pageComplete = useInteractionStore((s) => s.pageComplete)
  const choices = useInteractionStore((s) => s.choices)
  const selectedChoice = useInteractionStore((s) => s.selectedChoice)
  const soundEnabled = useInteractionStore((s) => s.soundEnabled)

  useEffect(() => {
    if (mode !== 'message' || pageComplete) return
    let rafId = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(100, now - last)
      last = now
      useInteractionStore.getState().tickTypewriter(dt)
      const cur = useInteractionStore.getState()
      if (cur.mode === 'message' && !cur.pageComplete) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [mode, pageComplete, pageIndex])

  const currentLines = pages[pageIndex] ?? []
  const fullText = currentLines.join('\n')
  const visibleText =
    mode === 'choice' || pageComplete
      ? fullText
      : fullText.slice(0, Math.floor(revealedChars))
  const renderedLines = visibleText.split('\n')

  const showDialogueBox = active && (mode === 'message' || mode === 'choice') && fullText.length > 0

  return (
    <>
      <style>{`
        @keyframes gba-bounce {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(4px); }
        }
      `}</style>

      {/* Discrete GBA audio toggle (bottom-left, clear of Perf top-left and Leva right) */}
      <button
        type="button"
        data-testid="sound-toggle"
        aria-label={soundEnabled ? 'Mute GBA sound effects' : 'Unmute GBA sound effects'}
        title={soundEnabled ? 'Som GBA: Ligado (clique para silenciar)' : 'Som GBA: Mudo (clique para ativar)'}
        onClick={() => useInteractionStore.getState().toggleSound()}
        style={{
          position: 'fixed',
          bottom: 16,
          left: 16,
          zIndex: 60,
          background: 'rgba(20, 34, 48, 0.82)',
          color: '#f5f8fc',
          border: '2px solid #7fa0bc',
          borderRadius: 8,
          padding: '6px 10px',
          fontFamily: '"Courier New", Consolas, monospace',
          fontSize: 13,
          fontWeight: 700,
          cursor: 'pointer',
          boxShadow: '0 3px 10px rgba(0, 0, 0, 0.35)',
          userSelect: 'none',
        }}
      >
        {soundEnabled ? 'SFX ON' : 'SFX OFF'}
      </button>

      {showDialogueBox && (
        <div
          style={{
            position: 'fixed',
            left: '50%',
            bottom: 24,
            transform: 'translateX(-50%)',
            width: 'min(660px, calc(100vw - 32px))',
            zIndex: 50,
            pointerEvents: 'auto',
            userSelect: 'none',
          }}
        >
          {/* Choice menu floating above right edge of dialogue box */}
          {mode === 'choice' && choices.length > 0 && (
            <div
              data-testid="dialogue-choices"
              style={{
                marginLeft: 'auto',
                marginBottom: 10,
                width: 'fit-content',
                minWidth: 210,
                background: '#fbfcf7',
                border: '4px solid #2b4963',
                outline: '2px solid #9db7ce',
                outlineOffset: -6,
                borderRadius: 10,
                padding: '10px 14px',
                boxShadow: '0 8px 24px rgba(10, 20, 32, 0.45)',
                fontFamily: '"Courier New", Consolas, monospace',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {choices.map((label, idx) => {
                const isSelected = idx === selectedChoice
                return (
                  <button
                    key={label}
                    type="button"
                    data-testid={`dialogue-choice-${idx}`}
                    onMouseEnter={() => {
                      if (idx !== useInteractionStore.getState().selectedChoice) {
                        useInteractionStore.setState({ selectedChoice: idx })
                      }
                    }}
                    onClick={() => useInteractionStore.getState().selectChoiceIndex(idx)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      background: isSelected ? 'rgba(43, 73, 99, 0.1)' : 'transparent',
                      border: 'none',
                      borderRadius: 4,
                      padding: '4px 6px',
                      textAlign: 'left',
                      color: '#22303c',
                      fontFamily: 'inherit',
                      fontSize: 17,
                      fontWeight: 700,
                      letterSpacing: '0.02em',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        color: '#d9483b',
                        width: 14,
                        display: 'inline-block',
                        visibility: isSelected ? 'visible' : 'hidden',
                      }}
                    >
                      ▶
                    </span>
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Main Pokémon Emerald HD-2D dialogue frame */}
          <div
            data-testid="dialogue-box"
            role="dialog"
            aria-live="polite"
            onClick={() => {
              if (mode === 'message') {
                useInteractionStore.getState().confirm()
              }
            }}
            style={{
              position: 'relative',
              minHeight: 112,
              background: 'linear-gradient(180deg, #ffffff 0%, #f4f7f2 100%)',
              border: '4px solid #2b4963',
              outline: '2px solid #9db7ce',
              outlineOffset: -6,
              borderRadius: 12,
              padding: '18px 26px 22px',
              boxShadow: '0 10px 28px rgba(10, 20, 32, 0.5)',
              cursor: mode === 'message' ? 'pointer' : 'default',
              fontFamily: '"Courier New", Consolas, monospace',
            }}
          >
            <div
              data-testid="dialogue-text"
              style={{
                color: '#22303c',
                fontSize: 20,
                lineHeight: 1.5,
                fontWeight: 700,
                letterSpacing: '0.015em',
                textShadow: '1px 1px 0 rgba(180, 194, 206, 0.65)',
                minHeight: 60,
                whiteSpace: 'pre-wrap',
              }}
            >
              {renderedLines.map((line, i) => (
                <div key={i}>{line || '\u00a0'}</div>
              ))}
            </div>

            {mode === 'message' && pageComplete && (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  right: 18,
                  bottom: 12,
                  color: '#d9483b',
                  fontSize: 16,
                  animation: 'gba-bounce 0.7s infinite ease-in-out',
                }}
              >
                ▼
              </span>
            )}

            <span
              style={{
                position: 'absolute',
                left: 24,
                bottom: 5,
                fontSize: 11,
                fontWeight: 700,
                color: '#6b8296',
                letterSpacing: '0.04em',
              }}
            >
              {mode === 'choice'
                ? '↑↓ Selecionar • E / Space / Enter Confirmar • Esc Cancelar'
                : 'E / Space / Enter'}
            </span>
          </div>
        </div>
      )}
    </>
  )
}
