export type Quality = 'high' | 'medium' | 'low' | 'still'
export type RenderQuality = Exclude<Quality, 'still'>

export const profiles = {
  high: { dpr: [1, 1.5] as [number, number], segments: 120, shadows: 1024, fps: 60 },
  medium: { dpr: [0.9, 1.15] as [number, number], segments: 72, shadows: 512, fps: 60 },
  low: { dpr: [0.78, 0.95] as [number, number], segments: 48, shadows: 0, fps: 30 },
}

type Capabilities = Navigator & { deviceMemory?: number }

export function detectQuality(): { quality: Quality; software: boolean; allowHigh: boolean } {
  const hardware = navigator as Capabilities
  const probe = document.createElement('canvas').getContext('webgl2')
  if (!probe) return { quality: 'still', software: false, allowHigh: false }

  const info = probe.getExtension('WEBGL_debug_renderer_info')
  const renderer = info ? String(probe.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
  const software = /SwiftShader|llvmpipe|softpipe|software rasterizer/i.test(renderer)
  const maxTexture = Number(probe.getParameter(probe.MAX_TEXTURE_SIZE))
  const limited = (hardware.deviceMemory ?? 8) <= 2 || (hardware.hardwareConcurrency || 8) <= 2 || maxTexture < 4096
  probe.getExtension('WEBGL_lose_context')?.loseContext()

  return {
    quality: software || limited ? 'low' : 'medium',
    software,
    allowHigh: !software && !limited && (hardware.deviceMemory ?? 8) >= 4 && maxTexture >= 8192,
  }
}

export function nextQuality(current: RenderQuality, fps: number, allowHigh: boolean, allowUpgrade: boolean): Quality {
  if (current === 'high' && fps < 42) return 'medium'
  if (current === 'medium' && fps < 29) return 'low'
  if (current === 'low' && fps < 14) return 'still'
  if (allowHigh && allowUpgrade && current === 'medium' && fps >= 55) return 'high'
  return current
}
