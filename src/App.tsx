import { useMemo, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Grid } from '@react-three/drei'
import * as THREE from 'three'
import { Activity, BookOpen, RotateCcw, Sigma, Waves } from 'lucide-react'
import { calculateGeometry, surfaceDomain, surfaceHeight, type ModelId } from './math/geometry'
import './App.css'

const models: {id:ModelId;name:string;type:string;equation:string;description:string}[] = [
  {id:'elliptic',name:'橢圓點',type:'ELLIPTIC',equation:'z = x² + y²',description:'原點兩個主曲率同號（κ₁ = 2、κ₂ = 2），因此高斯曲率 K > 0。'},
  {id:'hyperbolic',name:'雙曲點',type:'HYPERBOLIC',equation:'z = x² − y²',description:'原點兩個主曲率異號（κ₁ = 2、κ₂ = −2），因此高斯曲率 K < 0。'},
  {id:'parabolic',name:'拋物點',type:'PARABOLIC',equation:'z = y²',description:'原點恰有一個主曲率為 0，另一個不為 0，因此 K = 0。'},
  {id:'planar',name:'平坦點',type:'PLANAR',equation:'z = x⁴ + y⁴',description:'原點兩個主曲率皆為 0，因此 K = 0；但曲面在原點附近並非平面。'},
]

function Surface({model}:{model:ModelId}) {
  const geometry = useMemo(() => {
    const {min,max}=surfaceDomain(), n=90, positions:number[]=[], indices:number[]=[]
    for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){
      const x=min+(max-min)*i/n, y=min+(max-min)*j/n
      positions.push(x,surfaceHeight(model,x,y),y)
    }
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){
      const p=j*(n+1)+i
      indices.push(p,p+1,p+n+1,p+1,p+n+2,p+n+1)
    }
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
    g.setIndex(indices);g.computeVertexNormals()
    return g
  },[model])
  return <mesh geometry={geometry}><meshStandardMaterial color="#5798e8" metalness={0.12} roughness={0.48} side={THREE.DoubleSide}/></mesh>
}

function ObservationPoint() {
  return <mesh position={[0,0.025,0]}><sphereGeometry args={[0.055,24,24]}/><meshStandardMaterial color="#f7bd58" emissive="#8a5a16" emissiveIntensity={0.8}/></mesh>
}

function Metric({label,value}:{label:string;value:string}) {
  return <div className="metric"><span>{label}</span><strong>{value}</strong></div>
}

export default function App(){
  const [model,setModel]=useState<ModelId>('elliptic')
  const current=models.find(m=>m.id===model)!
  const result=useMemo(()=>calculateGeometry(model,0,0),[model])
  const fmt=(n:number)=>Math.abs(n)<1e-8?'0':n.toFixed(4).replace(/0+$/,'').replace(/\.$/,'')
  const reset=()=>setModel('elliptic')
  return <main className="shell">
    <header className="topbar"><div className="brand"><div className="brand-icon"><Waves size={21}/></div><div><b>Differential Geometry Explorer</b><small>微分幾何互動探索器</small></div></div><div className="top-tag"><span className="live-dot"/> INTERACTIVE LAB <span className="version">v1.1</span></div></header>
    <section className="hero"><div className="eyebrow"><span/> DIFFERENTIAL GEOMETRY · POINT CLASSIFICATION</div><h1>認識曲面上的<em>四種點型。</em></h1><p>透過 3D 曲面與主曲率，互動探索橢圓點、雙曲點、拋物點與平坦點的幾何差異。</p></section>
    <section className="workspace">
      <aside className="sidebar">
        <div className="section-kicker">01 / POINT TYPE</div><h2>選擇點的類型</h2>
        <div className="model-list">{models.map((m,i)=><button key={m.id} onClick={()=>setModel(m.id)} className={model===m.id?'model-card selected':'model-card'}><span className="model-number">0{i+1}</span><span className="model-copy"><b>{m.name}</b><small>{m.type}</small></span><span className="select-mark">{model===m.id?'●':'○'}</span></button>)}</div>
        <div className="theorem-note"><div className="note-icon"><BookOpen size={17}/></div><div><b>分類依據</b><p>由高斯曲率 K = κ₁κ₂ 判斷：K 正為橢圓點、K 負為雙曲點、K 為零時再檢查主曲率是否皆為零。</p></div></div>
      </aside>
      <section className="visual-column"><div className="panel-heading"><div><div className="section-kicker">02 / 3D VISUALIZATION</div><h2>曲面與觀察點</h2></div><button className="icon-button" onClick={reset} title="重設"><RotateCcw size={16}/> 重設</button></div>
        <div className="canvas-wrap"><Canvas camera={{position:[3.7,3.2,4.5],fov:42}}><color attach="background" args={['#101a2b']}/><ambientLight intensity={1.2}/><directionalLight position={[4,7,5]} intensity={2}/><Surface model={model}/><ObservationPoint/><Grid position={[0,-.035,0]} args={[5,5]} cellColor="#30415c" sectionColor="#506786" fadeDistance={9} infiniteGrid/><axesHelper args={[1.8]}/><OrbitControls makeDefault enableDamping/></Canvas><div className="canvas-legend"><span><i className="blue-dot"/> 曲面</span><span><i className="gold-line"/> 觀察點（原點）</span></div><div className="canvas-hint">拖曳旋轉 · 滾輪縮放</div></div>
        <div className="equation-strip"><span className="equation-label">SURFACE</span><strong>{current.equation}</strong><span className="equation-divider"/><span className="equation-label">POINT</span><strong>(0, 0, 0)</strong></div>
        <p className="model-description">{current.description}</p>
      </section>
      <aside className="results-column"><div className="section-kicker">03 / CURVATURE ANALYSIS</div><h2>曲率分析</h2><div className="classification"><span>POINT TYPE</span><b>{result.classification}</b></div>
        <div className="metric-grid"><Metric label="主曲率 κ₁" value={fmt(result.k1)}/><Metric label="主曲率 κ₂" value={fmt(result.k2)}/><Metric label="平均曲率 H" value={fmt(result.H)}/><Metric label="高斯曲率 K" value={fmt(result.K)}/></div>
        <div className="matrix-card"><div className="matrix-title"><Sigma size={15}/> 第一基本形式 I</div><div className="matrix-values"><span>{fmt(result.E)}</span><span>{fmt(result.F)}</span><span>{fmt(result.F)}</span><span>{fmt(result.G)}</span></div></div>
        <div className="matrix-card"><div className="matrix-title"><Sigma size={15}/> 第二基本形式 II</div><div className="matrix-values"><span>{fmt(result.e)}</span><span>{fmt(result.f)}</span><span>{fmt(result.f)}</span><span>{fmt(result.g)}</span></div></div>
        <div className="matrix-card shape-card"><div className="matrix-title"><Activity size={15}/> 形狀算子 S = I⁻¹II</div><div className="matrix-values"><span>{fmt(result.shape[0][0])}</span><span>{fmt(result.shape[0][1])}</span><span>{fmt(result.shape[1][0])}</span><span>{fmt(result.shape[1][1])}</span></div></div>
        <div className="verification"><div><b>分類驗證</b><span className="verified">● 已計算</span></div><p>K = κ₁ × κ₂ = {fmt(result.K)}</p><small>{result.classification==='Elliptic'?'兩個主曲率同號。':result.classification==='Hyperbolic'?'兩個主曲率異號。':result.classification==='Parabolic'?'一個主曲率為零，另一個不為零。':'兩個主曲率皆為零。'}</small></div>
      </aside>
    </section>
    <footer><span>DIFFERENTIAL GEOMETRY EXPLORER</span><span>向上單位法向量 · Shape operator convention: S = −dN</span><span>Built for mathematical exploration</span></footer>
  </main>
}
