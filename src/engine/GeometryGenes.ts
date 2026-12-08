import * as T from 'three';
// Seeded static anatomy mutation. Common object-space coordinates after
// prepareMotionForm make even disconnected assemblies deform coherently.
// No frame-dependent work and no changes to the source topology.
export function mutateGeometry(root:T.Group,seed:number,strength:number):T.Group{
 if(!seed||strength<=0)return root;
 let s=seed>>>0;
 const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
 const signed=()=>rnd()*2-1;
 const k=Math.min(1,Math.max(0,strength));
 const ax=signed(),ay=signed(),az=signed(),phase=rnd()*Math.PI*2;
 const mode=Math.floor(rnd()*5),f=1.4+rnd()*2.1,twist=signed()*1.6*k;
 const sx=Math.exp(signed()*.48*k),sy=Math.exp(signed()*.48*k),sz=Math.exp(signed()*.48*k);
 const geoms=new Set<T.BufferGeometry>();
 root.traverse(o=>{if(o instanceof T.Mesh)geoms.add(o.geometry);});
 function deform(x:number,y:number,z:number):[number,number,number]{
  const a=twist*y+.45*k*Math.sin(f*z+phase),c=Math.cos(a),sn=Math.sin(a);
  let X=x*c-z*sn,Y=y,Z=x*sn+z*c;
  if(mode===0){const r=1+.32*k*Math.sin(f*x+phase)*Math.cos(f*y-z);X*=r;Y*=r;Z*=r;}
  else if(mode===1){X+=.48*k*Math.sin(f*y+phase);Z+=.40*k*Math.cos(f*y-phase);}
  else if(mode===2){const r=1+.32*k*Math.cos(f*Math.hypot(x,z)+phase+f*y);X*=r;Z*=r;Y+=.32*k*Math.sin(f*x+f*z);}
  else if(mode===3){X+=.42*k*Math.sin(f*z+phase)*Math.cos(f*y);Y+=.39*k*Math.sin(f*x-phase);Z+=.34*k*Math.cos(f*y+phase);}
  else {const r=1+.29*k*Math.sin(f*Math.hypot(x,y,z)+phase);X*=r;Y*=r;Z*=r;Y+=.45*k*Math.cos(f*x+phase);}
  return [X*sx+.19*k*ax*Y,Y*sy+.19*k*ay*Z,Z*sz+.19*k*az*X];
 }
 for(const g of geoms){
  const pos=g.getAttribute('position'),normal=g.getAttribute('normal');
  // Transform supplied normals by finite differences on tangent directions,
  // retaining smooth normals across original UV seams and disconnected parts.
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const q=deform(x,y,z);
   if(normal){
    const n=new T.Vector3().fromBufferAttribute(normal,i).normalize();
    if(n.lengthSq()>1e-10){
     const t=new T.Vector3().crossVectors(Math.abs(n.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0),n).normalize();
     const b=new T.Vector3().crossVectors(n,t),h=.003;
     const qt=deform(x+h*t.x,y+h*t.y,z+h*t.z),qb=deform(x+h*b.x,y+h*b.y,z+h*b.z);
     const v=new T.Vector3(qt[0]-q[0],qt[1]-q[1],qt[2]-q[2]).cross(new T.Vector3(qb[0]-q[0],qb[1]-q[1],qb[2]-q[2]));
     if(v.lengthSq()>1e-18){v.normalize();normal.setXYZ(i,v.x,v.y,v.z);}
    }
   }
   pos.setXYZ(i,q[0],q[1],q[2]);
  }
  pos.needsUpdate=true;if(normal)normal.needsUpdate=true;else g.computeVertexNormals();
  g.computeBoundingBox();g.computeBoundingSphere();
 }
 root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(root);
 const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),extent=Math.max(size.x,size.y,size.z);
 if(!Number.isFinite(extent)||extent<=0)throw new Error('Mutated geometry has invalid bounds.');
 const scale=3/extent;
 for(const g of geoms){g.translate(-center.x,-center.y,-center.z);g.scale(scale,scale,scale);g.computeBoundingSphere();}
 return root;
}
