export type RoofTint = { roof: string; roofLight: string; roofDark: string }

/** Tons de telha para lounges/cottages, todos dentro da paleta quente do Emerald. */
export const LOUNGE_ROOF_TINTS: readonly RoofTint[] = [
  { roof: '#f5b878', roofLight: '#ffd29e', roofDark: '#d4874e' }, // pêssego
  { roof: '#e07a5f', roofLight: '#f2a083', roofDark: '#a9503b' }, // terracota
  { roof: '#6f9fcf', roofLight: '#97bfe6', roofDark: '#46709c' }, // azul ardósia
  { roof: '#8fb878', roofLight: '#b4d69c', roofDark: '#5f8550' }, // sálvia
]

/** Escolhe um tom de telhado estável a partir do id do prédio (hash FNV-1a). */
export function pickRoofTint(id: string): RoofTint {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return LOUNGE_ROOF_TINTS[(h >>> 0) % LOUNGE_ROOF_TINTS.length]
}
