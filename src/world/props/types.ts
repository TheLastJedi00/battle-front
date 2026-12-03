import type { PropPlacement } from '../../logic/types'

export type WindUniforms = {
  uTime: { value: number }
  uWindStrength: { value: number }
}

export type PropGroupProps = {
  props: PropPlacement[]
  terrainRelief: number
  normalStrength: number
  windUniforms: WindUniforms
}
