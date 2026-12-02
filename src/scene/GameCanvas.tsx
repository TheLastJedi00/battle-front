import { Canvas } from '@react-three/fiber'
import type { MapData } from '../logic/types'
import { Ground } from '../world/Ground'
import { WorldObjects } from '../world/WorldObjects'
import { CameraRig } from './CameraRig'
import { Lights } from './Lights'

type GameCanvasProps = {
  map: MapData
}

export function GameCanvas({ map }: GameCanvasProps) {
  return (
    <Canvas shadows gl={{ antialias: false }} dpr={[1, 2]}>
      <Lights map={map} />
      <CameraRig />
      <Ground map={map} />
      <WorldObjects map={map} />
    </Canvas>
  )
}
