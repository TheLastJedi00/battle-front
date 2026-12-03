import { describe, expect, it } from 'vitest'
import { POKEEMERALD_DEFAULT_REF, pinnedCloneCommands, resolvePokeemeraldRef } from './ensureRepo'

describe('ensureRepo', () => {
  it('clona fixado em um commit: init + fetch raso do ref + checkout', () => {
    expect(pinnedCloneCommands('https://example.test/repo.git', '/v/repo', 'abc123')).toEqual([
      ['git', ['init', '-q', '/v/repo']],
      ['git', ['-C', '/v/repo', 'remote', 'add', 'origin', 'https://example.test/repo.git']],
      ['git', ['-C', '/v/repo', 'fetch', '-q', '--depth', '1', 'origin', 'abc123']],
      ['git', ['-C', '/v/repo', 'checkout', '-q', 'FETCH_HEAD']],
    ])
  })

  it('usa o commit padrão fixado, sobrescrevível por POKEEMERALD_REF', () => {
    expect(POKEEMERALD_DEFAULT_REF).toMatch(/^[0-9a-f]{40}$/)
    expect(resolvePokeemeraldRef({})).toBe(POKEEMERALD_DEFAULT_REF)
    expect(resolvePokeemeraldRef({ POKEEMERALD_REF: '  master ' })).toBe('master')
  })
})
