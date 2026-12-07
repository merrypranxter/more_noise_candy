uniform float uLoopProgress;
uniform float uDeform;
out vec3 vView;
out vec3 vNormal;
const float TAU=6.28318530718;
vec3 warp(vec3 p){
 float t=TAU*uLoopProgress;
 float k=uDeform*.24;
 float a=k*sin(p.y*1.7+t)+k*.45*cos(p.z*2.1-t);
 float c=cos(a),s=sin(a);
 p.xz=mat2(c,-s,s,c)*p.xz;
 p*=1.+k*.22*sin(p.x*3.+p.y*2.-p.z*2.+t);
 p.y+=k*.24*sin(p.x*2.6+p.z*2.+t);
 return p;
}
void main(){
 vec3 n=normalize(normal);
 vec3 axis=abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0);
 vec3 t=normalize(cross(axis,n)), b=cross(n,t);
 vec3 p=warp(position);
 vec3 tn=warp(position+t*.006)-p;
 vec3 bn=warp(position+b*.006)-p;
 vec3 wn=normalize(cross(tn,bn));
 vec4 mv=modelViewMatrix*vec4(p,1.);
 vView=mv.xyz;vNormal=normalize(normalMatrix*wn);
 gl_Position=projectionMatrix*mv;
}
