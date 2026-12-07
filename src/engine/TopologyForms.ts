import * as T from 'three';
import type { FormName } from '../state/params';
const TAU=2*Math.PI;
const NAMES=['Hopf Fiber Cathedral','Clifford Torus Projection','Superformula Organism','Lorenz Silk Relic','Dini Spiral Shell','Penta-Braided Knot'] as const;
type NativeName=typeof NAMES[number];
export function isTopologyForm(name:FormName):name is NativeName {
 return (NAMES as readonly string[]).includes(name);
}
type Surface=(u:number,v:number)=>T.Vector3;
// The sample grid may wrap along either axis. Open boundaries retain their topology.
function surface(fn:Surface,nu:number,nv:number,wrapU:boolean,wrapV:boolean):T.BufferGeometry{
 const rows=wrapU?nu:nu+1,cols=wrapV?nv:nv+1;
 const pos:number[]=[],idx:number[]=[];
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const p=fn(i/nu,j/nv);pos.push(p.x,p.y,p.z);
 }
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const a=i*cols+j,b=((i+1)%rows)*cols+j,c=((i+1)%rows)*cols+(j+1)%cols,d=i*cols+(j+1)%cols;
  idx.push(a,b,d,b,c,d);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function add(group:T.Group,mat:T.ShaderMaterial,g:T.BufferGeometry){group.add(new T.Mesh(g,mat));}
function tube(group:T.Group,mat:T.ShaderMaterial,points:T.Vector3[],radius:number,closed:boolean,segments:number,sides=12){
 const curve=new T.CatmullRomCurve3(points,closed,'centripetal');
 add(group,mat,new T.TubeGeometry(curve,segments,radius,sides,closed));
 if(!closed){
  const cap=new T.SphereGeometry(radius,12,8);
  for(const p of [points[0],points[points.length-1]]){const mesh=new T.Mesh(cap,mat);mesh.position.copy(p);group.add(mesh);}
 }
}
function loop(fn:(a:number)=>T.Vector3,count=96):T.Vector3[]{
 return Array.from({length:count},(_,i)=>fn(TAU*i/count));
}
// Stereographic projection from S^3. Complex pair (z1,z2), real w=Im(z2).
function project(x:number,y:number,z:number,w:number):T.Vector3{
 const den=1-w;return new T.Vector3(x/den,y/den,z/den);
}
// True Hopf circles: multiply both complex coordinates by a common unit complex number.
// Choose the base points away from the projection pole to bound the sculpture.
function hopf(group:T.Group,mat:T.ShaderMaterial){
 for(let i=0;i<13;i++){
  const phi=TAU*i/13,eta=.38+.14*Math.sin(3*phi);
  const a=Math.cos(eta),b=Math.sin(eta);
  const pts=loop(t=>project(a*Math.cos(t),a*Math.sin(t),b*Math.cos(t+phi),b*Math.sin(t+phi)));
  tube(group,mat,pts,.064,true,112,12);
 }
}
// The Clifford torus is a product of two circles in S^3. Stereographic projection
// alone is a torus; rotate its 4D embedding and impose periodic lobing for a sculptural variant.
function clifford(group:T.Group,mat:T.ShaderMaterial){
 add(group,mat,surface((u,v)=>{
  const a=u*TAU,b=v*TAU,eta=Math.PI/4+.075*Math.sin(3*a-2*b)+.035*Math.cos(5*b);
  const x=Math.cos(eta)*Math.cos(a),y=Math.cos(eta)*Math.sin(a);
  const z=Math.sin(eta)*Math.cos(b),w=Math.sin(eta)*Math.sin(b);
  // An orthographic 4D projection with bounded denominator keeps every point finite.
  const angle=.48,X=x*Math.cos(angle)-w*Math.sin(angle),W=x*Math.sin(angle)+w*Math.cos(angle);
  const angle2=.34,Y=y*Math.cos(angle2)-z*Math.sin(angle2),Z=y*Math.sin(angle2)+z*Math.cos(angle2);
  const perspective=1/(1.65-W);
  return new T.Vector3(X*perspective,Y*perspective,Z*perspective);
 },144,96,true,true));
}
function superRadius(a:number,m:number,n1:number,n2:number,n3:number):number{
 return Math.pow(Math.pow(Math.abs(Math.cos(m*a/4)),n2)+Math.pow(Math.abs(Math.sin(m*a/4)),n3),-1/n1);
}
function organism(group:T.Group,mat:T.ShaderMaterial){
 // Start with an indexed sphere so polar vertices and normal orientation are well-behaved.
 const g=new T.SphereGeometry(1,128,96);
 const p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const theta=Math.atan2(z,x),lat=Math.asin(Math.max(-1,Math.min(1,y)));
  // Fade longitude-dependent structure at poles to avoid seam spikes.
  const polar=Math.cos(lat),a=superRadius(theta,10,.72,1.45,1.45),b=superRadius(lat,8,1.3,2.8,2.8);
  const r=b*(1+polar*polar*(a-1))*(1+.13*polar*polar*Math.cos(9*theta+4*lat));
  p.setXYZ(i,x*r,y*r*1.16,z*r);
 }
 g.computeVertexNormals();g.computeBoundingSphere();add(group,mat,g);
}
// Integrate the actual Lorenz differential equations with fixed RK4 steps.
// A finite open trajectory is a sculptural record, not an artificially closed attractor.
type XYZ=[number,number,number];
function lorenz(group:T.Group,mat:T.ShaderMaterial){
 const f=([x,y,z]:XYZ):XYZ=>[10*(y-x),x*(28-z)-y,x*y-(8/3)*z];
 const plus=(a:XYZ,b:XYZ,k:number):XYZ=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
 const dt=.009;let p:XYZ=[.1,.3,.2];const pts:T.Vector3[]=[];
 for(let i=0;i<4400;i++){
  const a=f(p),b=f(plus(p,a,dt/2)),c=f(plus(p,b,dt/2)),d=f(plus(p,c,dt));
  p=[p[0]+dt*(a[0]+2*b[0]+2*c[0]+d[0])/6,p[1]+dt*(a[1]+2*b[1]+2*c[1]+d[1])/6,p[2]+dt*(a[2]+2*b[2]+2*c[2]+d[2])/6];
  if(i>=900&&i%5===0)pts.push(new T.Vector3(p[0],p[2]-25,p[1]*.78));
 }
 const box=new T.Box3().setFromPoints(pts),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),scale=3/Math.max(size.x,size.y,size.z);
 pts.forEach(p=>p.sub(center).multiplyScalar(scale));
 tube(group,mat,pts,.038,false,1350,10);
}
function dini(group:T.Group,mat:T.ShaderMaterial){
 // Dini's pseudospherical surface: finite parameter interval avoids log singularities.
 // Thicken it into two joined sheets, with rounded appearance provided by scalar diffusion.
 const fn=(u:number,v:number,offset:number)=>{
  const a=u*TAU*1.65,b=.30+v*2.22;
  const r=Math.sin(b)+offset;
  return new T.Vector3(r*Math.cos(a),.86*(Math.cos(b)+Math.log(Math.tan(b/2)))+.19*a,r*Math.sin(a));
 };
 const nu=176,nv=44,cols=nv+1,layer=(nu+1)*cols,pos:number[]=[],idx:number[]=[];
 for(const off of [-.045,.045])for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
  const p=fn(i/nu,j/nv,off);pos.push(p.x,p.y,p.z);
 }
 const quad=(a:number,b:number,c:number,d:number)=>idx.push(a,b,d,b,c,d);
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const a=i*cols+j,b=a+cols,c=b+1,d=a+1;
  quad(a,d,c,b);quad(a+layer,b+layer,c+layer,d+layer);
 }
 for(let i=0;i<nu;i++){
  let a=i*cols,b=a+cols;quad(a,b,b+layer,a+layer);
  a+=nv;b+=nv;quad(b,a,a+layer,b+layer);
 }
 for(let j=0;j<nv;j++){
  let a=j,b=j+1;quad(b,a,a+layer,b+layer);
  a+=nu*cols;b+=nu*cols;quad(a,b,b+layer,a+layer);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();add(group,mat,g);
}
function braid(group:T.Group,mat:T.ShaderMaterial){
 // Five distinct strands wind around a 3-lobed backbone, each with its own phase.
 for(let i=0;i<5;i++){
  const phase=i*TAU/5;
  const pts=loop(a=>{
   const r=1.01+.26*Math.cos(3*a)+.25*Math.cos(4*a+phase);
   return new T.Vector3(r*Math.cos(a),.33*Math.sin(3*a)+.25*Math.sin(4*a+phase),r*Math.sin(a));
  },144);
  tube(group,mat,pts,.105,true,192,14);
 }
}
// Same normalization target as the future static GLB provider. Center the child
// group, not the rotating root, and preserve all relative transforms.
function normalized(content:T.Group):T.Group{
 content.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(content),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 const scale=3/Math.max(size.x,size.y,size.z);
 content.scale.setScalar(scale);content.position.copy(center).multiplyScalar(-scale);
 const root=new T.Group();root.add(content);return root;
}
export function createTopologyForm(name:NativeName,material:T.ShaderMaterial):T.Group{
 const group=new T.Group();
 switch(name){
  case 'Hopf Fiber Cathedral':hopf(group,material);break;
  case 'Clifford Torus Projection':clifford(group,material);break;
  case 'Superformula Organism':organism(group,material);break;
  case 'Lorenz Silk Relic':lorenz(group,material);break;
  case 'Dini Spiral Shell':dini(group,material);break;
  case 'Penta-Braided Knot':braid(group,material);break;
 }
 return normalized(group);
}
