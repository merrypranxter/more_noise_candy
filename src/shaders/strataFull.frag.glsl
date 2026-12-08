in vec2 vUv;
out vec4 outField;
uniform float uLoopProgress,uAspect;
const float TAU=6.283185307179586;
/* STRATA_MODULE */
void main(){
 vec2 p=(vUv-.5)*vec2(uAspect,1.)*2.;
 float f=candyStrata(p,TAU*uLoopProgress,0.);
 outField=vec4(vec3(f),1.);
}
