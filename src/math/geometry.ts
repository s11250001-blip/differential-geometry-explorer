export type ModelId = 'parabola' | 'flat' | 'family' | 'ring'

export interface Derivatives {
  z: number
  fx: number
  fy: number
  fxx: number
  fxy: number
  fyy: number
}

export interface GeometryResult {
  E: number; F: number; G: number
  e: number; f: number; g: number
  k1: number; k2: number
  H: number; K: number
  shape: [[number, number], [number, number]]
  tangentResidual: number
  classification: '拋物點' | '平坦點' | '一般點'
}

export function derivatives(model: ModelId, x: number, y: number, a = 1): Derivatives {
  if (model === 'parabola') return { z: y*y, fx: 0, fy: 2*y, fxx: 0, fxy: 0, fyy: 2 }
  if (model === 'flat') return { z: y**4, fx: 0, fy: 4*y**3, fxx: 0, fxy: 0, fyy: 12*y*y }
  if (model === 'family') return { z: a*y*y+y**4, fx: 0, fy: 2*a*y+4*y**3, fxx: 0, fxy: 0, fyy: 2*a+12*y*y }
  const q = x*x+y*y-1
  return {
    z: q*q, fx: 4*x*q, fy: 4*y*q,
    fxx: 4*q+8*x*x, fxy: 8*x*y, fyy: 4*q+8*y*y,
  }
}

export function calculateGeometry(model: ModelId, x: number, y: number, a = 1): GeometryResult {
  const d = derivatives(model, x, y, a)
  const W = Math.sqrt(1+d.fx*d.fx+d.fy*d.fy)
  const E = 1+d.fx*d.fx, F = d.fx*d.fy, G = 1+d.fy*d.fy
  const e = d.fxx/W, f = d.fxy/W, g = d.fyy/W
  const detI = E*G-F*F
  const s00 = (G*e-F*f)/detI, s01 = (G*f-F*g)/detI
  const s10 = (-F*e+E*f)/detI, s11 = (-F*f+E*g)/detI
  const tr = s00+s11
  const det = s00*s11-s01*s10
  const disc = Math.max(0, tr*tr-4*det)
  const root = Math.sqrt(disc)
  const k1 = (tr+root)/2, k2 = (tr-root)/2
  const eps = 1e-7
  const classification = Math.abs(k1*k2) > eps ? '一般點' : (Math.abs(k1)+Math.abs(k2) <= eps ? '平坦點' : '拋物點')
  // On the selected tangency curves, the tangent direction is in ker(shape operator).
  const tangentResidual = model === 'ring'
    ? Math.hypot(s00*(-y)+s01*x, s10*(-y)+s11*x)
    : Math.hypot(s00, s10)
  return { E,F,G,e,f,g,k1,k2,H:(k1+k2)/2,K:k1*k2,shape:[[s00,s01],[s10,s11]],tangentResidual,classification }
}

export function selectedPoint(model: ModelId, theta = 0): [number, number] {
  return model === 'ring' ? [Math.cos(theta), Math.sin(theta)] : [0,0]
}

export function surfaceHeight(model: ModelId, x: number, y: number, a = 1): number {
  return derivatives(model,x,y,a).z
}

export function surfaceDomain(model: ModelId): { min: number; max: number } {
  return model === 'ring' ? { min: -1.65, max: 1.65 } : { min: -1.6, max: 1.6 }
}
