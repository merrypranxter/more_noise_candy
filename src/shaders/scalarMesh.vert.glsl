uniform float uLoopProgress;
uniform float uDeform;
uniform int uMotionMode;
uniform int uMotionSecondary;
uniform float uMotionBlend;
uniform float uMotionCycles;
uniform float uMotionFrequency;
uniform float uMotionPhase;
out vec3 vView;
out vec3 vNormal;
out vec3 vObject;
const float TAU=6.28318530718;

vec2 rotatePlane(vec2 p,float a){
 float c=cos(a),s=sin(a);
 return mat2(c,-s,s,c)*p;
}
vec3 motion(vec3 p,int mode,float t,float k,float f){
 vec3 q=p*f;
 if(mode==0)return p;
 if(mode==1){
  float a=k*sin(q.y*1.7+t)+k*.45*cos(q.z*2.1-t);
  p.xz=rotatePlane(p.xz,a);
  p*=1.+k*.22*sin(p.x*f*3.+p.y*f*2.-p.z*f*2.+t);
  p.y+=k*.24*sin(p.x*f*2.6+p.z*f*2.+t);
 }else if(mode==2){
  float pulse=sin(t+length(q)*1.6);
  float crossPulse=sin(t-q.y*1.8);
  p*=1.+.35*k*pulse;
  p.y*=1.+.22*k*crossPulse;
 }else if(mode==3){
  p.x+=.65*k*sin(q.y*3.1-t);
  p.z+=.45*k*cos(q.y*2.7-t+.6);
  p.y+=.13*k*sin(q.x*2.2+q.z*1.5+t);
 }else if(mode==4){
  float a=1.35*k*sin(t+q.y*2.2);
  p.xz=rotatePlane(p.xz,a);
  p.xy=rotatePlane(p.xy,.35*k*cos(t+q.z*1.6));
 }else if(mode==5){
  float r=length(q);
  float wave=sin(r*4.1-t);
  p*=1.+.40*k*wave;
  p.y+=.20*k*sin(q.x*2.4+q.z*2.4+t);
 }else if(mode==6){
  float a=.85*k*sin(q.y*2.5-t);
  p.xz=rotatePlane(p.xz,a);
  p.x+=.26*k*sin(q.y*3.+t);
  p.z+=.26*k*cos(q.y*3.+t);
 }else if(mode==7){
  // Exponential reciprocal scales avoid a collapsed or negative axis.
  float a=.44*k*sin(t),b=.31*k*cos(t);
  p*=exp(vec3(a,b,-a-b));
 }else if(mode==8){
  p.x+=.38*k*sin(q.y*3.4+t)*cos(q.z*2.1-t);
  p.y+=.35*k*sin(q.z*3.1+t)*cos(q.x*2.2+t);
  p.z+=.38*k*sin(q.x*2.8-t)*cos(q.y*2.3+t);
 }else if(mode==9){
  // An oscillatory, divergence-free-inspired curl field. Bounded displacement,
  // not an accumulated fluid simulation.
  vec3 curl=vec3(cos(q.y*2.1+t)-sin(q.z*2.4-t),
                 cos(q.z*2.4+t)-sin(q.x*2.2-t),
                 cos(q.x*2.2+t)-sin(q.y*2.1-t));
  p+=.23*k*curl;
  p*=1.+.12*k*sin(length(q)*3.2+2.*t);
 }
 return p;
}
vec3 warp(vec3 p){
 float t=TAU*(uLoopProgress*uMotionCycles+uMotionPhase);
 float k=uDeform*.24;
 vec3 primary=motion(p,uMotionMode,t,k,uMotionFrequency);
 if(uMotionBlend<=.0001)return primary;
 vec3 secondary=motion(p,uMotionSecondary,t+1.04719755,k,uMotionFrequency);
 return mix(primary,secondary,uMotionBlend);
}
void main(){
 vec3 n=length(normal)>.00001?normalize(normal):vec3(0,1,0);
 vec3 axis=abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0);
 vec3 tangent=normalize(cross(axis,n)),bitangent=cross(n,tangent);
 vec3 p=warp(position);
 vec3 tn=warp(position+tangent*.006)-p;
 vec3 bn=warp(position+bitangent*.006)-p;
 vec3 c=cross(tn,bn);
 vec3 wn=dot(c,c)>1e-16?normalize(c):n;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 vObject=position;
 vView=mv.xyz;vNormal=normalize(normalMatrix*wn);
 gl_Position=projectionMatrix*mv;
}
