import { useMemo, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Grid, Line } from '@react-three/drei'
import * as THREE from 'three'
import { Activity, BookOpen, RotateCcw, Sigma, Waves, ArrowLeftRight, Calculator } from 'lucide-react'
import { calculateGeometry, type ModelId } from './math/geometry'
import { calculateParametricDerivatives, calculateParametricGeometry, compileParametric, validateParametricExpressions, DEFAULT_PARAMETRIC_CONSTANTS, type ParametricExpressions, type ParametricConstants } from './math/parametric'
import { calculateSymbolicGeometry, realConstants } from './math/symbolic'
import { assumptionLabels, SymbolicResults } from './SymbolicResults'
import './App.css'

type Page = 'theorem' | 'points' | 'forms'
type PresetId = Exclude<ModelId, 'custom'>
type TheoremModel = 'parabolic' | 'planar' | 'torus'

const torusRadius = 1
const tubeRadius = 0.4
const torusExamples = [
  { id: 'parabolic', title: '拋物點例子', equation: 'z = y²' },
  { id: 'planar', title: '平坦點例子', equation: 'z = y⁴' },
  { id: 'torus', title: '圓環面（Torus）', equation: '沿圓與 z = 0 相切' },
] as const

const torusPointTypes = [
  { id: 'elliptic', label: '橢圓點 Elliptic', color: '#55efbe', region: '外側，K > 0' },
  { id: 'hyperbolic', label: '雙曲點 Hyperbolic', color: '#ff8fc9', region: '內側，K < 0' },
  { id: 'parabolic', label: '拋物點 Parabolic', color: '#f7bd58', region: '頂部與底部，K = 0' },
] as const

type TorusPointType = typeof torusPointTypes[number]['id']

function torusCircle(v: number, samples: number, offset = 0): [number, number, number][] {
  const radius = torusRadius + (tubeRadius + offset) * Math.cos(v)
  const height = tubeRadius + (tubeRadius + offset) * Math.sin(v)
  return Array.from({length: samples}, (_, index) => {
    const u = index * 2 * Math.PI / (samples - 1)
    return [radius * Math.cos(u), height, radius * Math.sin(u)]
  })
}

const torusPointPositions = {
  elliptic: new Float32Array(Array.from({length: 9}, (_, i) => torusCircle((i - 4) * Math.PI / 10, 73, 0.004)).flat(2)),
  hyperbolic: new Float32Array(Array.from({length: 9}, (_, i) => torusCircle(Math.PI + (i - 4) * Math.PI / 10, 73, 0.004)).flat(2)),
}
const topParabolicCircle = torusCircle(Math.PI / 2, 129)
const bottomParabolicCircle = torusCircle(-Math.PI / 2, 129)

function TorusTangency({ translucent, visibleTypes }: {
  translucent: boolean
  visibleTypes: Record<TorusPointType, boolean>
}) {
  return <>
    <mesh position={[0, tubeRadius, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[torusRadius, tubeRadius, 48, 128]}/>
      <meshStandardMaterial color="#4f96db" transparent={translucent} opacity={translucent ? 0.45 : 1} depthWrite={!translucent}/>
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.3, 3.3]}/>
      <meshBasicMaterial color="#73b5ef" transparent opacity={0.16} depthWrite={false} side={THREE.DoubleSide}/>
    </mesh>
    {torusPointTypes.map(({id,color}) => {
      if (!visibleTypes[id]) return null
      if (id === 'parabolic') return <group key={id}>
        <Line points={topParabolicCircle} color={color} lineWidth={2} transparent renderOrder={2}/>
        <Line points={bottomParabolicCircle} color={color} lineWidth={3} depthTest={false} transparent renderOrder={2}/>
      </group>
      return <points key={id} renderOrder={1}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[torusPointPositions[id],3]}/>
        </bufferGeometry>
        <pointsMaterial color={color} size={0.027} transparent depthWrite={false} toneMapped={false}/>
      </points>
    })}
  </>
}

const presets: Record<PresetId,{name:string;k1:number;k2:number}> = {
  elliptic:{name:'Elliptic',k1:2,k2:2},
  hyperbolic:{name:'Hyperbolic',k1:2,k2:-2},
  parabolic:{name:'Parabolic',k1:0,k2:2},
  planar:{name:'Planar',k1:0,k2:0},
}
const pointTypes: PresetId[] = ['elliptic','hyperbolic','parabolic','planar']

function Surface({heightFn,pointFn,translucent=false}:{heightFn:(x:number,y:number)=>number;pointFn?:(u:number,v:number)=>[number,number,number];translucent?:boolean}) {
  const geometry = useMemo(() => {
    const min=-1.6,max=1.6,n=90,positions:number[]=[],indices:number[]=[]
    const valid: boolean[] = []
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
      const x=min+(max-min)*i/n,y=min+(max-min)*j/n
      try {
        positions.push(...(pointFn ? pointFn(x,y) : [x,heightFn(x,y),y]))
        valid.push(true)
      } catch {
        positions.push(0,0,0)
        valid.push(false)
      }
    }
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){
      const p=j*(n+1)+i
      if(valid[p] && valid[p+1] && valid[p+n+1]) indices.push(p,p+1,p+n+1)
      if(valid[p+1] && valid[p+n+2] && valid[p+n+1]) indices.push(p+1,p+n+2,p+n+1)
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    g.setIndex(indices);g.computeVertexNormals()
    return g
  },[heightFn,pointFn])
  return <mesh geometry={geometry}><meshStandardMaterial color="#5798e8" metalness={0.12} roughness={0.48} side={THREE.DoubleSide} transparent={translucent} opacity={translucent ? 0.45 : 1} depthWrite={!translucent}/></mesh>
}
function AxisGrid(){return <><Grid position={[0,-.035,0]} args={[5,5]} cellColor="#30415c" sectionColor="#506786" fadeDistance={9} infiniteGrid/><axesHelper args={[1.8]}/></>}
function PointMarker(){return <mesh position={[0,.025,0]}><sphereGeometry args={[.055,24,24]}/><meshStandardMaterial color="#f7bd58" emissive="#8a5a16" emissiveIntensity={.8}/></mesh>}
function TangencyLine(){return <Line points={[new THREE.Vector3(-1.6,0,0),new THREE.Vector3(1.6,0,0)]} color="#f7bd58" lineWidth={3}/>}
function Metric({label,value}:{label:string;value:string}){return <div className="metric"><span>{label}</span><strong>{value}</strong></div>}
function Matrix({title,values}:{title:string;values:number[]}){return <div className="matrix-card"><div className="matrix-title"><Sigma size={15}/>{title}</div><div className="matrix-values">{values.map((v,i)=><span key={i}>{fmt(v)}</span>)}</div></div>}
function fmt(n:number){return Math.abs(n)<1e-8?'0':n.toFixed(3).replace(/0+$/,'').replace(/\.$/,'')}
function Header(){return <header className="topbar"><div className="brand"><div className="brand-icon"><Waves size={21}/></div><div><b>Differential Geometry Explorer</b><small>微分幾何互動探索器</small></div></div><div className="top-tag"><span className="live-dot"/> INTERACTIVE LAB <span className="version">v1.5</span></div></header>}
function Tabs({page,setPage}:{page:Page;setPage:(p:Page)=>void}){return <nav className="page-tabs"><button className={page==='theorem'?'page-tab active':'page-tab'} onClick={()=>setPage('theorem')}><BookOpen size={15}/> 01 定理視覺化</button><button className={page==='points'?'page-tab active':'page-tab'} onClick={()=>setPage('points')}><Activity size={15}/> 02 Point Type Explorer</button><button className={page==='forms'?'page-tab active':'page-tab'} onClick={()=>setPage('forms')}><Calculator size={15}/> 03 基本形式計算器</button></nav>}
function CanvasPanel({children}:{children:ReactNode}){return <div className="canvas-wrap"><Canvas camera={{position:[3.7,3.2,4.5],fov:42}}><color attach="background" args={['#101a2b']}/><ambientLight intensity={1.2}/><directionalLight position={[4,7,5]} intensity={2}/>{children}<AxisGrid/><OrbitControls makeDefault enableDamping/></Canvas><div className="canvas-hint">拖曳旋轉 · 滾輪縮放</div></div>}
function TheoremPage(){
 const [model,setModel]=useState<TheoremModel>('parabolic')
 const [translucent, setTranslucent] = useState(false)
 const [visibleTypes, setVisibleTypes] = useState({ elliptic: true, hyperbolic: true, parabolic: true })
 const heightFn=useMemo(()=>(_x:number,y:number)=>model==='parabolic'?y*y:y**4,[model])
 const result=useMemo(() => {
   if (model !== 'torus') return calculateGeometry(model, 0, 0)
   const meridianCurvature = 1 / tubeRadius
   return {
     classification: 'Parabolic', k1: meridianCurvature, k2: 0,
     H: meridianCurvature / 2, K: 0, shape: [[0, 0], [0, meridianCurvature]],
   }
 },[model])
 const torus = model === 'torus'
 const planar=model==='planar'
 return <><section className="hero"><div className="eyebrow"><span/> DIFFERENTIAL GEOMETRY · THEOREM EXPLORER</div><h1>沿曲線相切，<em>曲率會告訴我們什麼？</em></h1><p>視覺化理解：若正則曲面沿正則曲線與固定平面相切，曲線上的點必為拋物點或平坦點。</p></section>
 <section className="theorem-layout">
  <aside className="sidebar"><div className="section-kicker">01 / EXAMPLE</div><h2>選擇曲面例子</h2><div className="model-list">{torusExamples.map(({id,title,equation}, index) =>
    <button key={id} aria-pressed={model===id} className={model===id?'model-card selected':'model-card'} onClick={()=>setModel(id)}>
      <span className="model-number">0{index+1}</span>
      <span className="model-copy"><b>{title}</b><small>{equation}</small></span>
      <span className="select-mark">{model===id?'●':'○'}</span>
    </button>
  )}</div>
  <button type="button" className={translucent ? 'model-card selected' : 'model-card'} aria-pressed={translucent} onClick={()=>setTranslucent(current=>!current)}>
    <span className="model-copy"><b>曲面半透明</b></span>
    <span className="select-mark" aria-hidden="true">{translucent ? '開' : '關'}</span>
  </button>
  {torus && <div className="model-list" role="group" aria-label="圓環面點型">
    {torusPointTypes.map(({id,label,color,region}) =>
      <button type="button" key={id} aria-pressed={visibleTypes[id]} className={visibleTypes[id] ? 'model-card selected' : 'model-card'}
        onClick={()=>setVisibleTypes(current=>({...current,[id]:!current[id]}))}>
        <span aria-hidden="true" style={{color}}>●</span>
        <span className="model-copy"><b>{label}</b><small>{region}</small></span>
        <span className="select-mark" aria-hidden="true">{visibleTypes[id] ? '開' : '關'}</span>
      </button>
    )}
  </div>}
  <div className="theorem-note"><div className="note-icon"><BookOpen size={17}/></div><div><b>觀察重點</b><p>{torus ? "黃色標出兩圈拋物點。底部一圈與 z = 0 相切。可開啟半透明模式查看內側雙曲點。" : "黃色直線是相切曲線 α(t)=(t,0,0)，藍色曲面沿此直線貼住平面 z=0。"}</p></div></div><div className="proof-steps"><b>證明思路</b><p>① 沿曲線法向量 N 固定。</p><p>② 因此 dN(α′(t))=0。</p><p>③ 形狀算子 S=−dN 有非零核向量。</p><p>④ 至少一個主曲率為 0。</p></div></aside>
  <section className="visual-column"><div className="panel-heading"><div><div className="section-kicker">02 / TANGENCY VISUALIZATION</div><h2>曲面與固定平面</h2></div></div><CanvasPanel>{torus ? <TorusTangency translucent={translucent} visibleTypes={visibleTypes}/> : <><Surface heightFn={heightFn} translucent={translucent}/><TangencyLine/></>}</CanvasPanel><div className="canvas-legend static-legend"><span><i className="blue-dot"/> 曲面</span><span><i className="gold-line"/> {torus ? "底部黃圈與平面相切" : "相切曲線"}</span></div><div className="equation-strip"><span className="equation-label">SURFACE</span><strong>{torus ? '圓環面 R = 1，r = 0.4' : planar?'z = y⁴':'z = y²'}</strong><span className="equation-divider"/><span className="equation-label">TANGENCY CURVE</span><strong>{torus ? "α(u) = (R cos u, R sin u, 0)" : "α(t) = (t, 0, 0)"}</strong></div><div className="theorem-explain"><b>固定平面 Π：z = 0</b>{torus ? <>
    <p><span>X(u,v) = ((R + r cos v) cos u, (R + r cos v) sin u, r(1 + sin v))。</span></p>
    <p>高斯曲率 K = cos v / [r(R + r cos v)]。由於 R &gt; r，分母恆正，所以外側 K &gt; 0、內側 K &lt; 0，頂部與底部的兩個圓上 K = 0。</p>
    <p>當 v = −π/2 時，z = 0，且 Xᵤ、Xᵥ 的垂直分量皆為零。兩個切向量互相垂直，長度分別為 R、r，因此張成水平切平面 z = 0。</p>
    <p>沿黃色圓，向上單位法向量固定為 (0, 0, 1)，所以圓周方向的主曲率為 0。另一個主方向沿半徑 r 的豎直截面圓，主曲率為 1/r = 2.5。因此 K = 0，整個相切圓都是拋物點。</p>
  </> : <p>在 y=0 時，曲面高度與平面相同，且沿 x 軸的切平面皆為 z=0。曲線方向的法向量不變，因此形狀算子在曲線切向量方向的作用為零。</p>}</div></section>
  <aside className="results-column"><div className="section-kicker">03 / CURVATURE RESULT</div><h2>曲線上的點型</h2><div className="classification"><span>POINT CLASSIFICATION</span><b>{result.classification}</b></div><div className="metric-grid"><Metric label="主曲率 κ₁" value={fmt(result.k1)}/><Metric label="主曲率 κ₂" value={fmt(result.k2)}/><Metric label="平均曲率 H" value={fmt(result.H)}/><Metric label="高斯曲率 K" value={fmt(result.K)}/></div><Matrix title={torus ? "形狀算子 S（圓周、截面方向）" : "形狀算子 S = I⁻¹II"} values={[result.shape[0][0],result.shape[0][1],result.shape[1][0],result.shape[1][1]]}/><div className="verification"><div><b>定理結論</b><span className="verified">● 符合</span></div><p>{planar?'κ₁ = κ₂ = 0':'一個主曲率為 0，另一個不為 0'}</p><small>{planar?'兩個主曲率皆為零，因此是平坦點。':'恰有一個主曲率為零，因此是拋物點。'}</small></div></aside>
 </section></>
}
function PointPage(){
 const [model,setModel]=useState<PresetId>('elliptic')
 const [k1,setK1]=useState(2),[k2,setK2]=useState(2)
 const heightFn=useMemo(()=>(x:number,y:number)=>.5*(k1*x*x+k2*y*y),[k1,k2])
 const result=useMemo(()=>calculateGeometry('custom',0,0,k1,k2),[k1,k2])
 const choose=(id:PresetId)=>{setModel(id);setK1(presets[id].k1);setK2(presets[id].k2)}
 const type=result.classification
 return <><section className="hero"><div className="eyebrow"><span/> DIFFERENTIAL GEOMETRY · POINT CLASSIFICATION</div><h1>認識曲面上的<em>四種點型。</em></h1><p>調整兩個主曲率，觀察曲面形狀與點型分類如何改變。</p></section>
 <section className="workspace"><aside className="sidebar"><div className="section-kicker">01 / POINT TYPE PRESETS</div><h2>選擇預設點型</h2><div className="model-list">{pointTypes.map((id,i)=><button key={id} onClick={()=>choose(id)} className={model===id?'model-card selected':'model-card'}><span className="model-number">0{i+1}</span><span className="model-copy"><b>{presets[id].name}</b><small>κ₁={presets[id].k1}, κ₂={presets[id].k2}</small></span><span className="select-mark">{model===id?'●':'○'}</span></button>)}</div><div className="parameter"><div className="parameter-head"><label>主曲率 k₁</label><b>{k1.toFixed(1)}</b></div><input aria-label="主曲率 k1" type="range" min="-3" max="3" step=".1" value={k1} onChange={e=>setK1(Number(e.target.value))}/><div className="range-labels"><span>−3</span><span>0</span><span>3</span></div></div><div className="parameter"><div className="parameter-head"><label>主曲率 k₂</label><b>{k2.toFixed(1)}</b></div><input aria-label="主曲率 k2" type="range" min="-3" max="3" step=".1" value={k2} onChange={e=>setK2(Number(e.target.value))}/><div className="range-labels"><span>−3</span><span>0</span><span>3</span></div></div><button className="icon-button reset-curvature" onClick={()=>choose('elliptic')}><RotateCcw size={15}/> 重設為 Elliptic</button><div className="theorem-note"><div className="note-icon"><ArrowLeftRight size={17}/></div><div><b>即時互動</b><p>滑桿直接設定原點的兩個主曲率，曲面及右側數值會同步更新。</p></div></div></aside>
 <section className="visual-column"><div className="panel-heading"><div><div className="section-kicker">02 / 3D VISUALIZATION</div><h2>曲面與觀察點</h2></div></div><CanvasPanel><Surface heightFn={heightFn}/><PointMarker/></CanvasPanel><div className="canvas-legend static-legend"><span><i className="blue-dot"/> 曲面</span><span><i className="gold-line"/> 觀察點（原點）</span></div><div className="equation-strip"><span className="equation-label">SURFACE</span><strong>z = ½({fmt(k1)}x² + {fmt(k2)}y²)</strong><span className="equation-divider"/><span className="equation-label">POINT</span><strong>(0, 0, 0)</strong></div><p className="model-description">在原點，第一基本形式為單位矩陣，第二基本形式的對角元素即為 k₁、k₂，因此可直接控制兩個主曲率。</p></section>
 <aside className="results-column"><div className="section-kicker">03 / CURVATURE ANALYSIS</div><h2>曲率分析</h2><div className="classification"><span>POINT TYPE</span><b>{type}</b></div><div className="metric-grid"><Metric label="主曲率 κ₁" value={fmt(result.k1)}/><Metric label="主曲率 κ₂" value={fmt(result.k2)}/><Metric label="平均曲率 H" value={fmt(result.H)}/><Metric label="高斯曲率 K" value={fmt(result.K)}/></div><Matrix title="第一基本形式 I" values={[result.E,result.F,result.F,result.G]}/><Matrix title="第二基本形式 II" values={[result.e,result.f,result.f,result.g]}/><Matrix title="形狀算子 S = I⁻¹II" values={[result.shape[0][0],result.shape[0][1],result.shape[1][0],result.shape[1][1]]}/><div className="verification"><div><b>分類依據</b><span className="verified">● 即時更新</span></div><p>K = κ₁ × κ₂ = {fmt(result.K)}</p><small>{type==='Elliptic'?'兩個主曲率同號，K > 0。':type==='Hyperbolic'?'兩個主曲率異號，K < 0。':type==='Parabolic'?'恰有一個主曲率為零，K = 0。':'兩個主曲率皆為零，K = 0。'}</small></div></aside></section></>
}

const formModels = [
 {id:'elliptic' as const,label:'Elliptic',equation:'z = x² + y²'},
 {id:'hyperbolic' as const,label:'Hyperbolic',equation:'z = x² − y²'},
 {id:'parabolic' as const,label:'Parabolic',equation:'z = y²'},
 {id:'planar' as const,label:'Planar',equation:'z = x⁴ + y⁴'},
 {id:'custom' as const,label:'Custom X(u,v)',equation:'自訂參數式'},
]
function FormsPage(){
 const [model,setModel]=useState<ModelId>('elliptic')
 const [x,setX]=useState(0),[y,setY]=useState(0)
 const [expressions,setExpressions]=useState<ParametricExpressions>({x:'u',y:'v',z:'u^2+v^2'})
 const [appliedExpressions,setAppliedExpressions]=useState<ParametricExpressions>({x:'u',y:'v',z:'u^2+v^2'})
 const [constants,setConstants]=useState<ParametricConstants>(DEFAULT_PARAMETRIC_CONSTANTS)
 const [appliedConstants,setAppliedConstants]=useState<ParametricConstants>(DEFAULT_PARAMETRIC_CONSTANTS)
 const [isConfirmed,setIsConfirmed]=useState(true)
 const [inputError,setInputError]=useState('')
 const [mode, setMode] = useState<'numeric' | 'symbolic'>('symbolic')
 const [previewEnabled, setPreviewEnabled] = useState(false)
 const [assumptions, setAssumptions] = useState(realConstants)
 const symbolic = mode === 'symbolic'
 const showPreview = !symbolic || previewEnabled
 const diagnostics = useMemo(
   () => symbolic ? [] : validateParametricExpressions(expressions, constants),
   [symbolic, expressions, constants],
 )
 const activeExpressions = useMemo<ParametricExpressions>(() => model === 'custom'
   ? appliedExpressions
   : { x: 'u', y: 'v', z: model === 'elliptic' ? 'u^2+v^2' : model === 'hyperbolic' ? 'u^2-v^2' : model === 'parabolic' ? 'v^2' : 'u^4+v^4' },
   [model, appliedExpressions],
 )
 const symbolicResult = useMemo(() => {
   if (!symbolic) return null
   try {
     return { value: calculateSymbolicGeometry(activeExpressions, assumptions) }
   } catch (error) {
     return { error: error instanceof Error ? error.message : String(error) }
   }
 }, [symbolic, activeExpressions, assumptions])
 const pointFn = useMemo(
   () => showPreview ? compileParametric(activeExpressions, symbolic ? constants : appliedConstants) : undefined,
   [showPreview, activeExpressions, symbolic, constants, appliedConstants],
 )
 const point = useMemo(() => {
   try { return pointFn?.(x,y) ?? null } catch { return null }
 }, [pointFn,x,y])
 const derivatives = useMemo(() => {
   if (symbolic || !pointFn) return null
   try { return calculateParametricDerivatives(pointFn,x,y) } catch { return null }
 }, [symbolic,pointFn,x,y])
 const result = useMemo(() => {
   if (symbolic || !pointFn) return null
   try { return calculateParametricGeometry(pointFn,x,y) } catch { return null }
 }, [symbolic,pointFn,x,y])
 const heightFn=useMemo(()=> (u:number,v:number)=>{
  if(model==='elliptic')return u*u+v*v
  if(model==='hyperbolic')return u*u-v*v
  if(model==='parabolic')return v*v
  return u**4+v**4
 },[model])
 const confirm=()=>{
  try{
   if(diagnostics.length){setInputError('請先修正公式錯誤，再確認計算。');return}
   if (symbolic) {
     calculateSymbolicGeometry(expressions, assumptions)
   } else {
     compileParametric(expressions, constants)(x,y)
   }
   setAppliedExpressions({...expressions})
   setAppliedConstants({...constants})
   setModel('custom')
   setIsConfirmed(true)
   setInputError('')
  }catch(error){setInputError(error instanceof Error?error.message:'參數式格式錯誤')}
 }
 const vector=(v:number[]|undefined)=>v?v.map(fmt).join(', '):'—'
 return <><section className="hero"><div className="eyebrow"><span/> DIFFERENTIAL GEOMETRY · FUNDAMENTAL FORMS</div><h1>計算曲面的<em>基本形式。</em></h1><p>輸入參數化曲面，確認後依序計算一階與二階偏導數，再代入第一、第二基本形式。</p></section>
 <section className="forms-layout forms-layout-revised">
  <section className="visual-column forms-visual"><div className="panel-heading"><div><div className="section-kicker">01 / SURFACE PREVIEW</div><h2>曲面與計算位置</h2></div></div>{showPreview ? <><CanvasPanel><Surface heightFn={heightFn} pointFn={pointFn}/>{point && <mesh position={point}><sphereGeometry args={[.055,24,24]}/><meshStandardMaterial color="#f7bd58" emissive="#8a5a16" emissiveIntensity={.8}/></mesh>}</CanvasPanel>{!point && <p className="input-error">目前預覽數值在此點沒有有限的實數座標。</p>}<div className="canvas-legend static-legend"><span><i className="blue-dot"/> 曲面</span><span><i className="gold-line"/> 計算點</span></div><p className="model-description">黃色標記是目前計算點。可拖曳 3D 視圖旋轉曲面，並使用下方控制項改變參數位置。</p></> : <p className="model-description">可在參數常數區開啟 3D 預覽。</p>}</section>
  <aside className="forms-equation"><div className="section-kicker">02 / PARAMETRIC SURFACE</div><h2>自行輸入 X(u,v)</h2><div className="parametric-inputs">{(['x','y','z'] as const).map(coordinate=>{const diagnostic=diagnostics.find(item=>item.coordinate===coordinate);return <div className="expression-field" key={coordinate}><label htmlFor={`expr-${coordinate}`}>{coordinate}(u,v)</label><div className="expression-control"><input id={`expr-${coordinate}`} className={diagnostic?'expression-invalid':''} aria-invalid={!!diagnostic} value={expressions[coordinate]} onChange={e=>{setExpressions(p=>({...p,[coordinate]:e.target.value}));setIsConfirmed(false);setInputError('')}}/><span className={diagnostic?'syntax-indicator syntax-error':'syntax-indicator syntax-valid'}>{diagnostic?'錯誤':symbolic?'':'語法 OK'}</span></div>{diagnostic&&<div className="syntax-diagnostic"><b>{coordinate}(u,v)：</b>{diagnostic.message}{diagnostic.position!==undefined&&<><p>錯誤位置：第 {diagnostic.position} 個字元</p><code>{diagnostic.expression}</code><code>{' '.repeat(Math.max(0,diagnostic.position-1))}↑</code></>}</div>}</div>})}</div><div className="constant-settings"><div className="constant-settings-title"><b>參數常數</b><small>可在公式中使用 a、b、c</small></div>
  <label className="field-label" htmlFor="calculation-mode">運算模式</label>
  <select id="calculation-mode" className="form-select" value={mode} onChange={event=>{
    const nextMode = event.target.value === 'symbolic' ? 'symbolic' : 'numeric'
    if (nextMode === 'numeric' && constants !== appliedConstants &&
        (constants.a !== appliedConstants.a || constants.b !== appliedConstants.b || constants.c !== appliedConstants.c)) {
      setIsConfirmed(false)
    }
    setMode(nextMode)
    setInputError('')
  }}>
    <option value="symbolic">符號運算（未知數）</option>
    <option value="numeric">數值運算</option>
  </select>
  {symbolic && <>
    <p>直接在公式使用 a、b、c 即可。預設將它們視為任意實數常數。</p>
    <label><input type="checkbox" checked={previewEnabled} onChange={event=>setPreviewEnabled(event.target.checked)}/> 開啟 3D 預覽</label>
    {previewEnabled && <p>以下數值只用於 3D 預覽。</p>}
  </>}
  {showPreview && <div className="constant-inputs">{(['a','b','c'] as const).map(key=><label key={key}>{key}<input type="number" step="any" value={constants[key]} onChange={e=>{setConstants(p=>({...p,[key]:Number(e.target.value)}));if(!symbolic)setIsConfirmed(false);setInputError('')}}/></label>)}</div>}
  {symbolic && <details className="symbolic-options"><summary>參數假設（選填）</summary><div className="symbolic-assumptions">{(['a','b','c'] as const).map(key =>
    <label key={key}>{key} 的假設
      <select className="form-select" value={assumptions[key]} onChange={event=>{
        const assumption = event.target.value as typeof assumptions[typeof key]
        setAssumptions(previous=>({...previous,[key]:assumption}))
      }}>
        {Object.entries(assumptionLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select>
    </label>
  )}</div></details>}
  </div><div className={diagnostics.length?'syntax-summary has-errors':'syntax-summary'}><span>{diagnostics.length?`發現 ${diagnostics.length} 個公式錯誤`:symbolic?'確認後計算符號公式':'三個座標函數語法檢查通過'}</span><small>{diagnostics.length?'請依照欄位提示修正錯誤位置。':'使用 u、v 與常數 a、b、c；按確認後才會更新曲面與偏導數。'}</small></div><button className="confirm-calculate" onClick={confirm} disabled={diagnostics.length>0}><Calculator size={15}/> 確認並計算</button>{inputError&&<p className="input-error">{inputError}</p>}{!isConfirmed&&<p className="pending-note">參數式已修改，請按「確認並計算」套用並重新計算。</p>}<div className="theorem-note"><div className="note-icon"><BookOpen size={17}/></div><div><b>參數化表示</b><p>可輸入三個座標函數；支援 + − * / ^、括號及 sin、cos、exp、sqrt、log 等函數。輸入例如 a*u、b*v、c*u^2。</p></div></div></aside>
  <aside className="sidebar forms-controls"><div className="section-kicker">03 / INPUT CONTROLS</div><h2>設定曲面與位置</h2><label className="field-label" htmlFor="form-model">曲面範例</label><select id="form-model" className="form-select" value={model} onChange={e=>{setModel(e.target.value as ModelId);setIsConfirmed(true);setInputError('')}}>{formModels.map(m=><option key={m.id} value={m.id}>{m.label} · {m.equation}</option>)}</select>{showPreview && <><div className="form-control-pair"><div className="parameter"><div className="parameter-head"><label htmlFor="form-x">參數 u</label><b>{x.toFixed(2)}</b></div><input id="form-x" type="range" min="-1.2" max="1.2" step=".05" value={x} onChange={e=>setX(Number(e.target.value))}/><div className="range-labels"><span>−1.2</span><span>0</span><span>1.2</span></div></div><div className="parameter"><div className="parameter-head"><label htmlFor="form-y">參數 v</label><b>{y.toFixed(2)}</b></div><input id="form-y" type="range" min="-1.2" max="1.2" step=".05" value={y} onChange={e=>setY(Number(e.target.value))}/><div className="range-labels"><span>−1.2</span><span>0</span><span>1.2</span></div></div></div><button className="icon-button reset-curvature" onClick={()=>{setX(0);setY(0)}}><RotateCcw size={15}/> 重設觀察點</button></>}</aside>
  <aside className="results-column forms-results"><div className="section-kicker">04 / FUNDAMENTAL FORMS</div><h2>偏導數與第一、第二基本形式</h2>
   {symbolic ? <>
     {!isConfirmed && <p className="pending-note">顯示上次確認的公式。</p>}
     {symbolicResult?.value ? <SymbolicResults result={symbolicResult.value} assumptions={assumptions}/>
       : <p className="input-error" role="status">目前公式無法進行符號計算。{symbolicResult?.error}</p>}
   </> : <>
   <div className="derivative-sequence"><div className="derivative-heading"><b>步驟 1–5｜依序計算偏導數</b><span>{isConfirmed?'已確認計算':'顯示上次確認結果'}</span></div>{[['1','Xᵤ','∂X / ∂u',derivatives?.xu],['2','Xᵥ','∂X / ∂v',derivatives?.xv],['3','Xᵤᵤ','∂²X / ∂u²',derivatives?.xuu],['4','Xᵤᵥ','∂²X / ∂u∂v',derivatives?.xuv],['5','Xᵥᵥ','∂²X / ∂v²',derivatives?.xvv]].map(([n,symbol,formula,value])=><div className="derivative-row" key={String(n)}><span className="derivative-number">{n}</span><b>{symbol}</b><small>{formula}</small><code>({vector(value as number[]|undefined)})</code></div>)}</div>
   {result?<><div className="derivative-heading substitute-heading"><b>步驟 6｜代入基本形式公式</b><span>I、II 即時更新</span></div><div className="form-result-block"><div className="form-result-title"><b>第一基本形式</b><span>First Fundamental Form</span></div><div className="form-matrix"><span>{fmt(result.E)}</span><span>{fmt(result.F)}</span><span>{fmt(result.F)}</span><span>{fmt(result.G)}</span></div><small>I = E du² + 2F dudv + G dv²</small></div><div className="form-result-block"><div className="form-result-title"><b>第二基本形式</b><span>Second Fundamental Form</span></div><div className="form-matrix"><span>{fmt(result.e)}</span><span>{fmt(result.f)}</span><span>{fmt(result.f)}</span><span>{fmt(result.g)}</span></div><small>II = e du² + 2f dudv + g dv²</small></div><div className="form-coeff-grid"><Metric label="E = ⟨Xᵤ, Xᵤ⟩" value={fmt(result.E)}/><Metric label="F = ⟨Xᵤ, Xᵥ⟩" value={fmt(result.F)}/><Metric label="G = ⟨Xᵥ, Xᵥ⟩" value={fmt(result.G)}/><Metric label="e = ⟨Xᵤᵤ, N⟩" value={fmt(result.e)}/><Metric label="f = ⟨Xᵤᵥ, N⟩" value={fmt(result.f)}/><Metric label="g = ⟨Xᵥᵥ, N⟩" value={fmt(result.g)}/></div><div className="form-result-block shape-result"><div className="form-result-title"><b>形狀算子</b><span>S = I⁻¹II</span></div><div className="form-matrix"><span>{fmt(result.shape[0][0])}</span><span>{fmt(result.shape[0][1])}</span><span>{fmt(result.shape[1][0])}</span><span>{fmt(result.shape[1][1])}</span></div></div><div className="verification"><div><b>曲率與分類</b><span className="verified">● 計算完成</span></div><p>κ₁={fmt(result.k1)}　κ₂={fmt(result.k2)}</p><p>H={fmt(result.H)}　K={fmt(result.K)}</p><small>Point Type：{result.classification}</small></div></>:<div className="input-error">目前參數點無法計算，請檢查參數式與正則性。</div>}
   </>}
  </aside>
 </section></>
}
export default function App(){
 const [page,setPage]=useState<Page>('theorem')
 return <main className="shell"><Header/><Tabs page={page} setPage={setPage}/>{page==='theorem'?<TheoremPage/>:page==='points'?<PointPage/>:<FormsPage/>}<footer><span>DIFFERENTIAL GEOMETRY EXPLORER</span><span>向上單位法向量 · Shape operator convention: S = −dN</span><span>Built for mathematical exploration</span></footer></main>
}
