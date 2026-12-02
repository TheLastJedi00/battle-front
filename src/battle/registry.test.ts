import { afterEach, describe, expect, it, vi } from 'vitest'
import { createBattleEngine } from './registry'

describe('battle engine registry', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('cria o motor fake e o motor pkmn explicitamente', async () => {
    const fake = await createBattleEngine('fake')
    expect(fake.engine).toBeDefined()
    expect(fake.dex.get('placeholder-a')).toBeDefined()
    await fake.engine.dispose()

    const pkmn = await createBattleEngine('pkmn')
    expect(pkmn.engine).toBeDefined()
    expect(pkmn.dex.get('pikachu')).toBeDefined()
    await pkmn.engine.dispose()
  })

  it('rejeita nome desconhecido listando os nomes válidos', async () => {
    await expect(createBattleEngine('desconhecido')).rejects.toThrow(/fake.*pkmn|pkmn.*fake/)
  })

  it('usa VITE_BATTLE_ENGINE quando sem argumento e cai em pkmn como padrão', async () => {
    vi.stubEnv('VITE_BATTLE_ENGINE', 'fake')
    const fromEnv = await createBattleEngine()
    expect(fromEnv.dex.get('placeholder-a')).toBeDefined()
    await fromEnv.engine.dispose()

    vi.stubEnv('VITE_BATTLE_ENGINE', '')
    const fallback = await createBattleEngine()
    expect(fallback.dex.get('pikachu')).toBeDefined()
    await fallback.engine.dispose()
  })
})
