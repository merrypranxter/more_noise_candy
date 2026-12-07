in vec2 vUv;
out vec4 outField;
uniform float uLoopProgress;
uniform float uAspect;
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
 outField=vec4(vec3(f),1.);
}
