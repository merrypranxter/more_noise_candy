in vec3 vView;
in vec3 vNormal;
out vec4 outField;
uniform float uFresnelPower;
void main(){
 vec3 N=normalize(vNormal);
 vec3 V=normalize(-vView);
 vec3 L=normalize(vec3(-.65,.72,.52));
 float halfLambert=dot(N,L)*.5+.5;
 float rim=pow(1.-max(dot(N,V),0.),uFresnelPower);
 float z=clamp((-vView.z-3.0)/5.,0.,1.);
 float field=clamp(.08+.53*halfLambert+.34*rim+.13*z,0.,1.);
 outField=vec4(vec3(field),1.);
}
