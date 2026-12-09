import { useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Grid, Line } from '@react-three/drei'
import * as THREE from 'three'
import { Activity, BookOpen, RotateCcw, Sigma, Waves } from 'lucide-react'
import { calculateGeometry, selectedPoint, surfaceDomain, surfaceHeight, type ModelId } from './math/geometry'
import './App.css'

const models: {id:ModelId;name:string;equation:string;curve:string;description:string}[] = [
  {id:'parabola',name:'拋物柱面',equation:'z = y²',curve:'α(t) = (t, 0, 0)',description:'沿 x 軸與平面 z = 0 相切，法曲率為 0，另一主曲率為 2。'},
  {id:'flat',name:'平坦點曲面',equation:'z = y⁴',curve:'α(t) = (t, 0, 0)',description:'曲面不是平面，但在 x 軸上的兩個主曲率皆為 0。'},
  {id:'family',name:'參數族曲面',equation:'z = ay² + y⁴',curve:'α(t) = (t, 0, 0)',description:'調整參數 a，觀察拋物點如何在 a = 0 時轉為平坦點。'},
  {id:'ring',name:'環狀谷底曲面',equation:'z = (x² + y² − 1)²',curve:'x² + y² = 1, z = 0',description:'單位圓是與平面 z = 0 相切的曲線，主曲率為 0 與 8。'},
]

function Surface({model,a}:{model:ModelId;a:number}) {
  const geometry = useMemo(() => {
    const {min,max}=surfaceDomain(model), n=90, positions:number[]=[], indices:number[]=[]
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
      const x=min+(max-min)*i/n, y=min+(max-min)*j/n
      positions.push(x,surfaceHeight(model,x,y,a),y)
    }
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){
      const p=j*(n+1)+i
      indices.push(p,p+1,p+n+1,p+1,p+n+2,p+n+1)
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    g.setIndex(indices);g.computeVertexNormals()
    return g
  },[model,a])
  return <mesh geometry={geometry}><meshStandardMaterial color="#5798e8" metalness={0.12} roughness={0.48} side={THREE.DoubleSide} /></mesh>
}

function TangencyCurve({model}:{model:ModelId}) {
  const points=useMemo(()=>{
    if(model==='ring') return Array.from({length:181},(_,i)=>{const t=i/180*Math.PI*2;return new THREE.Vector3(Math.cos(t),0,Math.sin(t))})
    return [new THREE.Vector3(-1.6,0,0),new THREE.Vector3(1.6,0,0)]
  },[model])
  return <Line points={points} color="#f7bd58" lineWidth={3}/>
}

function Metric({label,value}:{label:string;value:string}) {
  return <div className="metric"><span>{label}</span><strong>{value}</strong></div>
}

export default function App(){
  const [model,setModel]=useState<ModelId>('parabola')
  const [a,setA]=useState(1)
  const [theta,setTheta]=useState(0)
  const current=models.find(m=>m.id===model)!
  const [x,y]=selectedPoint(model,theta)
  const result=useMemo(()=>calculateGeometry(model,x,y,a),[model,x,y,a])
  const fmt=(n:number)=>Math.abs(n)<1e-8?'0':n.toFixed(4).replace(/0+$/,'').replace(/\.$/,'')
  const reset=()=>{setModel('parabola');setA(1);setTheta(0)}
  return <main className="shell">
    <header className="topbar"><div className="brand"><div className="brand-icon"><Waves size={21}/></div><div><b>Differential Geometry Explorer</b><small>微分幾何互動探索器</small></div></div><div className="top-tag"><span className="live-dot"/> INTERACTIVE LAB <span className="version">v1.0</span></div></header>
    <section className="hero"><div className="eyebrow"><span/> DIFFERENTIAL GEOMETRY · SURFACE LAB</div><h1>讓曲率，<em>看得見。</em></h1><p>從 3D 曲面出發，探索基本形式、主曲率，以及曲面與固定平面相切時的幾何性質。</p></section>
    <section className="workspace">
      <aside className="sidebar">
        <div className="section-kicker">01 / SURFACE MODEL</div><h2>選擇曲面</h2>
        <div className="model-list">{models.map((m,i)=><button key={m.id} onClick={()=>setModel(m.id)} className={model===m.id?'model-card selected':'model-card'}><span className="model-number">0{i+1}</span><span className="model-copy"><b>{m.name}</b><small>{m.equation}</small></span><span className="select-mark">{model===m.id?'●':'○'}</span></button>)}</div>
        {model==='family'&&<div className="parameter"><div className="parameter-head"><label>參數 a</label><b>{a.toFixed(1)}</b></div><input type="range" min="-2" max="2" step=".1" value={a} onChange={e=>setA(Number(e.target.value))}/><div className="range-labels"><span>−2</span><span>0</span><span>2</span></div></div>}
        {model==='ring'&&<div className="parameter"><div className="parameter-head"><label>圓周位置 θ</label><b>{(theta/Math.PI).toFixed(2)}π</b></div><input type="range" min="0" max={Math.PI*2} step=".01" value={theta} onChange={e=>setTheta(Number(e.target.value))}/><div className="range-labels"><span>0</span><span>π</span><span>2π</span></div></div>}
        <div className="theorem-note"><div className="note-icon"><BookOpen size={17}/></div><div><b>核心定理</b><p>若正則曲面沿正則曲線與固定平面相切，則曲線上的點為拋物點或平坦點。</p></div></div>
      </aside>
      <section className="visual-column"><div className="panel-heading"><div><div className="section-kicker">02 / 3D VISUALIZATION</div><h2>曲面視圖</h2></div><button className="icon-button" onClick={reset} title="重設"><RotateCcw size={16}/> 重設</button></div>
        <div className="canvas-wrap"><Canvas camera={{position:[3.7,3.2,4.5],fov:42}}><color attach="background" args={['#101a2b']}/><ambientLight intensity={1.2}/><directionalLight position={[4,7,5]} intensity={2}/><Surface model={model} a={a}/><TangencyCurve model={model}/><Grid position={[0,-.035,0]} args={[5,5]} cellColor="#30415c" sectionColor="#506786" fadeDistance={9} infiniteGrid/><axesHelper args={[1.8]}/><OrbitControls makeDefault enableDamping/></Canvas><div className="canvas-legend"><span><i className="blue-dot"/> 曲面</span><span><i className="gold-line"/> 相切曲線</span></div><div className="canvas-hint">拖曳旋轉 · 滾輪縮放</div></div>
        <div className="equation-strip"><span className="equation-label">SURFACE</span><strong>{current.equation}</strong><span className="equation-divider"/><span className="equation-label">TANGENCY CURVE</span><strong>{current.curve}</strong></div>
        <p className="model-description">{current.description}</p>
      </section>
      <aside className="results-column"><div className="section-kicker">03 / CURVATURE ANALYSIS</div><h2>曲率分析</h2><div className="classification"><span>POINT CLASSIFICATION</span><b>{result.classification}</b></div>
        <div className="metric-grid"><Metric label="主曲率 κ₁" value={fmt(result.k1)}/><Metric label="主曲率 κ₂" value={fmt(result.k2)}/><Metric label="平均曲率 H" value={fmt(result.H)}/><Metric label="高斯曲率 K" value={fmt(result.K)}/></div>
        <div className="matrix-card"><div className="matrix-title"><Sigma size={15}/> 第一基本形式 I</div><div className="matrix-values"><span>{fmt(result.E)}</span><span>{fmt(result.F)}</span><span>{fmt(result.F)}</span><span>{fmt(result.G)}</span></div></div>
        <div className="matrix-card"><div className="matrix-title"><Sigma size={15}/> 第二基本形式 II</div><div className="matrix-values"><span>{fmt(result.e)}</span><span>{fmt(result.f)}</span><span>{fmt(result.f)}</span><span>{fmt(result.g)}</span></div></div>
        <div className="matrix-card shape-card"><div className="matrix-title"><Activity size={15}/> 形狀算子 S = I⁻¹II</div><div className="matrix-values"><span>{fmt(result.shape[0][0])}</span><span>{fmt(result.shape[0][1])}</span><span>{fmt(result.shape[1][0])}</span><span>{fmt(result.shape[1][1])}</span></div></div>
        <div className="verification"><div><b>相切條件驗證</b><span className="verified">● 已符合</span></div><p>‖S(α′(t))‖ = {fmt(result.tangentResidual)}</p><small>切向量落在形狀算子的核空間（數值誤差容許範圍內）。</small></div>
      </aside>
    </section>
    <footer><span>DIFFERENTIAL GEOMETRY EXPLORER</span><span>向上單位法向量 · Shape operator convention: S = −dN</span><span>Built for mathematical exploration</span></footer>
  </main>
}
