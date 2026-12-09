export type ModelId = 'elliptic' | 'hyperbolic' | 'parabolic' | 'planar'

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
  classification: 'Elliptic' | 'Hyperbolic' | 'Parabolic' | 'Planar'
}

export function derivatives(model: ModelId, x: number, y: number): Derivatives {
  if (model === 'elliptic') return { z:x*x+y*y, fx:2*x, fy:2*y, fxx:2, fxy:0, fyy:2 }
  if (model === 'hyperbolic') return { z:x*x-y*y, fx:2*x, fy:-2*y, fxx:2, fxy:0, fyy:-2 }
  if (model === 'parabolic') return { z:y*y, fx:0, fy:2*y, fxx:0, fxy:0, fyy:2 }
  return { z:x**4+y**4, fx:4*x**3, fy:4*y**3, fxx:12*x*x, fxy:0, fyy:12*y*y }
}

export function calculateGeometry(model: ModelId, x: number, y: number): GeometryResult {
  const d = derivatives(model,x,y)
  const W = Math.sqrt(1+d.fx*d.fx+d.fy*d.fy)
  const E = 1+d.fx*d.fx, F = d.fx*d.fy, G = 1+d.fy*d.fy
  const e = d.fxx/W, f = d.fxy/W, g = d.fyy/W
  const detI = E*G-F*F
  const s00 = (G*e-F*f)/detI, s01 = (G*f-F*g)/detI
  const s10 = (-F*e+E*f)/detI, s11 = (-F*f+E*g)/detI
  const tr = s00+s11, det = s00*s11-s01*s10
  const root = Math.sqrt(Math.max(0,tr*tr-4*det))
  const k1 = (tr+root)/2, k2 = (tr-root)/2
  const eps = 1e-7
  let classification: GeometryResult['classification']
  if (k1*k2 > eps) classification = 'Elliptic'
  else if (k1*k2 < -eps) classification = 'Hyperbolic'
  else if (Math.abs(k1)+Math.abs(k2) <= eps) classification = 'Planar'
  else classification = 'Parabolic'
  return { E,F,G,e,f,g,k1,k2,H:(k1+k2)/2,K:k1*k2,shape:[[s00,s01],[s10,s11]],classification }
}

export function surfaceHeight(model: ModelId, x: number, y: number): number {
  return derivatives(model,x,y).z
}

export function surfaceDomain(): { min: number; max: number } {
  return { min: -1.6, max: 1.6 }
}
