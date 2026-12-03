import type { ComponentType } from 'react'
import type { BuildingKind } from '../../logic/types'
import { FallbackBuildingBox } from './FallbackBuildingBox'
import type { BuildingModelProps } from './types'

export const BUILDING_REGISTRY: Record<BuildingKind, ComponentType<BuildingModelProps>> = {
  'reception-gate': FallbackBuildingBox,
  'pokemon-center': FallbackBuildingBox,
  'poke-mart': FallbackBuildingBox,
  'battle-tower': FallbackBuildingBox,
  'battle-dome': FallbackBuildingBox,
  'battle-palace': FallbackBuildingBox,
  'battle-arena': FallbackBuildingBox,
  'battle-factory': FallbackBuildingBox,
  'battle-pike': FallbackBuildingBox,
  'battle-pyramid': FallbackBuildingBox,
  'ranking-hall': FallbackBuildingBox,
  'exchange-corner': FallbackBuildingBox,
  'scotts-house': FallbackBuildingBox,
  lounge: FallbackBuildingBox,
  'artisan-cave': FallbackBuildingBox,
}
