import { describe, expect, it } from 'vitest'
import {
  compileParametric,
  validateParametricExpressions,
  DEFAULT_PARAMETRIC_CONSTANTS,
} from './parametric'

describe('parametric expression validation', () => {
  it('accepts coordinate formulas using u, v and a, b, c', () => {
    const diagnostics = validateParametricExpressions(
      { x: 'a*sin(u)*cos(v)', y: 'b*sin(u)*sin(v)', z: 'c*cos(u)' },
      { a: 2, b: 2, c: 3 },
    )
    expect(diagnostics).toHaveLength(0)
  })

  it('reports the coordinate containing a syntax error', () => {
    const diagnostics = validateParametricExpressions(
      { x: 'u', y: 'v', z: '(a*sin(u' },
      DEFAULT_PARAMETRIC_CONSTANTS,
    )
    expect(diagnostics).toHaveLength(1)
    expect(diagnostics[0].coordinate).toBe('z')
    expect(diagnostics[0].message.length).toBeGreaterThan(0)
  })

  it('detects unknown symbols before confirmation', () => {
    const diagnostics = validateParametricExpressions(
      { x: 'u', y: 'v', z: 'c*cos(w)' },
      DEFAULT_PARAMETRIC_CONSTANTS,
    )
    expect(diagnostics).toHaveLength(1)
    expect(diagnostics[0].coordinate).toBe('z')
  })

  it('evaluates formulas with editable constants', () => {
    const point = compileParametric(
      { x: 'a*u', y: 'b*v', z: 'c*u*v' },
      { a: 2, b: 2, c: 3 },
    )
    expect(point(1, 2)).toEqual([2, 4, 6])
  })
})
