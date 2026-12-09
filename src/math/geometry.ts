export type ModelId = 'elliptic' | 'hyperbolic' | 'parabolic' | 'planar' | 'custom'
export interface GeometryResult {
 E:number;F:number;G:number;e:number;f:number;g:number
 k1:number;k2:number;H:number;K:number
 shape:[[number,number],[number,number]]
 classification:'Elliptic'|'Hyperbolic'|'Parabolic'|'Planar'
}
export function calculateGeometry(model:ModelId,x:number,y:number,a=0,b=0):GeometryResult {
 let fx=0,fy=0,fxx=0,fxy=0,fyy=0
 if(model==='elliptic'){fx=2*x;fy=2*y;fxx=2;fyy=2}
 else if(model==='hyperbolic'){fx=2*x;fy=-2*y;fxx=2;fyy=-2}
 else if(model==='parabolic'){fy=2*y;fyy=2}
 else if(model==='planar'){fx=4*x**3;fy=4*y**3;fxx=12*x*x;fyy=12*y*y}
 else {fx=a*x;fy=b*y;fxx=a;fyy=b}
 const W=Math.sqrt(1+fx*fx+fy*fy),E=1+fx*fx,F=fx*fy,G=1+fy*fy
 const e=fxx/W,f=fxy/W,g=fyy/W,detI=E*G-F*F
 const s00=(G*e-F*f)/detI,s01=(G*f-F*g)/detI
 const s10=(-F*e+E*f)/detI,s11=(-F*f+E*g)/detI
 const tr=s00+s11,det=s00*s11-s01*s10,root=Math.sqrt(Math.max(0,tr*tr-4*det))
 const k1=(tr+root)/2,k2=(tr-root)/2,eps=1e-7
 let classification:GeometryResult['classification']
 if(k1*k2>eps)classification='Elliptic'
 else if(k1*k2< -eps)classification='Hyperbolic'
 else if(Math.abs(k1)+Math.abs(k2)<=eps)classification='Planar'
 else classification='Parabolic'
 return {E,F,G,e,f,g,k1,k2,H:(k1+k2)/2,K:k1*k2,shape:[[s00,s01],[s10,s11]],classification}
}
