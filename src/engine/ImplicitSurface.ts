import * as T from 'three';
export type Field=(x:number,y:number,z:number)=>number;
// Polygonize a bounded scalar field with six tetrahedra per cell.
// Share edge vertices and use the field gradient for smooth, outward normals.
export function isoSurface(field:Field,res=44,extent=1.85):T.BufferGeometry {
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
