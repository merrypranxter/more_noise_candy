in vec2 vUv;
out vec4 outColor;
uniform sampler2D uSceneTex;
uniform vec2 uResolution;
uniform float uPixelRatio,uGrainScale,uLoopProgress,uTotalBoilFrames;
uniform float uBlurRadius,uChromaSpread,uPreDither,uPostGrain,uPaletteFreq,uPalettePhase;
uniform vec3 uPalette[6];
const float TAU=6.28318530718;
const float GOLDEN=2.399963229728653;
vec3 hash33(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 srgbToLinear(vec3 c){
 return mix(c/12.92,pow(max((c+.055)/1.055,vec3(0.)),vec3(2.4)),step(vec3(.04045),c));
}
vec3 linearToSrgb(vec3 c){
 return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
}
vec3 srgbToOklab(vec3 c){
 c=srgbToLinear(c);
 vec3 lms=vec3(
 dot(c,vec3(.4122214708,.5363325363,.0514459929)),
 dot(c,vec3(.2119034982,.6806995451,.1073969566)),
 dot(c,vec3(.0883024619,.2817188376,.6299787005)));
 lms=pow(max(lms,vec3(0.)),vec3(1./3.));
 return vec3(
 dot(lms,vec3(.2104542553,.7936177850,-.0040720468)),
 dot(lms,vec3(1.9779984951,-2.4285922050,.4505937099)),
 dot(lms,vec3(.0259040371,.7827717662,-.8086757660)));
}
vec3 oklabToSrgb(vec3 c){
 vec3 lms=vec3(
 dot(c,vec3(1.,.3963377774,.2158037573)),
 dot(c,vec3(1.,-.1055613458,-.0638541728)),
 dot(c,vec3(1.,-.0894841775,-1.2914855480)));
 lms=lms*lms*lms;
 vec3 rgb=vec3(
 dot(lms,vec3(4.0767416621,-3.3077115913,.2309699292)),
 dot(lms,vec3(-1.2684380046,2.6097574011,-.3413193965)),
 dot(lms,vec3(-.0041960863,-.7034186147,1.7076147010)));
 return linearToSrgb(rgb);
}
vec3 palette(float t){
 float x=fract(t)*6.;
 int i=int(floor(x));
 float f=smoothstep(0.,1.,fract(x));
 return clamp(oklabToSrgb(mix(srgbToOklab(uPalette[i]),srgbToOklab(uPalette[(i+1)%6]),f)),0.,1.);
}
float field(vec2 uv){return texture(uSceneTex,uv).r;}
void main(){
 vec2 grainCoord=gl_FragCoord.xy/(uPixelRatio*uGrainScale);
 float frameSeed=floor(uLoopProgress*uTotalBoilFrames);
 vec2 cell=floor(grainCoord);
 vec2 px=uPixelRatio/uResolution;
 vec2 radial=(vUv-.5)*vec2(uResolution.x/uResolution.y,1.);
 vec2 spread=radial*uChromaSpread*px;
 float angle=TAU*ign(cell+vec2(frameSeed*7.13,frameSeed*3.19));
 vec3 sum=vec3(0.);
 float weights=0.;
 for(int i=0;i<16;i++){
  float fi=float(i);
  vec3 jitter=hash33(vec3(cell+vec2(fi*17.3,fi*9.7),frameSeed+fi*.73));
  float theta=angle+fi*GOLDEN+(jitter.x-.5)*.42;
  float radius=sqrt((fi+.25+.5*jitter.y)/16.);
  vec2 off=vec2(cos(theta),sin(theta))*radius*uBlurRadius*px;
  float w=exp(-radius*radius*1.35);
  vec2 q=vUv+off;
  sum+=w*vec3(field(q+spread),field(q),field(q-spread));
  weights+=w;
 }
 vec3 crisp=vec3(field(vUv+spread),field(vUv),field(vUv-spread));
 vec3 scalar=mix(crisp,sum/weights,.82);
 float fine=hash33(vec3(cell,frameSeed+19.)).x-.5;
 float coarse=hash33(vec3(floor(grainCoord*.5),frameSeed+91.)).y-.5;
 float dither=.65*fine+.35*coarse;
 vec3 t=scalar*uPaletteFreq+uPalettePhase+dither*uPreDither;
 vec3 cr=palette(t.r),cg=palette(t.g),cb=palette(t.b);
 vec3 col=vec3(cr.r,cg.g,cb.b);
 float luma=clamp(dot(col,vec3(.2126,.7152,.0722)),0.,1.);
 float mask=mix(.35,1.,4.*luma*(1.-luma));
 vec3 independent=hash33(vec3(cell,frameSeed+211.))-.5;
 float shared=hash33(vec3(cell,frameSeed+413.)).z-.5;
 vec3 emulsion=.7*vec3(shared)+.3*independent;
 col+=emulsion*uPostGrain*mask*(.22+.78*col);
 col=max(col,vec3(0.));
 col=col/(1.+col*.15);
 col=max(col,vec3(.025,.018,.045));
 outColor=vec4(col,1.);
}
