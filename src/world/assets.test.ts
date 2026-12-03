import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { swapTextureImage } from './assets'

function fakeImage(width: number, height: number) {
  return { width, height } as unknown as HTMLImageElement
}

describe('swapTextureImage', () => {
  it('descarta a textura quando a nova imagem tem dimensões diferentes do placeholder', () => {
    const tex = new THREE.Texture(fakeImage(96, 128))
    const dispose = vi.spyOn(tex, 'dispose')
    const versionBefore = tex.version

    const img = fakeImage(48, 128)
    swapTextureImage(tex, img)

    expect(dispose).toHaveBeenCalledTimes(1)
    expect(tex.image).toBe(img)
    expect(tex.version).toBeGreaterThan(versionBefore)
  })

  it('não descarta a textura quando as dimensões são iguais', () => {
    const tex = new THREE.Texture(fakeImage(48, 128))
    const dispose = vi.spyOn(tex, 'dispose')
    const versionBefore = tex.version

    const img = fakeImage(48, 128)
    swapTextureImage(tex, img)

    expect(dispose).not.toHaveBeenCalled()
    expect(tex.image).toBe(img)
    expect(tex.version).toBeGreaterThan(versionBefore)
  })
})
