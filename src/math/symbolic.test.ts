import { describe, expect, it } from 'vitest'
import { calculateSymbolicGeometry, realConstants } from './symbolic'
import { calculateParametricGeometry, compileParametric } from './parametric'

const surface = { x: 'a*u', y: 'b*v', z: 'c*u^2' }

describe('symbolic surface geometry', () => {
  it('keeps parameters symbolic and agrees with numeric geometry at regular points', () => {
    const result = calculateSymbolicGeometry(surface)
    expect(result.xu[0].toString()).toBe('a')
    expect(result.xv[1].toString()).toBe('b')
    expect(result.F.toString()).toBe('0')
    expect(result.regular?.K.toString()).toBe('0')

    for (const b of [2, -2]) {
      const constants = { a: 2, b, c: 3 }
      const scope = { ...constants, u: 0.5, v: 0.25 }
      const numeric = calculateParametricGeometry(compileParametric(surface, constants), scope.u, scope.v)
      expect(result.xuu[2].evaluate(scope)).toBe(6)
      expect(result.E.evaluate(scope)).toBe(13)
      expect(result.G.evaluate(scope)).toBe(4)
      expect(result.areaSquared.evaluate(scope)).toBe(52)
      expect(result.regular?.e.evaluate(scope)).toBeCloseTo(numeric.e, 5)
      expect(result.regular?.H.evaluate(scope)).toBeCloseTo(numeric.H, 5)
      expect(result.regular?.S[0][0].evaluate(scope)).toBeCloseTo(numeric.k1 + numeric.k2, 5)
      expect(result.regular?.k1.evaluate(scope)).toBeCloseTo(numeric.k1, 5)
      expect(result.regular?.k2.evaluate(scope)).toBeCloseTo(numeric.k2, 5)
    }
  })

  it('reports a singular surface when b is assumed zero', () => {
    const result = calculateSymbolicGeometry(surface, { ...realConstants, b: 'zero' })
    expect(result.areaSquared.toString()).toBe('0')
    expect(result.regular).toBeNull()
  })

  it('keeps the pointwise regularity condition when a is zero', () => {
    const result = calculateSymbolicGeometry(surface, { ...realConstants, a: 'zero' })
    expect(result.areaSquared.evaluate({ b: 2, c: 3, u: 0 })).toBe(0)
    expect(result.areaSquared.evaluate({ b: 2, c: 3, u: 0.5 })).toBe(36)
  })

  it('supports the coordinate function syntax and rejects undeclared variables', () => {
    const result = calculateSymbolicGeometry({ x: 'u', y: 'v', z: 'sin(a*u)' })
    expect(result.xu[2].evaluate({ a: 2, u: 0 })).toBe(2)
    expect(() => calculateSymbolicGeometry({ ...surface, z: 'q*u' })).toThrow('q')
  })

  it('computes the ellipsoid from formulas without assigning parameter values', () => {
    const result = calculateSymbolicGeometry({
      x: 'a*sin(u)*cos(v)', y: 'b*sin(u)sin(v)', z: 'c*cos(u)',
    })
    expect(result.xu[0].toString()).toContain('a')
    expect(result.xv[1].toString()).toContain('b')
    expect(result.xu[2].toString()).toContain('c')
    const scope = { u: Math.PI / 2, v: 0, a: 2, b: 3, c: 4 }
    expect(result.E.evaluate(scope)).toBeCloseTo(16)
    expect(result.F.evaluate(scope)).toBeCloseTo(0)
    expect(result.G.evaluate(scope)).toBeCloseTo(9)
    expect(result.areaSquared.evaluate(scope)).toBeCloseTo(144)
  })
})
