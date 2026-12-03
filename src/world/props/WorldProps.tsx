import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { PropPlacement } from '../../logic/types'
import { BushesAndHedges3D } from './BushesAndHedges3D'
import { EntranceArches3D } from './EntranceArches3D'
import { Fences3D } from './Fences3D'
import { FlowerBeds3D } from './FlowerBeds3D'
import { sharedWindUniforms } from './propMaterials'
import { RocksAndBoulders3D } from './RocksAndBoulders3D'
import { TreesAndPalms3D } from './TreesAndPalms3D'
import { UrbanFurniture3D } from './UrbanFurniture3D'
import { WavingFlags3D } from './WavingFlags3D'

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

  if (props.length === 0) return null

  return (
    <group name="battle-frontier-props-3d">
      <TreesAndPalms3D
        props={props}
        terrainRelief={terrainRelief}
        normalStrength={normalStrength}
        windUniforms={sharedWindUniforms}
      />
      <BushesAndHedges3D
        props={props}
        terrainRelief={terrainRelief}
        normalStrength={normalStrength}
        windUniforms={sharedWindUniforms}
      />
      <RocksAndBoulders3D
        props={props}
        terrainRelief={terrainRelief}
        normalStrength={normalStrength}
        windUniforms={sharedWindUniforms}
      />
      <FlowerBeds3D
        props={props}
        terrainRelief={terrainRelief}
        normalStrength={normalStrength}
        windUniforms={sharedWindUniforms}
      />
      <WavingFlags3D
        props={props}
        terrainRelief={terrainRelief}
        normalStrength={normalStrength}
        windUniforms={sharedWindUniforms}
      />
      <EntranceArches3D
        props={props}
        terrainRelief={terrainRelief}
        normalStrength={normalStrength}
        windUniforms={sharedWindUniforms}
      />
      <UrbanFurniture3D
        props={props}
        terrainRelief={terrainRelief}
        normalStrength={normalStrength}
        windUniforms={sharedWindUniforms}
      />
      <Fences3D
        props={props}
        terrainRelief={terrainRelief}
        normalStrength={normalStrength}
        windUniforms={sharedWindUniforms}
      />
    </group>
  )
}
