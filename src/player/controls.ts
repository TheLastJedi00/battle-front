import type { KeyboardControlsEntry } from '@react-three/drei'
import type { Direction } from '../logic/types'

export type ControlAction = Direction | 'interact' | 'cancel'

export const controlsMap: KeyboardControlsEntry<ControlAction>[] = [
  { name: 'up', keys: ['ArrowUp', 'KeyW'] },
  { name: 'down', keys: ['ArrowDown', 'KeyS'] },
  { name: 'left', keys: ['ArrowLeft', 'KeyA'] },
  { name: 'right', keys: ['ArrowRight', 'KeyD'] },
  { name: 'interact', keys: ['Space', 'Enter', 'KeyE', 'KeyZ'] },
  { name: 'cancel', keys: ['Escape', 'Backspace', 'KeyX'] },
]
