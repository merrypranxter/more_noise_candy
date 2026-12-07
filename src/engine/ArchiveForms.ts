import * as T from 'three';
import type { FormName } from '../state/params';

const TAU=Math.PI*2;
type Field=(x:number,y:number,z:number)=>number;
type ArchiveName=Extract<FormName,'Gyroid Chroma Relic'|'Prismatic Mycelium'|'Chimeric Cathedral'|'Morphogenetic Fossil'>;
export function isArchiveForm(name:FormName):name is ArchiveName {
 return name==='Gyroid Chroma Relic'||name==='Prismatic Mycelium'||name==='Chimeric Cathedral'||name==='Morphogenetic Fossil';
}

// Polygonize a bounded scalar field with six tetrahedra per cell.
// Share edge vertices and use the field gradient for smooth, outward normals.
function isoSurface(field:Field,res=44,extent=1.85):T.BufferGeometry {
 const n=res+1,plane=n*n,step=2*extent/res;
 const samples=new Float32Array(n*n*n);
 const id=(x:number,y:number,z:number)=>x+n*y+plane*z;
 for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  samples[id(x,y,z)]=field(x*step-extent,y*step-extent,z*step-extent);
 }
 const pos:number[]=[],normal:number[]=[],indices:number[]=[];
 const edges=new Map<number,number>();
 const total=samples.length;
 function vertex(a:number,b:number):number{
  const lo=Math.min(a,b),hi=Math.max(a,b),key=lo*total+hi;
  const old=edges.get(key);if(old!==undefined)return old;
  const t=samples[a]/(samples[a]-samples[b]);
  const ax=a%n,ay=Math.floor(a/n)%n,az=Math.floor(a/plane);
  const bx=b%n,by=Math.floor(b/n)%n,bz=Math.floor(b/plane);
  const x=(ax+(bx-ax)*t)*step-extent,y=(ay+(by-ay)*t)*step-extent,z=(az+(bz-az)*t)*step-extent;
  const e=.002;
  let gx=field(x+e,y,z)-field(x-e,y,z),gy=field(x,y+e,z)-field(x,y-e,z),gz=field(x,y,z+e)-field(x,y,z-e);
  const l=Math.hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;
  const i=pos.length/3;pos.push(x,y,z);normal.push(gx,gy,gz);edges.set(key,i);return i;
 }
 function triangle(a:number,b:number,c:number){
  if(a===b||b===c||c===a)return;
  const ia=a*3,ib=b*3,ic=c*3;
  const ux=pos[ib]-pos[ia],uy=pos[ib+1]-pos[ia+1],uz=pos[ib+2]-pos[ia+2];
  const vx=pos[ic]-pos[ia],vy=pos[ic+1]-pos[ia+1],vz=pos[ic+2]-pos[ia+2];
  const d=(uy*vz-uz*vy)*(normal[ia]+normal[ib]+normal[ic])+(uz*vx-ux*vz)*(normal[ia+1]+normal[ib+1]+normal[ic+1])+(ux*vy-uy*vx)*(normal[ia+2]+normal[ib+2]+normal[ic+2]);
  if(d<0)indices.push(a,c,b);else indices.push(a,b,c);
 }
 const tets=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 const offsets=[0,1,1+n,n,plane,plane+1,plane+n+1,plane+n];
 for(let z=0;z<res;z++)for(let y=0;y<res;y++)for(let x=0;x<res;x++){
  const base=id(x,y,z);let inside=0;
  for(const off of offsets)if(samples[base+off]<0)inside++;
  if(inside===0||inside===8)continue;
  for(const tet of tets){
   const a:number[]=[],b:number[]=[];
   for(const j of tet){const k=base+offsets[j];(samples[k]<0?a:b).push(k);}
   if(a.length===0||a.length===4)continue;
   if(a.length===1)triangle(vertex(a[0],b[0]),vertex(a[0],b[1]),vertex(a[0],b[2]));
   else if(a.length===3)triangle(vertex(b[0],a[0]),vertex(b[0],a[1]),vertex(b[0],a[2]));
   else {
    const v0=vertex(a[0],b[0]),v1=vertex(a[0],b[1]),v2=vertex(a[1],b[0]),v3=vertex(a[1],b[1]);
    triangle(v0,v1,v2);triangle(v1,v3,v2);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 g.setIndex(indices);g.computeBoundingSphere();return g;
}
function smoothMax(a:number,b:number,k:number):number{
 const h=Math.max(k-Math.abs(a-b),0)/k;
 return Math.max(a,b)+h*h*k*.25;
}
function gyroid(x:number,y:number,z:number):number{
 return Math.sin(x)*Math.cos(y)+Math.sin(y)*Math.cos(z)+Math.sin(z)*Math.cos(x);
}
// Gyroid Chroma Engine: turn the original infinite sheet into a rounded, finite sculpture.
function gyroidRelic(mycelium:boolean):T.BufferGeometry{
 return isoSurface((x,y,z)=>{
  const k=mycelium?3.4:2.55;
  const qx=k*x+.28*Math.sin(y*2.1),qy=k*y+.25*Math.sin(z*2.3),qz=k*z+.27*Math.sin(x*2.0);
  let d=(Math.abs(gyroid(qx,qy,qz))-(mycelium?.30:.39))/k;
  if(mycelium){
   const branch=(Math.abs(gyroid(qx*1.65+.9,qy*1.65-.7,qz*1.65+.4))-.22)/(k*1.65);
   // Soft union: secondary branching web grows out of the main sheet.
   d=-smoothMax(-d,-branch,.09);
  }
  const envelope=Math.hypot(x,y*(mycelium?.94:1.02),z)-1.47;
  return smoothMax(d,envelope,.16);
 },mycelium?52:44);
}
function tube(group:T.Group,mat:T.ShaderMaterial,point:(t:number)=>T.Vector3,radius:number,closed=true,segments=112){
 const count=64,points:T.Vector3[]=[];
 for(let i=0;i<(closed?count:count+1);i++)points.push(point(i/count));
 const curve=new T.CatmullRomCurve3(points,closed,'centripetal');
 const g=new T.TubeGeometry(curve,segments,radius,16,closed);
 group.add(new T.Mesh(g,mat));
 if(!closed){
  const ends=new T.SphereGeometry(radius,16,12);
  for(const t of [0,1]){const m=new T.Mesh(ends,mat);m.position.copy(point(t));group.add(m);}
 }
}
// Chimeric Prism Cathedral: eight folded arches, rounded star and outer ring,
// raised into three dimensions instead of reusing the old RGB feedback shader.
function cathedral(group:T.Group,mat:T.ShaderMaterial){
 tube(group,mat,t=>{const a=t*TAU,r=1.31+.055*Math.cos(8*a);return new T.Vector3(r*Math.cos(a),r*Math.sin(a),.10*Math.sin(8*a));},.115);
 for(let i=0;i<8;i++){
  const a=i*TAU/8,ca=Math.cos(a),sa=Math.sin(a);
  tube(group,mat,t=>{
   const u=t*TAU,rad=.79+.39*Math.cos(u),side=.27*Math.sin(u);
   return new T.Vector3(rad*ca-side*sa,rad*sa+side*ca,.30*Math.sin(u)+.13*Math.cos(u*2));
  },.125,true,88);
 }
 tube(group,mat,t=>{const a=t*TAU,r=.49+.18*Math.cos(6*a);return new T.Vector3(r*Math.cos(a),r*Math.sin(a),.23*Math.sin(3*a));},.135);
 // A second crown projects behind the first, giving the rotation real depth.
 tube(group,mat,t=>{const a=t*TAU,r=.65+.12*Math.cos(4*a);return new T.Vector3(r*Math.cos(a),r*Math.sin(a),-.36+.13*Math.sin(4*a));},.105);
}
// Morphogenetic Attractor: dome, spine and ribs as a volumetric alien fossil.
// The source's stateful reaction-diffusion is intentionally not imported.
function fossil(group:T.Group,mat:T.ShaderMaterial){
 const spine=(t:number)=>new T.Vector3(.09*Math.sin(t*TAU),-1.23+2.06*t,-.22+.16*Math.sin(t*Math.PI));
 tube(group,mat,spine,.17,false,100);
 const dome=new T.Mesh(new T.SphereGeometry(.48,48,32),mat);
 dome.position.set(0,.91,.03);dome.scale.set(1.13,.87,.88);group.add(dome);
 for(let j=0;j<8;j++){
  const f=j/7,y=.58-1.6*f,r=.29+.52*Math.sin(Math.PI*(.12+.76*f));
  for(const sign of [-1,1]){
   tube(group,mat,t=>{
    const a=t*Math.PI*.86;
    return new T.Vector3(sign*r*Math.sin(a),y-.19*Math.sin(a)-.09*t,-.17+.57*(1-Math.cos(a)));
   },.095-.028*f,false,54);
  }
 }
 tube(group,mat,t=>{const a=t*TAU;return new T.Vector3(.27*Math.cos(a),1.0+.31*Math.sin(a),.33+.08*Math.cos(2*a));},.09);
 group.scale.setScalar(.92);
}
export function createArchiveForm(name:ArchiveName,material:T.ShaderMaterial):T.Group{
 const group=new T.Group();
 if(name==='Gyroid Chroma Relic'||name==='Prismatic Mycelium')group.add(new T.Mesh(gyroidRelic(name==='Prismatic Mycelium'),material));
 else if(name==='Chimeric Cathedral')cathedral(group,material);
 else fossil(group,material);
 return group;
}
