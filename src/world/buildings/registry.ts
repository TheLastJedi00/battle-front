import type { ComponentType } from 'react'
import type { BuildingKind } from '../../logic/types'
import { BattleArena3D } from './BattleArena3D'
import { BattleDome3D } from './BattleDome3D'
import { BattleFactory3D } from './BattleFactory3D'
import { BattlePalace3D } from './BattlePalace3D'
import { BattlePike3D } from './BattlePike3D'
import { BattlePyramid3D } from './BattlePyramid3D'
import { BattleTower3D } from './BattleTower3D'
import { ExchangeCorner3D, RankingHall3D } from './CivicBuildings3D'
import {
  ArtisanCaveEntrance3D,
  LoungeCottage3D,
  ScottsHouse3D,
} from './LoungesAndCottages3D'
import { PokeMart3D } from './PokeMart3D'
import { PokemonCenter3D } from './PokemonCenter3D'
import { ReceptionGate3D } from './ReceptionGate3D'
import type { BuildingModelProps } from './types'

export const BUILDING_REGISTRY: Record<BuildingKind, ComponentType<BuildingModelProps>> = {
  'reception-gate': ReceptionGate3D,
  'pokemon-center': PokemonCenter3D,
  'poke-mart': PokeMart3D,
  'battle-tower': BattleTower3D,
  'battle-dome': BattleDome3D,
  'battle-palace': BattlePalace3D,
  'battle-arena': BattleArena3D,
  'battle-factory': BattleFactory3D,
  'battle-pike': BattlePike3D,
  'battle-pyramid': BattlePyramid3D,
  'ranking-hall': RankingHall3D,
  'exchange-corner': ExchangeCorner3D,
  'scotts-house': ScottsHouse3D,
  lounge: LoungeCottage3D,
  'artisan-cave': ArtisanCaveEntrance3D,
}
