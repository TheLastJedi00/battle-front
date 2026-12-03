import { useState } from 'react'
import { playGbaSfx } from '../audio/gbaSfx'
import { useInteractionStore } from '../state/interactionStore'
import { useWorldStore } from '../state/worldStore'

export function ShopCatalogOverlay() {
  const active = useInteractionStore((s) => s.active)
  const mode = useInteractionStore((s) => s.mode)
  const catalog = useInteractionStore((s) => s.shopCatalog)
  const battlePoints = useWorldStore((s) => s.battlePoints)
  const pokedollars = useWorldStore((s) => s.pokedollars)
  const [feedback, setFeedback] = useState<string | null>(null)

  if (!active || mode !== 'shop-catalog' || !catalog) return null

  const balance = catalog.currency === 'BP' ? battlePoints : pokedollars
  const unitLabel = catalog.currency === 'BP' ? 'BP' : '₽'

  const handleBuy = (name: string, price: number) => {
    if (balance < price) {
      playGbaSfx('cancel')
      setFeedback(`Not enough ${unitLabel} for ${name}!`)
      return
    }
    playGbaSfx('ding-dong')
    if (catalog.currency === 'BP') {
      useWorldStore.getState().spendBattlePoints(price)
    } else {
      useWorldStore.getState().spendPokedollars(price)
    }
    setFeedback(`Obtained ${name} (-${price} ${unitLabel})!`)
  }

  return (
    <div
      data-testid="shop-catalog"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(10, 16, 28, 0.74)',
        fontFamily: '"Courier New", Consolas, monospace',
      }}
    >
      <div
        style={{
          width: 'min(680px, calc(100vw - 32px))',
          maxHeight: 'calc(100vh - 48px)',
          overflowY: 'auto',
          background: '#16253b',
          color: '#f2f7ff',
          border: '4px solid #e4be5c',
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
            borderBottom: '2px solid #35547a',
            paddingBottom: 10,
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: '#ffe078' }}>{catalog.title}</div>
            <div data-testid="shop-balance" style={{ fontSize: 13, color: '#9ee6ff', marginTop: 2 }}>
              BALANCE: {catalog.currency === '₽' ? `₽${balance}` : `${balance} BP`}
            </div>
          </div>
          <button
            type="button"
            data-testid="shop-close"
            onClick={() => {
              setFeedback(null)
              useInteractionStore.getState().cancel()
            }}
            style={{
              background: '#2a4569',
              color: '#fff',
              border: '2px solid #93c4f5',
              borderRadius: 6,
              padding: '6px 12px',
              fontFamily: 'inherit',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            EXIT [ESC]
          </button>
        </div>

        {feedback && (
          <div
            data-testid="shop-feedback"
            style={{
              background: '#0f2f2b',
              border: '1px solid #4be3b8',
              borderRadius: 6,
              padding: '6px 10px',
              marginBottom: 10,
              color: '#b5ffea',
              fontSize: 13,
            }}
          >
            {feedback}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {catalog.items.map((item, idx) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid #335075',
                borderRadius: 8,
                padding: '8px 12px',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{item.name}</div>
                <div style={{ fontSize: 12, color: '#b7cde8' }}>{item.description}</div>
              </div>
              <button
                type="button"
                data-testid={`shop-buy-${idx}`}
                onClick={() => handleBuy(item.name, item.price)}
                style={{
                  flexShrink: 0,
                  background: '#27598a',
                  color: '#ffe88f',
                  border: '2px solid #7fc0ff',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontFamily: 'inherit',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {catalog.currency === '₽' ? `₽${item.price}` : `${item.price} BP`}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
