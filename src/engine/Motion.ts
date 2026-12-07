import * as T from 'three';
import type { Params } from '../state/params';

export const DEFORM_MODES=['Still','Original Drift','Organic Breathing','Traveling Wave','Torsional Pulse','Radial Bloom','Helical Current','Elastic Squeeze','Harmonic Fold','Chromatic Jelly'] as const;
export type DeformMode=typeof DEFORM_MODES[number];
export const CHOREOGRAPHIES=['Original Orbit','Axis Spin','Tumbling','Pendulum','Figure Eight','Precession','Suspended'] as const;
export type Choreography=typeof CHOREOGRAPHIES[number];
const TAU=Math.PI*2;
export function motionIndex(mode:DeformMode):number{return DEFORM_MODES.indexOf(mode);}

// All current native forms consist of static triangle meshes. Bake transformed
// child meshes into a single shared coordinate frame before animation so an
// assembly bends as one organism. Leave already-flat forms alone. Imported
// skinned/animated meshes will require a different provider path.
export function prepareMotionForm(root:T.Group):T.Group{
 root.updateMatrixWorld(true);
 const identity=new T.Matrix4();
 const meshes:T.Mesh[]=[];
 root.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});
 if(meshes.every(m=>m.parent===root&&m.matrix.equals(identity))){
  meshes.forEach(m=>{m.frustumCulled=false;});return root;
 }
 const originals=new Set<T.BufferGeometry>(),baked:T.Mesh[]=[];
 try{
  const inverse=root.matrixWorld.clone().invert();
  for(const mesh of meshes){
   const geometry=mesh.geometry.clone();
   originals.add(mesh.geometry);
   const matrix=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);
   geometry.applyMatrix4(matrix);geometry.computeBoundingSphere();
   const next=new T.Mesh(geometry,mesh.material);
   next.name=mesh.name;next.frustumCulled=false;baked.push(next);
  }
 }catch(error){baked.forEach(m=>m.geometry.dispose());throw error;}
 root.clear();root.add(...baked);
 originals.forEach(g=>g.dispose());
 return root;
}

// Every axis rotation uses either an integer turn or a periodic oscillation.
// Object transforms are reset every call; no accumulated rotation or delta state.
export function choreograph(root:T.Group,t:number,p:Params):void{
 const a=TAU*t,spin=a*p.turns,amount=p.choreographyAmount;
 const s=Math.sin(a),c=Math.cos(a),s2=Math.sin(2*a),c2=Math.cos(2*a);
 root.position.set(0,0,0);root.scale.setScalar(1);
 switch(p.choreography){
  case 'Original Orbit':root.rotation.set(.28+.22*s*amount,spin+.4,.21*c*amount);break;
  case 'Axis Spin':root.rotation.set(.28,spin+.4,0);break;
  case 'Tumbling':root.rotation.set(.28+spin,.4+spin,.55*amount*s);break;
  case 'Pendulum':root.rotation.set(.28+.65*s*amount,.4+.95*s*amount,.40*c*amount);break;
  case 'Figure Eight':
   root.rotation.set(.28+.45*c*amount,spin+.4,.32*s2*amount);
   root.position.set(.32*s*amount,.22*s2*amount,0);break;
  case 'Precession':
   root.rotation.set(.28+.65*s*amount,spin+.4,.65*c*amount);
   root.scale.setScalar(1+.055*s2*amount);break;
  case 'Suspended':root.rotation.set(.28,.4,0);break;
 }
}
