import { useInteractionStore } from '../state/interactionStore'

export function ResultsBoard() {
  const mode = useInteractionStore((s) => s.mode)
  const card = useInteractionStore((s) => s.resultsCard)

  if (mode !== 'results' || !card) return null

  return (
    <div
      data-testid="results-board"
      role="dialog"
      aria-label={card.title}
      onClick={() => useInteractionStore.getState().confirm()}
      style={{
        position: 'fixed',
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: 'min(480px, calc(100vw - 32px))',
        zIndex: 65,
        background: 'linear-gradient(180deg, #f8fbff 0%, #e9f1f9 100%)',
        border: '4px solid #2b4963',
        outline: '2px solid #e0ba54',
        outlineOffset: -6,
        borderRadius: 12,
        padding: '20px 24px 18px',
        boxShadow: '0 14px 36px rgba(8, 16, 28, 0.6)',
        fontFamily: '"Courier New", Consolas, monospace',
        color: '#203040',
        cursor: 'pointer',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          fontSize: 18,
          fontWeight: 700,
          color: '#1b3f66',
          borderBottom: '2px solid #9db7ce',
          paddingBottom: 8,
          marginBottom: 12,
          letterSpacing: '0.03em',
        }}
      >
        {card.title}
      </div>
      <div
        style={{
          fontSize: 14,
          fontWeight: 700,
          color: '#b87616',
          marginBottom: 10,
        }}
      >
        {card.modeLabel}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, fontWeight: 700 }}>
        {card.lines.map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      </div>
      <div
        style={{
          marginTop: 16,
          textAlign: 'right',
          fontSize: 11,
          fontWeight: 700,
          color: '#607a91',
        }}
      >
        [E / Space / Esc Fechar]
      </div>
    </div>
  )
}
