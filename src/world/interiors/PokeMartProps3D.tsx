export function PokeMartProps3D() {
  return (
    <group>
      {/* Blue Poké Mart L-shaped counter around Clerk at (1, 3) */}
      <group position={[2.5, 0, 3.25]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.8, 0.84, 2.5]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.88, 0]}>
          <boxGeometry args={[0.88, 0.14, 2.6]} />
          <meshStandardMaterial color="#2563eb" roughness={0.42} />
        </mesh>
      </group>
      <group position={[1.35, 0, 4.5]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.84, 0.8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.88, 0]}>
          <boxGeometry args={[2.4, 0.14, 0.88]} />
          <meshStandardMaterial color="#2563eb" roughness={0.42} />
        </mesh>
      </group>

      {/* Center aisle merchandise gondola at (6..7, 4..6) */}
      <group position={[7.0, 0, 5.5]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 1.3, 2.65]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
        </mesh>
        {/* Colorful product strips (Potions, Balls, Vitamins) */}
        {[
          { y: 0.95, color: '#ef4444' },
          { y: 0.62, color: '#3b82f6' },
          { y: 0.3, color: '#eab308' },
        ].map((row, idx) => (
          <mesh key={idx} position={[0, row.y, 0]}>
            <boxGeometry args={[1.72, 0.16, 2.42]} />
            <meshStandardMaterial color={row.color} roughness={0.45} />
          </mesh>
        ))}
      </group>

      {/* East wall display shelves at (10, 3..6) */}
      <group position={[10.5, 0, 5.0]}>
        <mesh position={[0, 0.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.8, 1.6, 3.6]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
        </mesh>
        <mesh position={[-0.42, 1.05, 0]}>
          <boxGeometry args={[0.08, 0.22, 3.2]} />
          <meshStandardMaterial color="#22c55e" roughness={0.45} />
        </mesh>
        <mesh position={[-0.42, 0.65, 0]}>
          <boxGeometry args={[0.08, 0.22, 3.2]} />
          <meshStandardMaterial color="#f97316" roughness={0.45} />
        </mesh>
      </group>
    </group>
  )
}
