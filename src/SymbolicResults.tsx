import katex from 'katex'
import type { MathNode } from 'mathjs'
import type { Assumptions, calculateSymbolicGeometry } from './math/symbolic'

export const assumptionLabels = {
  real: '任意實數', positive: '大於零', negative: '小於零', nonzero: '不等於零', zero: '等於零',
}

const assumptionSigns = { real: '', positive: '>0', negative: '<0', nonzero: '\\ne0', zero: '=0' }
const tex = (node: MathNode) => node.toTex()
const vector = (nodes: MathNode[]) => '\\left(' + nodes.map(tex).join(',') + '\\right)'
const matrix = (rows: MathNode[][]) =>
  '\\begin{pmatrix}' + rows.map(row => row.map(tex).join('&')).join('\\\\') + '\\end{pmatrix}'

function Formula({ label, formula }: { label?: string; formula: string }) {
  return <div className="symbolic-formula">
    {label && <b>{label}</b>}
    <div dangerouslySetInnerHTML={{ __html: katex.renderToString(formula, { throwOnError: false }) }}/>
  </div>
}

export function SymbolicResults({ result, assumptions }: {
  result: ReturnType<typeof calculateSymbolicGeometry>
  assumptions: Assumptions
}) {
  const { xu, xv, xuu, xuv, xvv, cross, E, F, G, areaSquared, regular } = result
  const conditions = (Object.keys(assumptions) as (keyof Assumptions)[])
    .filter(key => assumptions[key] !== 'real').map(key => key + assumptionSigns[assumptions[key]])
  return <div className="form-result-block symbolic-results">
    <p>u、v、a、b、c 為實數。以下公式適用於原參數式在該點附近具有連續二階偏導數的範圍。</p>
    {conditions.length > 0 && <Formula label="參數假設" formula={conditions.join(',\\quad ')}/>}
    {([['X_u', xu], ['X_v', xv], ['X_{uu}', xuu], ['X_{uv}', xuv], ['X_{vv}', xvv], ['X_u\\times X_v', cross]] as const)
      .map(([label, value]) => <Formula key={label} label="向量" formula={label + '=' + vector(value)}/>)}
    <div>
      <b>第一基本形式</b>
      <Formula formula={'E=' + tex(E)}/>
      <Formula formula={'F=' + tex(F)}/>
      <Formula formula={'G=' + tex(G)}/>
    </div>
    {!regular ? <p role="status">在目前假設下，外積恆為零。單位法向量、第二基本形式及曲率未定義。</p> : <>
      <Formula label="正則條件" formula={tex(areaSquared) + '>0'}/>
      <Formula label="單位法向量（依外積定向）" formula={'N=' + vector(regular.unitNormal)}/>
      <div>
        <b>第二基本形式</b>
        <Formula formula={'e=' + tex(regular.e)}/>
        <Formula formula={'f=' + tex(regular.f)}/>
        <Formula formula={'g=' + tex(regular.g)}/>
      </div>
      <Formula label="形狀算子" formula={'S=' + matrix(regular.S)}/>
      <Formula label="高斯曲率" formula={'K=' + tex(regular.K)}/>
      <Formula label="平均曲率" formula={'H=' + tex(regular.H)}/>
      <Formula label="主曲率 κ₁" formula={'\\kappa_1=' + tex(regular.k1)}/>
      <Formula label="主曲率 κ₂" formula={'\\kappa_2=' + tex(regular.k2)}/>
      <p>正則點的分類依曲率而定。K &gt; 0 為橢圓點，K &lt; 0 為雙曲點。
        K = 0 時，H ≠ 0 為拋物點，H = 0 為平坦點。</p>
    </>}
  </div>
}
