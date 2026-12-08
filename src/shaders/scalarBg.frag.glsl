in vec2 vUv;
out vec4 outField;
uniform float uLoopProgress;
uniform float uAspect;
uniform int uBackgroundMode;
uniform float uBackgroundMix,uBackgroundFrequency;
const float TAU=6.28318530718;
void main(){
 float a=uLoopProgress*TAU;
 vec2 p=(vUv-.5)*vec2(uAspect,1.);
 vec2 c=vec2(.15*cos(a),.14*sin(a));
 float r=length((p-c)*vec2(.85,1.));
 float broad=exp(-r*r*2.1);
 float swell=.5+.5*sin(p.x*2.6+p.y*2.1+sin(a)*.65);
 float tide=.5+.5*cos(p.y*3.4-p.x*1.3+cos(a)*.6);
 float f=.12+.46*clamp(.57*broad+.25*swell+.18*tide,0.,1.);
 if(uBackgroundMode!=0&&uBackgroundMix>.0001){
  vec2 q=p*uBackgroundFrequency;float alt=f;
  if(uBackgroundMode==1){float n=sin(q.x*2.3+sin(q.y*2.+a))+cos(q.y*2.7+sin(q.x*2.1-a));alt=.16+.36*(.5+.25*n);}
  else if(uBackgroundMode==2)alt=.13+.37*(.5+.5*sin(q.x*4.+sin(q.y*3.+a)*2.)*cos(q.y*3.-q.x*2.-a));
  else if(uBackgroundMode==3){vec2 o=vec2(.3*cos(a),.3*sin(a));float wells=exp(-dot(q-o,q-o)*2.)+.65*exp(-dot(q+o,q+o)*3.);alt=.14+.36*clamp(wells,0.,1.);}
  else if(uBackgroundMode==4)alt=.22+.12*sin(q.x*1.2+q.y*.8+sin(a)*.4)+.06*cos(q.y*2.1-q.x*1.3+cos(a)*.4);
  else if(uBackgroundMode==5)alt=.26;
  f=mix(f,clamp(alt,.10,.60),uBackgroundMix);
 }
 outField=vec4(vec3(f),1.);
}
