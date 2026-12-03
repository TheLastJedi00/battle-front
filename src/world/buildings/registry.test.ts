import { describe, expect, it } from 'vitest'
import { BATTLE_FRONTIER_BUILDINGS } from '../../logic/buildingManifest'
import { FallbackBuildingBox } from './FallbackBuildingBox'
import { BUILDING_REGISTRY } from './registry'

describe('BUILDING_REGISTRY', () => {
  it('maps every Battle Frontier building kind to a dedicated 3D component (no fallbacks)', () => {
    const kinds = new Set(BATTLE_FRONTIER_BUILDINGS.map((b) => b.kind))
    for (const kind of kinds) {
      const Component = BUILDING_REGISTRY[kind]
      expect(Component, `missing 3D component for ${kind}`).toBeDefined()
      expect(Component, `${kind} should not use FallbackBuildingBox`).not.toBe(FallbackBuildingBox)
    }
  })
})
