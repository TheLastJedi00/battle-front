import { Canvas } from '@react-three/fiber'

export function GameCanvas() {
  return (
    <Canvas shadows gl={{ antialias: false }} dpr={[1, 2]}>
      <ambientLight intensity={0.6} />
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#4f8ef7" />
      </mesh>
    </Canvas>
  )
}
