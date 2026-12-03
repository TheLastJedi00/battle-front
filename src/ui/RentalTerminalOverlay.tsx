import { useState } from 'react'
import { useInteractionStore } from '../state/interactionStore'
import { useWorldStore } from '../state/worldStore'

export function RentalTerminalOverlay() {
  const active = useInteractionStore((s) => s.active)
  const mode = useInteractionStore((s) => s.mode)
  const terminal = useInteractionStore((s) => s.rentalTerminal)
  const [picked, setPicked] = useState<string[]>([])

  if (!active || mode !== 'rental-terminal' || !terminal) return null

  const togglePick = (id: string) => {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 3) return prev
      return [...prev, id]
    })
  }

  const handleConfirm = () => {
    const finalIds = picked.length === 3 ? picked : terminal.candidates.slice(0, 3).map((c) => c.id)
    useWorldStore.getState().setFactorySession({ selectedIds: finalIds })
    setPicked([])
    useInteractionStore.getState().confirm()
  }

  return (
    <div
      data-testid="rental-terminal"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(6, 18, 22, 0.78)',
        fontFamily: '"Courier New", Consolas, monospace',
      }}
    >
      <div
        style={{
          width: 'min(760px, calc(100vw - 32px))',
          maxHeight: 'calc(100vh - 48px)',
          overflowY: 'auto',
          background: '#0d262b',
          color: '#e6fffb',
          border: '4px solid #3ce0c6',
          borderRadius: 12,
          padding: '18px 20px',
          boxShadow: '0 14px 40px rgba(0,0,0,0.65)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid #24686f',
            paddingBottom: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: '#63ffe0' }}>{terminal.title}</div>
            <div style={{ fontSize: 12, color: '#a2e4da' }}>
              SELECT 3 RENTAL POKéMON ({picked.length}/3 SELECTED)
            </div>
          </div>
          <button
            type="button"
            data-testid="rental-confirm"
            disabled={picked.length !== 3}
            onClick={handleConfirm}
            style={{
              background: picked.length === 3 ? '#1fb99a' : '#23474a',
              color: '#061a18',
              border: '2px solid #78ffea',
              borderRadius: 6,
              padding: '8px 14px',
              fontFamily: 'inherit',
              fontWeight: 700,
              cursor: picked.length === 3 ? 'pointer' : 'not-allowed',
              opacity: picked.length === 3 ? 1 : 0.65,
            }}
          >
            CONFIRM SQUAD
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 10,
          }}
        >
          {terminal.candidates.map((mon, idx) => {
            const isPicked = picked.includes(mon.id)
            return (
              <button
                key={mon.id}
                type="button"
                data-testid={`rental-card-${idx}`}
                onClick={() => togglePick(mon.id)}
                style={{
                  textAlign: 'left',
                  background: isPicked ? '#195459' : 'rgba(255,255,255,0.05)',
                  border: isPicked ? '2px solid #63ffe0' : '2px solid #285d63',
                  borderRadius: 8,
                  padding: '10px 12px',
                  color: '#e8fffb',
                  fontFamily: 'inherit',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                  <span>
                    {isPicked ? '★ ' : ''}
                    {mon.species}
                  </span>
                  <span style={{ color: '#8fffe8', fontSize: 12 }}>{mon.type}</span>
                </div>
                <div style={{ fontSize: 12, color: '#b4e8e0', margin: '4px 0' }}>
                  ITEM: {mon.heldItem} · NATURE: {mon.nature}
                </div>
                <div style={{ fontSize: 11, color: '#d7f7f2' }}>{mon.moves.join(' · ')}</div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
