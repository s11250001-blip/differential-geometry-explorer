import { compile } from 'mathjs'
import type { GeometryResult } from './geometry'

export type ParametricExpressions = { x:string; y:string; z:string }
export type ParametricDerivatives = { xu:number[]; xv:number[]; xuu:number[]; xuv:number[]; xvv:number[] }
export function compileParametric(expressions:ParametricExpressions) {
  const compiled = { x: compile(expressions.x), y: compile(expressions.y), z: compile(expressions.z) }
  return (u:number,v:number):[number,number,number] => {
    const scope={u,v}
    const point=[compiled.x.evaluate(scope),compiled.y.evaluate(scope),compiled.z.evaluate(scope)]
    if(point.some(value=>typeof value!=='number'||!Number.isFinite(value))) throw new Error('Expression must evaluate to finite real numbers.')
    return point as [number,number,number]
  }
}
export function calculateParametricDerivatives(point:(u:number,v:number)=>[number,number,number],u:number,v:number):ParametricDerivatives {
  const h=1e-4
  const p=point(u,v),pu=point(u+h,v),mu=point(u-h,v),pv=point(u,v+h),mv=point(u,v-h)
  const puv1=point(u+h,v+h),puv2=point(u+h,v-h),puv3=point(u-h,v+h),puv4=point(u-h,v-h)
  const sub=(a:number[],b:number[])=>a.map((n,i)=>n-b[i])
  const scale=(a:number[],s:number)=>a.map(n=>n*s)
  return {
    xu:scale(sub(pu,mu),1/(2*h)),
    xv:scale(sub(pv,mv),1/(2*h)),
    xuu:scale(sub(sub(pu,p.map(n=>2*n)),mu),1/(h*h)),
    xuv:scale(sub(sub(puv1,puv2),sub(puv3,puv4)),1/(4*h*h)),
    xvv:scale(sub(sub(pv,p.map(n=>2*n)),mv),1/(h*h)),
  }
}
export function calculateParametricGeometry(point:(u:number,v:number)=>[number,number,number],u:number,v:number):GeometryResult {
  const {xu,xv,xuu,xuv,xvv}=calculateParametricDerivatives(point,u,v)
  const dot=(a:number[],b:number[])=>a.reduce((s,n,i)=>s+n*b[i],0)
  const cross=(a:number[],b:number[])=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const scale=(a:number[],s:number)=>a.map(n=>n*s)
  const raw=cross(xu,xv),norm=Math.sqrt(dot(raw,raw))
  if(norm<1e-10) throw new Error('This parameter point is singular: Xu × Xv = 0.')
  const n=scale(raw,1/norm)
  const E=dot(xu,xu),F=dot(xu,xv),G=dot(xv,xv),e=dot(xuu,n),f=dot(xuv,n),g=dot(xvv,n)
  const detI=E*G-F*F
  if(Math.abs(detI)<1e-12) throw new Error('The first fundamental form is singular at this parameter point.')
  const s00=(G*e-F*f)/detI,s01=(G*f-F*g)/detI,s10=(-F*e+E*f)/detI,s11=(-F*f+E*g)/detI
  const tr=s00+s11,det=s00*s11-s01*s10,disc=Math.sqrt(Math.max(0,tr*tr-4*det))
  const k1=(tr+disc)/2,k2=(tr-disc)/2,eps=1e-7
  let classification:GeometryResult['classification']
  if(k1*k2>eps)classification='Elliptic'
  else if(k1*k2< -eps)classification='Hyperbolic'
  else if(Math.abs(k1)+Math.abs(k2)<=eps)classification='Planar'
  else classification='Parabolic'
  return {E,F,G,e,f,g,k1,k2,H:(k1+k2)/2,K:k1*k2,shape:[[s00,s01],[s10,s11]],classification}
}
