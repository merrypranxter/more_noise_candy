in vec3 vView;
in vec3 vNormal;
in vec3 vObject;
out vec4 outField;
uniform float uFresnelPower;
uniform float uLoopProgress,uSurfaceAmount,uSurfaceFrequency;
uniform int uSurfaceMode;
const float TAU=6.28318530718;
float skin(vec3 p,float t){
 vec3 q=p*uSurfaceFrequency;
 if(uSurfaceMode==1)return sin(q.x*3.+sin(q.y*2.+t)*2.+q.z*2.-t)*cos(q.y*2.3-q.z*2.+t);
 if(uSurfaceMode==2)return sin(q.x*1.4+q.y*2.+q.z*.9+2.5*sin(q.z*1.5+sin(q.y*1.7-t))+1.4*cos(q.x*2.1+t));
 if(uSurfaceMode==3){float g=sin(q.x)*cos(q.y)+sin(q.y)*cos(q.z)+sin(q.z)*cos(q.x);return 2.*exp(-abs(g+.22*sin(t))*4.)-1.;}
 if(uSurfaceMode==4)return sin(q.y*6.+2.*sin(q.x*2.+q.z*2.-t)+.5*sin(q.z*5.+t));
 if(uSurfaceMode==5)return 2.*pow(.5+.5*cos(length(q)*5.+sin(q.x*2.+q.z*2.+t)),4.)-1.;
 return 0.;
}
/* STRATA_MODULE */
void main(){
 vec3 N=normalize(vNormal);
 vec3 V=normalize(-vView);
 vec3 L=normalize(vec3(-.65,.72,.52));
 float halfLambert=dot(N,L)*.5+.5;
 float rim=pow(1.-max(dot(N,V),0.),uFresnelPower);
 float z=clamp((-vView.z-3.0)/5.,0.,1.);
 float field=clamp(.08+.53*halfLambert+.34*rim+.13*z,0.,1.);
 if(uSurfaceMode!=0&&uSurfaceAmount>.0001)field=clamp(field+.24*uSurfaceAmount*skin(vObject,TAU*uLoopProgress),0.,1.);
 float inkField=candyStrata(vec2(vObject.x+.27*vObject.z,vObject.y-.18*vObject.z),TAU*uLoopProgress,vObject.z);
 // Preserve normal-derived depth as an offset to the continuous strata age.
 field=mix(field,inkField+.32*(field-.45),uStrataMix);
 outField=vec4(vec3(field),1.);
}
