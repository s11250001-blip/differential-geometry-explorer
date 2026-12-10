import { ConstantNode, derivative, parse, simplify } from 'mathjs'
import type { MathNode } from 'mathjs'
import type { ParametricExpressions } from './parametric'

export type Assumption = 'real' | 'positive' | 'negative' | 'nonzero' | 'zero'
export type Assumptions = Record<'a' | 'b' | 'c', Assumption>
export const realConstants: Assumptions = { a: 'real', b: 'real', c: 'real' }

type Vector = [MathNode, MathNode, MathNode]

const symbols = new Set(['a', 'b', 'c', 'u', 'v', 'pi', 'e'])
const functions = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'exp', 'sqrt', 'log', 'log10', 'abs', 'pow'])

export function calculateSymbolicGeometry(expressions: ParametricExpressions, assumptions = realConstants) {
  // mathjs exposes this context at runtime but omits it from its Simplify type.
  const realContext = Reflect.get(simplify, 'realContext')
  const clean = (expression: string | MathNode) => simplify(expression, {}, { context: realContext })
  const read = (expression: string) => parse(expression).transform((node, path, parent) => {
    if (node.type === 'SymbolNode') {
      const name = node.toString()
      const allowed = parent?.type === 'FunctionNode' && path === 'fn' ? functions : symbols
      if (!allowed.has(name)) throw new Error(`符號模式不支援「${name}」。`)
      return assumptions[name as keyof Assumptions] === 'zero' ? new ConstantNode(0) : node
    }
    if (node.type === 'OperatorNode' && !['+', '-', '*', '/', '^'].includes((node as import('mathjs').OperatorNode).op)) {
      throw new Error('符號模式支援加、減、乘、除及次方。')
    }
    if (!['OperatorNode', 'ParenthesisNode', 'FunctionNode', 'ConstantNode'].includes(node.type)) {
      throw new Error('請輸入純量數學公式。')
    }
    if (node.type === 'ConstantNode' && typeof (node as ConstantNode).value !== 'number') {
      throw new Error('公式的常數須為實數。')
    }
    return node
  })
  const diff = (vector: Vector, variable: string): Vector => [
    clean(derivative(vector[0], variable, { simplify: false })),
    clean(derivative(vector[1], variable, { simplify: false })),
    clean(derivative(vector[2], variable, { simplify: false })),
  ]
  const multiply = (a: MathNode, b: MathNode) => `(${a})*(${b})`
  const dot = (a: Vector, b: Vector) => clean(a.map((entry, i) => multiply(entry, b[i])).join('+'))
  const position: Vector = [read(expressions.x), read(expressions.y), read(expressions.z)]
  const xu = diff(position, 'u')
  const xv = diff(position, 'v')
  const xuu = diff(xu, 'u')
  const xuv = diff(xu, 'v')
  const xvv = diff(xv, 'v')
  const cross: Vector = [
    clean(`${multiply(xu[1], xv[2])}-${multiply(xu[2], xv[1])}`),
    clean(`${multiply(xu[2], xv[0])}-${multiply(xu[0], xv[2])}`),
    clean(`${multiply(xu[0], xv[1])}-${multiply(xu[1], xv[0])}`),
  ]
  const E = dot(xu, xu), F = dot(xu, xv), G = dot(xv, xv)
  const areaSquared = dot(cross, cross)
  const base = { xu, xv, xuu, xuv, xvv, cross, E, F, G, areaSquared }
  if (areaSquared.toString() === '0') return { ...base, regular: null }

  const length = `sqrt(${areaSquared})`
  const unitNormal = cross.map(component => clean(`(${component})/${length}`))
  const L = dot(xuu, cross), M = dot(xuv, cross), N = dot(xvv, cross)
  const e = clean(`(${L})/${length}`), f = clean(`(${M})/${length}`), g = clean(`(${N})/${length}`)
  const S = [
    [clean(`((${G})*(${L})-(${F})*(${M}))/((${areaSquared})*${length})`), clean(`((${G})*(${M})-(${F})*(${N}))/((${areaSquared})*${length})`)],
    [clean(`((${E})*(${M})-(${F})*(${L}))/((${areaSquared})*${length})`), clean(`((${E})*(${N})-(${F})*(${M}))/((${areaSquared})*${length})`)],
  ]
  const K = clean(`((${L})*(${N})-(${M})^2)/(${areaSquared})^2`)
  const H = clean(`((${G})*(${L})-2*(${F})*(${M})+(${E})*(${N}))/(2*(${areaSquared})*${length})`)
  const regular = { unitNormal, e, f, g, S, H, K, k1: parse(`(${H})+sqrt((${H})^2-(${K}))`), k2: parse(`(${H})-sqrt((${H})^2-(${K}))`) }
  return { ...base, regular }
}
