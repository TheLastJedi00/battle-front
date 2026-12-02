import { useFrame } from '@react-three/fiber'
import {
  Bloom,
  DepthOfField,
  EffectComposer,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing'
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing'
import { useRef } from 'react'
import { useVisualControls } from '../debug/visualControls'
import { playerVisual } from '../player/playerVisual'

export function Effects() {
  const { threshold, intensity, focalLength, bokehScale } = useVisualControls()
  const dofRef = useRef<DepthOfFieldEffect | null>(null)

  useFrame(() => {
    const dof = dofRef.current
    if (dof?.target) {
      dof.target.copy(playerVisual)
    }
  })

  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur luminanceThreshold={threshold} intensity={intensity} />
      <DepthOfField
        ref={dofRef}
        target={[playerVisual.x, playerVisual.y, playerVisual.z]}
        focalLength={focalLength}
        bokehScale={bokehScale}
      />
      <Vignette offset={0.3} darkness={0.6} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
