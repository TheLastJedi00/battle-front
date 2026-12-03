import { KeyboardControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Perf } from 'r3f-perf'
import { useVisualControls } from '../debug/visualControls'
import type { MapData } from '../logic/types'
import { controlsMap } from '../player/controls'
import { Player } from '../player/Player'
import { Ground } from '../world/Ground'
import { InteractionPrompt } from '../world/InteractionPrompt'
import { InteriorScene } from '../world/interiors/InteriorScene'
import { Npcs } from '../world/Npcs'
import { OverheadLayer } from '../world/OverheadLayer'
import { WorldObjects } from '../world/WorldObjects'
import { CameraRig } from './CameraRig'
import { Effects } from './Effects'
import { Lights } from './Lights'
import { SceneEnvironment } from './SceneEnvironment'
import { Dust } from './particles/Dust'

type GameCanvasProps = {
  map: MapData
}

function SceneFog() {
  const { fogColor, fogDensity } = useVisualControls()
  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fogExp2 attach="fog" args={[fogColor, fogDensity]} />
    </>
  )
}

export function GameCanvas({ map }: GameCanvasProps) {
  const isInterior = map.kind === 'interior'

  return (
    <KeyboardControls map={controlsMap}>
      <Canvas shadows gl={{ antialias: false }} dpr={[1, 2]}>
        {import.meta.env.DEV && <Perf position="top-left" />}
        {isInterior ? (
          <InteriorScene map={map} />
        ) : (
          <>
            <SceneFog />
            <SceneEnvironment />
            <Lights map={map} />
          </>
        )}
        <CameraRig mapId={map.id} isInterior={isInterior} />
        <Ground map={map} />
        <OverheadLayer map={map} />
        {!isInterior && <WorldObjects map={map} />}
        <Npcs map={map} />
        <Player map={map} />
        <InteractionPrompt map={map} />
        {!isInterior && <Dust map={map} />}
        <Effects />
      </Canvas>
    </KeyboardControls>
  )
}
