import { useCallback } from 'react'
import { useTexture } from '@react-three/drei'
import { RepeatWrapping, SRGBColorSpace, Vector2 } from 'three'
import type { Texture } from 'three'
import albedo from '../../assets/materials/sponge-albedo.webp'
import normal from '../../assets/materials/sponge-normal.webp'
import surface from '../../assets/materials/sponge-surface.webp'

const paths = [albedo, normal, surface]
const normalScale = new Vector2(0.68, 0.68)

export function useSpongeMaterial(detail: boolean) {
  const configureMaps = useCallback((maps: Texture[]) => {
    maps[0].colorSpace = SRGBColorSpace
    for (const texture of maps) {
      texture.wrapS = texture.wrapT = RepeatWrapping
      texture.anisotropy = detail ? 6 : 2
      texture.needsUpdate = true
    }
  }, [detail])
  const [map, normalMap, surfaceMap] = useTexture(paths, configureMaps)

  return {
    map,
    normalMap,
    normalScale,
    aoMap: surfaceMap,
    aoMapIntensity: 0.46,
    roughnessMap: surfaceMap,
    roughness: 1,
    vertexColors: true,
  }
}
