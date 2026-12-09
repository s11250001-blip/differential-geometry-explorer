import { describe, expect, it } from 'vitest'
import { calculateGeometry } from './geometry'

describe('four point types at the origin', () => {
  it('elliptic point has principal curvatures with the same sign', () => {
    const r = calculateGeometry('elliptic',0,0)
    expect(r.k1).toBeCloseTo(2)
    expect(r.k2).toBeCloseTo(2)
    expect(r.K).toBeGreaterThan(0)
    expect(r.classification).toBe('Elliptic')
  })
  it('hyperbolic point has principal curvatures with opposite signs', () => {
    const r = calculateGeometry('hyperbolic',0,0)
    expect(r.k1).toBeCloseTo(2)
    expect(r.k2).toBeCloseTo(-2)
    expect(r.K).toBeLessThan(0)
    expect(r.classification).toBe('Hyperbolic')
  })
  it('parabolic point has exactly one zero principal curvature', () => {
    const r = calculateGeometry('parabolic',0,0)
    expect(r.K).toBeCloseTo(0)
    expect([r.k1,r.k2].filter(k => Math.abs(k)<1e-8)).toHaveLength(1)
    expect(r.classification).toBe('Parabolic')
  })
  it('planar point has both principal curvatures zero', () => {
    const r = calculateGeometry('planar',0,0)
    expect(r.k1).toBeCloseTo(0)
    expect(r.k2).toBeCloseTo(0)
    expect(r.classification).toBe('Planar')
  })
})

describe('fundamental form coefficients', () => {
  it('computes I and II for z=x²+y² at a non-origin point', () => {
    const r = calculateGeometry('elliptic',0.5,0.5)
    expect(r.E).toBeCloseTo(2)
    expect(r.F).toBeCloseTo(1)
    expect(r.G).toBeCloseTo(2)
    expect(r.e).toBeCloseTo(2/Math.sqrt(3))
    expect(r.f).toBeCloseTo(0)
    expect(r.g).toBeCloseTo(2/Math.sqrt(3))
  })
})
