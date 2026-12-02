import type { KeyboardControlsEntry } from '@react-three/drei'
import type { Direction } from '../logic/types'

export const controlsMap: KeyboardControlsEntry<Direction>[] = [
  { name: 'up', keys: ['ArrowUp', 'KeyW'] },
  { name: 'down', keys: ['ArrowDown', 'KeyS'] },
  { name: 'left', keys: ['ArrowLeft', 'KeyA'] },
  { name: 'right', keys: ['ArrowRight', 'KeyD'] },
]
