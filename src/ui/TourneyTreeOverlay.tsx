import { useState } from 'react'
import { useInteractionStore } from '../state/interactionStore'

export function TourneyTreeOverlay() {
  const active = useInteractionStore((s) => s.active)
  const mode = useInteractionStore((s) => s.mode)
  const tree = useInteractionStore((s) => s.tourneyTree)
  const [selectedSeed, setSelectedSeed] = useState(1)

  if (!active || mode !== 'tourney-tree' || !tree) return null

  const focused = tree.entrants.find((e) => e.seed === selectedSeed) ?? tree.entrants[0]
  const pairs: [typeof focused, typeof focused][] = []
  for (let i = 0; i < tree.entrants.length; i += 2) {
    if (tree.entrants[i] && tree.entrants[i + 1]) {
      pairs.push([tree.entrants[i], tree.entrants[i + 1]])
    }
  }

  return (
    <div
      data-testid="tourney-tree"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(8, 16, 30, 0.72)',
        fontFamily: '"Courier New", Consolas, monospace',
      }}
    >
      <div
        style={{
          width: 'min(740px, calc(100vw - 32px))',
          maxHeight: 'calc(100vh - 48px)',
          overflowY: 'auto',
          background: '#13243e',
          color: '#edf5ff',
          border: '4px solid #63b2ff',
          borderRadius: 12,
          padding: '18px 20px',
          boxShadow: '0 14px 40px rgba(0,0,0,0.6)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #305582',
            paddingBottom: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#ffe078' }}>{tree.title}</div>
            <div style={{ fontSize: 12, color: '#a9c7ea' }}>
              16-TRAINER KNOCKOUT BRACKET — CLICK ANY ENTRANT TO INSPECT SCOUTING REPORT
            </div>
          </div>
          <button
            type="button"
            data-testid="tourney-tree-close"
            onClick={() => useInteractionStore.getState().cancel()}
            style={{
              background: '#2a4a75',
              color: '#fff',
              border: '2px solid #88c7ff',
              borderRadius: 6,
              padding: '6px 12px',
              fontFamily: 'inherit',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            CLOSE [E / ESC]
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 8,
            marginBottom: 14,
          }}
        >
          {pairs.map(([a, b], idx) => (
            <div
              key={`match-${idx}`}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid #355d8f',
                borderRadius: 8,
                padding: '6px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div style={{ fontSize: 11, color: '#8bb8e8' }}>ROUND 1 — MATCH {idx + 1}</div>
              {[a, b].map((e) => (
                <button
                  key={e.seed}
                  type="button"
                  onClick={() => setSelectedSeed(e.seed)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    background: selectedSeed === e.seed ? '#2c61a0' : 'transparent',
                    color: e.seed === 1 ? '#ffe078' : '#f0f7ff',
                    border: 'none',
                    borderRadius: 4,
                    padding: '3px 6px',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                    fontSize: 13,
                    fontWeight: e.seed === 1 || e.name === 'TUCKER' ? 700 : 400,
                    cursor: 'pointer',
                  }}
                >
                  <span>
                    #{e.seed} {e.name}
                  </span>
                  <span style={{ opacity: 0.78 }}>{e.trainerClass}</span>
                </button>
              ))}
            </div>
          ))}
        </div>

        {focused && (
          <div
            style={{
              background: '#0d1a2e',
              border: '2px solid #e4be5c',
              borderRadius: 8,
              padding: '10px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <div>
              <div style={{ color: '#ffe078', fontWeight: 700 }}>
                #{focused.seed} {focused.trainerClass} {focused.name}
              </div>
              <div style={{ fontSize: 13, color: '#cfe4ff' }}>STYLE: {focused.style}</div>
            </div>
            <div style={{ fontSize: 13, color: '#9de0ff', alignSelf: 'center' }}>
              SIGNATURE TEAM: {focused.pokemon.join(' / ')}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
