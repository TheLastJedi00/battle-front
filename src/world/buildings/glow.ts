export type RGB = [number, number, number]

/**
 * Teto do canal mais forte para vidros, letreiros e logos durante o dia.
 * Fica logo abaixo do `luminanceThreshold` padrão do Bloom (1.05, `Effects.tsx`),
 * então essas superfícies continuam claras (`toneMapped={false}`) sem estourar.
 * Lanternas, faróis e olhos que devem brilhar usam cores HDR diretas.
 */
export const DAY_GLOW_CAP = 0.96

/** Limita uma cor HDR ao teto diurno preservando o tom (proporção entre canais). */
export function dayGlow(rgb: RGB): RGB {
  const peak = Math.max(...rgb)
  if (peak <= DAY_GLOW_CAP) return rgb
  const k = DAY_GLOW_CAP / peak
  return [rgb[0] * k, rgb[1] * k, rgb[2] * k]
}
