import { describe, expect, it } from 'vitest'
import { calculateGeometry } from './geometry'

describe('tangency theorem examples', () => {
  it('parabolic cylinder has principal curvatures 0 and 2', () => {
    const r = calculateGeometry('parabola',0,0)
    expect(r.K).toBeCloseTo(0)
    expect([r.k1,r.k2].some(k => Math.abs(k-2)<1e-8)).toBe(true)
    expect(r.classification).toBe('拋物點')
  })
  it('quartic cylinder is a flat point along its axis', () => {
    const r = calculateGeometry('flat',0,0)
    expect(r.k1).toBeCloseTo(0)
    expect(r.k2).toBeCloseTo(0)
    expect(r.classification).toBe('平坦點')
  })
  it('the parameter family changes from parabolic to flat at a=0', () => {
    expect(calculateGeometry('family',0,0,2).k2).toBeCloseTo(4)
    expect(calculateGeometry('family',0,0,0).K).toBeCloseTo(0)
    expect(calculateGeometry('family',0,0,0).classification).toBe('平坦點')
  })
  it('the circular tangency curve on the ring surface has curvatures 0 and 8', () => {
    const r = calculateGeometry('ring',1,0)
    expect(r.K).toBeCloseTo(0)
    expect([r.k1,r.k2].some(k => Math.abs(k-8)<1e-7)).toBe(true)
    expect(r.classification).toBe('拋物點')
  })
})