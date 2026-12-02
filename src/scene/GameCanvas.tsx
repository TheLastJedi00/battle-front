import { KeyboardControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Perf } from 'r3f-perf'
import type { MapData } from '../logic/types'
import { controlsMap } from '../player/controls'
import { Player } from '../player/Player'
import { Ground } from '../world/Ground'
import { WorldObjects } from '../world/WorldObjects'
import { CameraRig } from './CameraRig'
import { Lights } from './Lights'

type GameCanvasProps = {
  map: MapData
}

export function GameCanvas({ map }: GameCanvasProps) {
  return (
    <KeyboardControls map={controlsMap}>
      <Canvas shadows gl={{ antialias: false }} dpr={[1, 2]}>
        {import.meta.env.DEV && <Perf position="top-left" />}
        <Lights map={map} />
        <CameraRig />
        <Ground map={map} />
        <WorldObjects map={map} />
        <Player map={map} />
      </Canvas>
    </KeyboardControls>
  )
}
