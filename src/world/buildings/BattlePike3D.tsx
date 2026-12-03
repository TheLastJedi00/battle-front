import { useMemo } from 'react'
import { getBuildingSurfaceTextures, normalScaleVec } from './buildingMaterials'
import type { BuildingModelProps } from './types'

/**
 * Battle Pike — Hoenn's most iconic landmark at (42, 27):
 * Giant sculpted low-poly Seviper head & coiled body faithful to Pokemon Emerald:
 * Charcoal-slate scaled snake body with bright yellow hexagonal spine plates & side spikes,
 * purple-magenta cheek scar, fierce glowing crimson-orange eyes under V-brows,
 * wide-open crimson ridged mouth with cavernous throat entrance and twin hanging fangs.
 */
export function BattlePike3D({ building, normalStrength }: BuildingModelProps) {
  const { palette } = building

  const scaleTex = useMemo(
    () =>
      getBuildingSurfaceTextures(
        'scales',
        { ...palette, roof: '#5d6278', roofLight: '#7b819c', roofDark: '#3c4052', dark: '#222533' },
        true,
        4,
        4,
      ),
    [palette],
  )
  const nScale = useMemo(() => normalScaleVec(normalStrength), [normalStrength])

  const bodyGray = '#5a5f75'
  const yellow = '#f5d238'
  const purpleScar = '#a859ad'
  const mouthRed = '#cf3846'
  const palatePink = '#eb6e5b'
  const fangColor = '#f7bc68'
  const throatDark = '#181a2b'

  return (
    <group>
      {/* Back coiled snake body segments arching up toward the head */}
      <mesh position={[0, 1.35, -2.05]} scale={[1.05, 0.92, 1.15]} castShadow receiveShadow>
        <sphereGeometry args={[2.1, 14, 10]} />
        <meshStandardMaterial
          map={scaleTex.map}
          normalMap={scaleTex.normalMap}
          normalScale={nScale}
          roughness={0.62}
        />
      </mesh>
      <mesh position={[0, 1.65, -0.55]} scale={[1.12, 1.0, 1.15]} castShadow receiveShadow>
        <sphereGeometry args={[2.25, 16, 12]} />
        <meshStandardMaterial
          map={scaleTex.map}
          normalMap={scaleTex.normalMap}
          normalScale={nScale}
          roughness={0.6}
        />
      </mesh>

      {/* Main Seviper Cranium / Snout Hood (positioned behind mouth so eyes & palate read clearly) */}
      <mesh position={[0, 1.88, 0.55]} scale={[1.05, 0.96, 1.05]} castShadow receiveShadow>
        <sphereGeometry args={[2.12, 16, 12]} />
        <meshStandardMaterial
          map={scaleTex.map}
          normalMap={scaleTex.normalMap}
          normalScale={nScale}
          roughness={0.58}
        />
      </mesh>

      {/* 3 Iconic Bright-Yellow Hexagonal Spine Scales along Seviper's back & crown */}
      {[
        { z: -2.45, y: 3.25, s: 0.78, rx: -0.22 },
        { z: -0.75, y: 3.85, s: 0.94, rx: -0.05 },
        { z: 0.75, y: 3.92, s: 0.84, rx: 0.28 },
      ].map((hex, i) => (
        <mesh
          key={`hex-${i}`}
          position={[0, hex.y, hex.z]}
          rotation={[hex.rx, Math.PI / 6, 0]}
          castShadow
        >
          <cylinderGeometry args={[hex.s, hex.s * 1.06, 0.26, 6]} />
          <meshStandardMaterial color={yellow} roughness={0.42} />
        </mesh>
      ))}

      {/* Asymmetric yellow forehead scar patch (right side, faithful to Emerald sprite) */}
      <mesh position={[0.78, 3.35, 1.95]} rotation={[0.52, 0.25, -0.2]} castShadow>
        <boxGeometry args={[0.98, 0.26, 1.02]} />
        <meshStandardMaterial color={yellow} roughness={0.45} />
      </mesh>

      {/* Iconic Purple-Magenta Cheek/Jaw Scar sweeping across the right cheek */}
      <mesh position={[1.45, 1.75, 2.55]} rotation={[0.25, 0.35, -0.45]} castShadow>
        <boxGeometry args={[1.65, 0.42, 0.95]} />
        <meshStandardMaterial color={purpleScar} roughness={0.52} />
      </mesh>
      <mesh position={[1.95, 0.95, 2.75]} rotation={[0.1, 0.2, -0.15]} castShadow>
        <boxGeometry args={[0.55, 1.45, 0.75]} />
        <meshStandardMaterial color={purpleScar} roughness={0.52} />
      </mesh>

      {/* 3 Pairs of Yellow Side Spikes jutting from Seviper's flanks */}
      {[-2.0, -0.45, 1.15].map((sz, idx) => (
        <group key={`spikes-${idx}`}>
          <mesh
            position={[-2.42, 1.32, sz]}
            rotation={[0, 0, Math.PI / 2 - 0.18]}
            castShadow
          >
            <coneGeometry args={[0.42, 0.95, 6]} />
            <meshStandardMaterial color={yellow} roughness={0.45} />
          </mesh>
          <mesh
            position={[2.42, 1.32, sz]}
            rotation={[0, 0, -Math.PI / 2 + 0.18]}
            castShadow
          >
            <coneGeometry args={[0.42, 0.95, 6]} />
            <meshStandardMaterial color={yellow} roughness={0.45} />
          </mesh>
        </group>
      ))}

      {/* Fierce Angled Seviper Eyes clearly visible in 3/4 camera with glowing crimson-orange bloom */}
      {[-1, 1].map((side) => (
        <group
          key={`eye-${side}`}
          position={[side * 1.32, 2.72, 2.72]}
          rotation={[-0.22, side * 0.24, -side * 0.28]}
        >
          {/* Brow ridge */}
          <mesh position={[0, 0.28, 0.1]} castShadow>
            <boxGeometry args={[1.15, 0.24, 0.5]} />
            <meshStandardMaterial color={bodyGray} roughness={0.55} />
          </mesh>
          {/* Glowing fierce eye */}
          <mesh position={[0, 0, 0.18]}>
            <boxGeometry args={[0.92, 0.5, 0.18]} />
            <meshBasicMaterial color={[2.8, 0.62, 0.22]} toneMapped={false} />
          </mesh>
          {/* Dark pupil + crisp white glint */}
          <mesh position={[-side * 0.06, -0.02, 0.29]}>
            <boxGeometry args={[0.32, 0.36, 0.05]} />
            <meshStandardMaterial color="#121626" roughness={0.2} />
          </mesh>
          <mesh position={[-side * 0.02, 0.08, 0.33]}>
            <boxGeometry args={[0.12, 0.12, 0.03]} />
            <meshBasicMaterial color={[2.1, 2.1, 2.1]} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Wide-Open Crimson Red Mouth & Cavernous Throat Entrance at (42, 27) */}
      <group position={[0, 0, 2.45]}>
        {/* Outer jaw walls & yellow lower cheek guards */}
        {[-1.78, 1.78].map((jx) => (
          <group key={`jaw-${jx}`} position={[jx, 0.88, 0.25]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.68, 1.75, 1.35]} />
              <meshStandardMaterial color={jx > 0 ? purpleScar : bodyGray} roughness={0.6} />
            </mesh>
            {/* Yellow base cheek guard */}
            <mesh position={[0, -0.42, 0.45]} castShadow>
              <boxGeometry args={[0.58, 0.88, 0.65]} />
              <meshStandardMaterial color={yellow} roughness={0.48} />
            </mesh>
          </group>
        ))}

        {/* Crimson upper gums / inner mouth arch */}
        <mesh position={[0, 1.82, 0.35]} castShadow>
          <boxGeometry args={[3.25, 0.72, 1.25]} />
          <meshStandardMaterial color={mouthRed} roughness={0.58} />
        </mesh>
        {/* Pinkish-red palate ridges */}
        {[1.48, 1.68, 1.88].map((ry, i) => (
          <mesh key={`ridge-${i}`} position={[0, ry, 0.94 - i * 0.06]}>
            <boxGeometry args={[2.1 - i * 0.18, 0.12, 0.14]} />
            <meshStandardMaterial color={palatePink} roughness={0.62} />
          </mesh>
        ))}

        {/* Deep Dark Cavernous Throat Entrance aligned to warp (42, 27) */}
        <mesh position={[0, 0.78, 0.42]}>
          <boxGeometry args={[2.2, 1.56, 0.9]} />
          <meshStandardMaterial color={throatDark} roughness={0.95} />
        </mesh>
        {/* Warm entrance threshold steps leading into the throat */}
        {[0, 1, 2].map((step) => (
          <mesh key={`step-${step}`} position={[0, 0.05 + step * 0.04, 1.0 - step * 0.22]} receiveShadow>
            <boxGeometry args={[1.4, 0.08, 0.26]} />
            <meshStandardMaterial color="#b55d4c" roughness={0.82} />
          </mesh>
        ))}

        {/* Twin Giant Curved Cream-Orange/Yellow Fangs framing the open mouth (41,28) & (43,28) */}
        {[-1.08, 1.08].map((fx) => (
          <group key={`fang-${fx}`} position={[fx, 1.55, 0.92]} rotation={[0.14, 0, fx > 0 ? 0.08 : -0.08]}>
            {/* Upper fang root */}
            <mesh position={[0, -0.25, 0]} castShadow>
              <cylinderGeometry args={[0.3, 0.22, 0.65, 8]} />
              <meshStandardMaterial color={fangColor} roughness={0.35} />
            </mesh>
            {/* Sharp lower fang tip pointing down */}
            <mesh position={[0, -0.92, 0.04]} rotation={[Math.PI, 0, 0]} castShadow>
              <coneGeometry args={[0.24, 0.85, 8]} />
              <meshStandardMaterial color="#ffe4a3" roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}
