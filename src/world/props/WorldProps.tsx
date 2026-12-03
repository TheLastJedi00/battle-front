import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { PropPlacement } from '../../logic/types'
import { sharedWindUniforms } from './propMaterials'

type WorldPropsProps = {
  props: PropPlacement[]
  terrainRelief: number
  normalStrength: number
  windStrength: number
}

export function WorldProps({
  props,
  terrainRelief,
  normalStrength,
  windStrength,
}: WorldPropsProps) {
  const windRef = useRef(windStrength)

  useEffect(() => {
    windRef.current = windStrength
  }, [windStrength])

  useFrame((_, delta) => {
    sharedWindUniforms.uTime.value += Math.min(delta, 0.05)
    sharedWindUniforms.uWindStrength.value = windRef.current
  })

  if (props.length === 0 || terrainRelief < 0 || normalStrength < 0) return null

  return <group name="battle-frontier-props-3d" />
}
