import { Environment, Lightformer } from '@react-three/drei'

/**
 * Low-intensity reflection environment built locally from Lightformers (no HDR download):
 * a bright sky panel overhead, a warm sun-side strip and a cool horizon fill. Rendered once
 * (`frames={1}`) into a small cubemap, it only gives glass, the Dome shell and gold metal
 * something to reflect; direct lighting still comes from `Lights.tsx`.
 */
export function SceneEnvironment() {
  return (
    <Environment frames={1} resolution={64} environmentIntensity={0.3}>
      <Lightformer
        form="rect"
        intensity={2.2}
        color="#dfeaff"
        position={[0, 8, 0]}
        rotation-x={Math.PI / 2}
        scale={[20, 20, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.4}
        color="#ffe2b8"
        position={[-8, 4, 6]}
        rotation-y={Math.PI / 3}
        scale={[10, 3, 1]}
      />
      <Lightformer form="ring" intensity={0.8} color="#9fc4ff" position={[0, 1, -10]} scale={8} />
    </Environment>
  )
}
