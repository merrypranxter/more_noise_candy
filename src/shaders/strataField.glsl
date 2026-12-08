// Scalar-only mathematical transplant from STRATACLYSM @ a34cebe0d75cc9aecf6646154bba9fd5fcbacce0
// All 37 original engines and two-parent coupling operators are preserved.
uniform int u_engine,u_breedEnabled,u_breedEngine,u_breedMode,u_breedView,u_breedCycles;
uniform float u_density,u_warp,u_twist,u_detail,u_symmetry,u_motion,u_offset;
uniform float u_breedStrength,u_breedScale,u_breedAngle,u_breedPhase;
uniform float u_breedDensity,u_breedWarp,u_breedTwist,u_breedDetail,u_breedSymmetry,u_breedMotion;
uniform float uStrataZoom,uStrataRelief,uStrataSharpness,uStrataMix;
float safeAtan(vec2 v) { return atan(v.y,v.x); }
mat2 rot(float a) { float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
vec2 cMul(vec2 a,vec2 b) { return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x); }
vec2 cDiv(vec2 a,vec2 b) { return vec2(dot(a,b),a.y*b.x-a.x*b.y)/max(dot(b,b),0.0003); }
float hyp(vec2 a) { return max(length(a),0.0001); }
// A winding atan is discontinuous on the negative X ray. It cannot be used
// directly as a single-valued contour height without drawing a false band.
// This smooth angular surrogate keeps the whorls without that branch cut.
float smoothAnglePhase(vec2 v) {
  vec2 unit=v/max(length(v),0.0001);
  return 3.141592653589793*unit.y*(1.0+0.20*unit.x);
}
// Interpolating neighboring *integer* angular modes stays continuous across
// -π/+π, even when the user chooses a fractional symmetry or twist.
float periodicSin(float angle,float turns,float phase) {
  float n=floor(turns);
  return mix(sin(n*angle+phase),sin((n+1.0)*angle+phase),fract(turns));
}
float periodicCos(float angle,float turns,float phase) {
  float n=floor(turns);
  return mix(cos(n*angle+phase),cos((n+1.0)*angle+phase),fract(turns));
}
// Angular sector folding, including fractional symmetry, with no radial seam.
float periodicFold(float angle,float sectors) {
  float n=max(1.0,sectors),k=floor(n);
  float lo=acos(clamp(cos(k*angle),-1.0,1.0))/k;
  float hi=acos(clamp(cos((k+1.0)*angle),-1.0,1.0))/(k+1.0);
  return mix(lo,hi,fract(n));
}



uniform float u_strataLayers, u_strataCut, u_strataTilt, u_strataFold;
uniform float u_strataDeposition, u_strataFault, u_strataFlow;
uniform float u_strataSpin, u_strataSweep, u_strataSeed;
uniform float u_strataGrowth, u_strataCompression, u_strataErosion;
uniform float u_strataSlip, u_strataErodeLevel;
uniform int u_strataTempo;
// Evolution is a cyclic material law. The cumulative deposition coordinate
// stays strictly increasing with age even during maximum compression.
float materialScale(float t) {
  float phase=t*float(u_strataTempo);
  return 1.0-0.27*u_strataCompression*(0.5+0.5*cos(phase));
}
float growingThickness(vec2 q,float age,float phase) {
  float amplitude=.28*u_strataGrowth*(.5+.5*sin(phase));
  return amplitude*sin(.38*age+2.5*q.x-1.8*q.y+.5*sin(phase));
}
float slippingStrata(vec2 q,float age,float phase) {
  return .20*u_strataSlip*sin(.47*age+4.6*q.x-1.5*q.y+.7*cos(phase));
}
float evolvingDerivative(vec2 q,float age,float phase){
  float original=.29*.37*cos(.37*age+u_strataSeed*.173+q.x*2.7+q.y*1.4)
    -.17*.23*sin(.23*age-q.y*3.4+q.x*.7-u_strataSeed*.08);
  float growth=.28*u_strataGrowth*(.5+.5*sin(phase))*.38
    *cos(.38*age+2.5*q.x-1.8*q.y+.5*sin(phase));
  float slip=.20*u_strataSlip*.47
    *cos(.47*age+4.6*q.x-1.5*q.y+.7*cos(phase));
  return 1.0+u_strataDeposition*.48*original+growth+slip;
}


float depositedHeight(vec2 q,float age,float time,float gap,
                      float commonHeight) {
  float phase=time*float(u_strataTempo);
  float phi=u_strataSeed*.173+q.x*2.7+q.y*1.4;
  float fingerprint=.29*sin(.37*age+phi)
      +.17*cos(.23*age-q.y*3.4+q.x*.7-u_strataSeed*.08);
  // Integrable thickness variations from GROWTH and LAYER SLIP. The
  // antiderivative is continuous; no individual color band can jump/reorder.
  float evolved=age + u_strataDeposition*.48*fingerprint
      +growingThickness(q,age,phase)+slippingStrata(q,age,phase);
  return gap*materialScale(time)*evolved+commonHeight;
}
float depositedDerivative(vec2 q,float age,float time,float gap) {
  return gap*materialScale(time) *
         evolvingDerivative(q,age,time*float(u_strataTempo));
}
float stratigraphyField(vec2 p,float t,int variant,float density,
                        float warp,float twist,float detail,
                        float symmetry,float motion,float offset) {
  float m=motion;
  // Explore the virtual block by rotating the 2D cut surface within it.
  // Every time-dependent term is a trigonometric polynomial: true loops.
  float spin=radians(u_strataSpin)*sin(t);
  vec2 q=rot(spin)*p;
  float s=max(2.0,symmetry);
  // Tangential shear in virtual material coordinates; continuous at edges.
  q.x +=u_strataFlow*.15*sin(3.0*q.y+m*sin(t)+u_strataSeed*.07);
  q.y +=u_strataFlow*.12*sin(2.7*q.x-m*cos(t)+twist*.1);
  float r=length(q);
  float radius=length(q*vec2(1.0,.85));
  float ageGap=2.8/max(u_strataLayers,3.0);
  float spatialFrequency=.75+.25*density/8.0;
  float layerBend=.24*u_strataFold*sin((2.8*q.x)*spatialFrequency+u_strataSeed*.09
              +m*.32*sin(t))*cos(2.1*q.y-m*.3*cos(t));
  layerBend+=.10*u_strataFold*sin(5.2*q.y+1.3*q.x+u_strataSeed*.13
                    +m*.5*sin(t));
  float z=u_strataCut+u_strataSweep*.27*sin(t);
  // 12: broad cross-sectional ribbon strata like a polished Fordite face.
  if(variant==0) {
    z+=1.25*q.y+u_strataTilt*.65*q.x
       +.20*warp*sin(q.x*2.4+m*.4*cos(t))
       +.11*detail*sin(q.y*5.0+q.x*2.0+m*.4*sin(t));
  }
  // 13: a softly displaced fault cuts through originally contiguous layers.
  else if(variant==1) {
    float driftingFault=q.x-.25*sin(t);
    float slip=tanh(3.0*driftingFault);
    z+=.98*q.y+u_strataTilt*.35*q.x
       +u_strataFault*.37*slip*sin(t+.65)
       +.25*warp*sin(q.x*3.0+q.y*1.3-m*.2*sin(t));
    layerBend+=.09*u_strataFault*sin(q.y*7.0-q.x*3.0+m*cos(t));
  }
  // 14: convex polishing removes the top of a folded stack, showing
  // orbital/eye-shaped nested strata with layer-specific deposits.
  else if(variant==2) {
    z+=1.35*radius+u_strataTilt*.25*q.x
       +.19*warp*periodicCos(atan(q.y,q.x),s,m*.35*sin(t))
       +.16*detail*sin(r*8.0+q.x*3.0+m*.3*cos(t));
    layerBend+=.18*u_strataFold*exp(-1.5*dot(q,q))
                   *cos(3.0*q.x+3.0*q.y+m*.5*sin(t));
  }
  // 15: Blooming Deposits — material thickness creates organic lobed
  // petals while the cutter gently moves through the material's core.
  else if(variant==3) {
    float theta=atan(q.y,q.x);
    float lobes=.28*periodicCos(theta,.5*s+1.0,sin(t))
               +.11*periodicSin(theta,2.0*s,-.4*cos(t));
    z+=1.18*r + .6*warp*lobes
       +u_strataTilt*.35*q.y
       +.16*detail*sin(6.0*r+q.x*4.0+.5*sin(t));
    layerBend+=u_strataFold*.14*cos(2.5*r+4.0*theta+sin(t));
  }
  // 16: Erosion Delta — an inclined river/valley cut with a fluted edge.
  // The erosional ceiling can expose older age-colored strata nearby.
  else if(variant==4){
    float channel=q.y - .55*sin(2.0*q.x + .45*sin(t));
    z+=.73*q.x + .48*channel*channel*sign(channel)
      +u_strataTilt*.45*q.y
      +.32*warp*sin(3.4*q.y+2.1*q.x+sin(t));
    layerBend+=u_strataFold*.15*sin(q.x*4.5+q.y*2.0+.65*cos(t));
  }
  // 17: Compression Basin — an evolving cusp-shaped trough through the
  // material makes pulsating high-pressure strata visible at its center.
  else {
    float trough=pow(abs(q.x),1.45)+.24*q.x*q.y-.75*q.y*q.y;
    z+=.83*trough +u_strataTilt*.6*q.x
      +.27*warp*cos(s*.35*q.y+q.x*4.0+.55*sin(t))
      +.15*detail*sin(7.0*r+2.0*q.x+.3*cos(t));
    layerBend+=.17*u_strataFold*sin(4.0*q.y+2.0*q.x+sin(t))
               *cos(2.0*q.x+.5*cos(t));
  }
  // Spatial variation of a shared stratigraphic surface bends every layer
  // coherently; the age-dependent deposition term changes individual layers.
  float initial=(z-layerBend)/(ageGap*materialScale(t));
  float age=initial;
  for(int iteration=0;iteration<5;iteration++){
    float f=depositedHeight(q,age,t,ageGap,layerBend)-z;
    float d=depositedDerivative(q,age,t,ageGap);
    age-=clamp(f/max(d,0.12*ageGap),-1.0,1.0);
  }
  // EROSION: carve back an age-dependent upper surface of the actual stack.
  // The sampled material cannot be younger than this eroded exterior; any
  // cutting plane above it reveals the exposed older layer at the surface.
  // No arbitrary paint alpha compositing, just a changed material boundary.
  if(u_strataErosion>0.00001){
    float phase=t*float(u_strataTempo);
    float retreat=.62*u_strataErosion*(.5+.5*sin(phase+.4));
    float grooves=.34*u_strataErosion *
      sin(3.6*q.x+1.8*q.y+u_strataSeed*.031+.7*sin(phase));
    float ceiling=u_strataErodeLevel-retreat+grooves;
    age=min(age,ceiling);
  }
  return age+offset;
}

float engineField(vec2 p,float t,int family,float density,float warp,float twist,float detail,float symmetry,float motion,float offset) {
  if(family>=12 && family<=17) return stratigraphyField(p,t,family-12,density,warp,twist,detail,symmetry,motion,offset);
  float x=p.x,y=p.y;
  float r=hyp(p),a=safeAtan(p);
  float d=density, w=warp, s=max(2.0,symmetry);
  float m=motion;
  float f=0.0;
  // 0 — Riley Current: folding broad continuous strips with oscillating shear.
  if(family==0) {
    float q=x + w*0.16*sin(y*(2.0+s*.45)+m*sin(t)+twist*x)
             +w*0.085*sin(y*(5.0+s*.75)-m*sin(2.0*t)+2.5*x);
    f=d*(q*.55 + twist*.033*y*y + m*.065*sin(y*3.0+t))
      +detail*.55*sin(y*9.0 + x*4.0 + m*cos(t));
  }
  // 1 — Two complex singularities: phase funnels fold into each other.
  else if(family==1) {
    vec2 z=cMul(p,p)-vec2(.19+.06*m*cos(t),.11*m*sin(t));
    float zA=smoothAnglePhase(z);
    f=s*zA/TAU + d*.24*log(1.0+hyp(z)*5.0)
      +w*1.5*sin(3.0*a+6.0*r+m*sin(t))
      +twist*.3*sin(a*2.0+m*cos(t));
  }
  // 2 — Living agate: animated radial strata shaped by traveling angular waves.
  else if(family==2) {
    float warped=r +w*.10*periodicSin(a,s,m*sin(t)+twist*r*3.0)
      +w*.055*sin(3.0*a-sin(2.0*t)*m+r*8.0);
    f=d*warped +detail*.45*periodicSin(a,2.0*s,17.0*r+m*cos(t));
  }
  // 3 — Fold catastrophe: polynomial cusp continuously changes topology.
  else if(family==3) {
    float yy=y +m*.13*sin(t)+w*.1*sin(s*x+m*cos(t));
    float cusp=(yy*yy*yy-3.0*x*yy)*(.13+.18*w);
    f=d*(x*.55+cusp + twist*.065*y*y)
      +detail*.4*sin(s*yy+3.0*x+m*sin(t));
  }
  // 4 — Interlocking wave ribbons, Lissajous coupling in two directions.
  else if(family==4) {
    f=d*(x*.48 +w*.15*sin(y*(s*.8)+m*sin(t))
      +w*.11*sin(x*3.0+y*4.0-m*cos(2.0*t))
      +twist*.08*sin(y*2.0+x*2.0+m*cos(t)))
      +detail*.4*sin(s*x+y*5.0+m*sin(t));
  }
  // 5 — Möbius transform: a rational complex mapping creates moving inversion poles.
  else if(family==5) {
    vec2 pole=vec2(.25+.13*m*cos(t),.1*m*sin(t));
    vec2 z=cDiv(p-pole,p+pole+vec2(.08,0.0));
    f=s*smoothAnglePhase(z)/TAU + d*.22*log(1.0+hyp(z))
      +w*.8*periodicSin(a,twist,hyp(z)*5.0+m*sin(t));
  }
  // 6 — Scalloped petal level sets, nested morphing rosettes.
  else if(family==6) {
    float petal=periodicSin(a,s,m*sin(t)+twist*r*2.0);
    f=d*(r+w*.11*petal +w*.035*periodicSin(a,2.0*s,-m*cos(t)+r*5.0))
      +detail*.5*sin(3.0*a+12.0*r+m*sin(t));
  }
  // 7 — Dipole potential: contours of two moving logarithmic point sources.
  else if(family==7) {
    vec2 aa=vec2(-.3-.1*m*cos(t),.09*m*sin(t));
    vec2 bb=vec2(.3+.1*m*cos(t),-.09*m*sin(t));
    float h1=log(hyp(p-aa)),h2=log(hyp(p-bb));
    f=d*.27*(h1-h2) +w*s*(smoothAnglePhase(p-aa)-smoothAnglePhase(p-bb))/TAU
      +twist*r*2.0+detail*.4*sin(a*3.0+m*sin(t));
  }
  // 8 — Mirror folding / Coxeter-like repeated reflections, moving triangular facets.
  else if(family==8) {
    vec2 v=rot(.4*m*sin(t)+twist*.1)*p;
    float folded=periodicFold(safeAtan(v),s);
    vec2 q=vec2(hyp(v)*cos(folded),hyp(v)*sin(folded));
    f=d*(q.x*.55 +w*.19*sin(q.y*7.0+m*sin(t))
      +w*.07*sin(q.x*6.0-q.y*4.0+m*cos(t)))
      +detail*.4*sin(q.x*12.0+m*sin(t));
  }
  // 9 — Area-warp flow composition: 2 volume-preserving shears deform stripes.
  else if(family==9) {
    vec2 v=p;
    v.x +=w*.22*sin(s*v.y+m*sin(t)+twist*v.x);
    v.y +=w*.18*sin(s*v.x-m*cos(t));
    v.x +=w*.12*sin(3.0*v.y+5.0*v.x+m*cos(t));
    f=d*(v.x*.52 +twist*.07*v.y)
      +detail*.3*sin(v.y*9.0+m*sin(t));
  }
  // 10 — Wave interference fields, continuous nested positive/negative level regions.
  else if(family==10) {
    float h=sin(s*.36*x+3.0*y+m*sin(t))
      +sin(3.0*x-s*.42*y+m*cos(t))
      +w*sin((x+y)*5.0-m*sin(2.0*t));
    f=d*.25*h +twist*.28*r +detail*.4*periodicSin(a,s,4.0*r+m*sin(t));
  }
  // 11 — Pinched axial ribbon whorls, evolving saddle + polar spirals.
  else if(family==11) {
    vec2 q=p+vec2(.08*m*sin(t),.08*m*cos(t));
    float sq=q.x*q.x-q.y*q.y;
    f=d*(.19*sq+w*.22*smoothAnglePhase(q)/TAU
      +twist*.04*q.x*q.y)
      +s*smoothAnglePhase(cMul(q,q)+vec2(.11,0.0))/TAU
      +detail*.5*sin(4.0*r+3.0*a+m*sin(t));
  }
  // 18 — Cassini ovals: constant products of distances to two moving foci.
  else if(family==18){
    vec2 c=vec2(.34+.09*m*cos(t),.10*m*sin(t));
    float product=hyp(p-c)*hyp(p+c);
    f=d*.33*log(1.0+4.0*product)+w*.95*sin(3.0*a+.7*sin(t))
       +twist*.13*(x*x-y*y)+detail*.35*periodicSin(a,s,7.0*r+m*cos(t));
  }
  // 19 — Gyroid: traveling cuts through an actual triply periodic minimal-surface field.
  else if(family==19){
    vec3 v=vec3(x*3.5,y*3.5,1.3*sin(t)+twist*.18*x);
    float gy=sin(v.x)*cos(v.y)+sin(v.y)*cos(v.z)+sin(v.z)*cos(v.x);
    f=d*.31*gy+w*.55*sin(v.y+v.z+m*.7*cos(t))
        +detail*.24*sin(2.0*v.x-3.0*v.z);
  }
  // 20 — 5-fold quasicrystal: irrational-angle wave superposition.
  else if(family==20){
    float qc=0.0;
    for(int i=0;i<5;i++){
      float angle=float(i)*TAU/5.0+.19*sin(t);
      qc+=cos(dot(p,vec2(cos(angle),sin(angle)))*(3.8+w*1.8)
              +m*.75*sin(t+float(i)*TAU/5.0));
    }
    f=d*.19*qc+twist*.12*r+detail*.3*sin(6.0*a+4.0*r+m*cos(t));
  }
  // 21 — Trochoid blossom: angular radial cycles from rolling-circle harmonics.
  else if(family==21){
    float petals=periodicCos(a,s,.7*m*sin(t))+.45*periodicCos(a,s+2.0,-m*.7*cos(t));
    float surface=r*(1.0+w*.1*petals);
    f=d*surface+twist*.3*sin(2.0*a+7.0*r+m*sin(t))
      +detail*.3*periodicSin(a,s,14.0*r-m*cos(t));
  }
  // 22 — Harmonic knots: products and sums of coupled traveling standing waves.
  else if(family==22){
    float p1=sin(3.0*x+2.1*y+.8*m*sin(t));
    float p2=cos(2.7*x-3.4*y+.7*m*cos(t));
    float p3=sin(4.4*y+1.7*x+m*sin(t));
    f=d*.28*(p1*p2+w*.7*p3*cos(2.0*x+sin(t)))
      +twist*.32*x+detail*.42*periodicSin(a,s*.4,r*5.0);
  }
  // 23 — Cubic complex map z^3 - λz with time-dependent branch geometry.
  else if(family==23){
    vec2 z=cMul(cMul(p,p),p)-cMul(p,vec2(.48+.18*m*cos(t),.12*m*sin(t)));
    f=s*smoothAnglePhase(z)/TAU +d*.16*log(1.0+3.0*hyp(z))
      +w*.65*sin(3.0*safeAtan(z)+7.0*hyp(z)+sin(t))
      +detail*.3*sin(3.0*a+10.0*r+m*cos(t));
  }
  // 24 — Logarithmic spiral shells: concentric band phase winds exponentially.
  else if(family==24){
    float spiral=s*smoothAnglePhase(p)/TAU + d*.33*log(1.0+5.0*r);
    f=spiral+w*.7*sin(3.0*a+6.0*r+m*sin(t))
      +twist*.22*sin(8.0*r-m*cos(t))+detail*.27*periodicSin(a,s*.5,12.0*r);
  }
  // 25 — Traveling Voronoi territories from nine independent moving seeds.
  else if(family==25){
    float nearest=100.0,second=100.0;
    for(int j=0;j<9;j++){
      float xx=float(j%3)-1.0,yy=float(j/3)-1.0;
      vec2 seed=vec2(xx,yy)*.53 +
        w*.16*vec2(sin(t+float(j)*2.41),cos(t+float(j)*1.77));
      float dist=length(p-seed);
      second=min(second,max(nearest,dist));
      nearest=min(nearest,dist);
    }
    f=d*.55*nearest +twist*.42*(second-nearest)
       +detail*.4*sin(5.0*x-4.0*y+m*sin(t));
  }
  // 26 — Hyperbolic weave: saddle-plane folds and nonlinear projection.
  else if(family==26){
    float h=atan(sinh(2.0*x)*cos(2.0*y+m*sin(t)));
    float v=atan(sinh(2.0*y)*sin(2.0*x-m*cos(t)));
    f=d*.37*(h+w*.7*v)+twist*.2*x*y
      +detail*.4*periodicSin(a,s*.5,3.0*r+sin(t));
  }
  // 27 — Gielis superformula: flexible superelliptic floral contours.
  else if(family==27){
    float n1=1.8+.7*sin(t),n2=2.0+.9*cos(t),n3=2.6+.6*sin(t);
    float harmonics=s*.25;
    float core=pow(pow(abs(periodicCos(a,harmonics,0.0)),n2)+pow(abs(periodicSin(a,harmonics,0.0)),n3)+.00001,-1.0/n1);
    f=d*(r/max(core,.15)+w*.06*periodicSin(a,s,m*cos(t)))
      +twist*.18*sin(5.0*r+4.0*a+m*sin(t))
      +detail*.23*sin(9.0*r+3.0*a);
  }
  // 28 — Schwarz-Diamond: another distinct TPMS field, sliced dynamically.
  else if(family==28){
    vec3 v=vec3(3.1*x,3.1*y,1.1*m*sin(t)+twist*.25*y);
    float diamond=cos(v.x)*cos(v.y)*cos(v.z)-sin(v.x)*sin(v.y)*sin(v.z);
    f=d*.48*diamond +w*.5*sin(v.x+v.z)
       +detail*.32*sin(3.0*v.y-2.0*v.z+m*cos(t));
  }
  // 29 — Chevron whirl: polar phase creates bending saw-like optical facets.
  else if(family==29){
    float folded=periodicFold(a,s);
    f=d*(.49*x+w*.38*folded*r
      +twist*.07*sin(5.0*y+4.0*x+m*sin(t)))
      +detail*.55*periodicSin(a,s,6.0*r+m*cos(t));
  }
  // 30 — Tropical Terraces: a min-plus (tropical) polynomial field. Level
  // sets are piecewise-linear terraces; creases appear where linear terms tie.
  else if(family==30){
    float g1= 1.6*x+ .9*y+.6*r + .85*m*sin(t);
    float g2=-1.3*x+1.2*y+.5*r + .8*m*cos(t+.9);
    float g3= .7*x-1.5*y+.8*r + .75*m*sin(2.0*t+1.9);
    float g4= 1.4*y-.42*x+.7*r + .7*m*cos(2.0*t+.4);
    float g5= 1.25*(x+y)+.55*r + .65*m*sin(3.0*t+2.6);
    float g6= 1.05*(x-y)+.9*r + .7*m*cos(3.0*t+1.3);
    float tr=min(min(min(g1,g2),min(g3,g4)),min(g5,g6));
    // Distance between the two smallest terms sharpens the crease web.
    float m1=min(min(g1,g2),min(g3,g4));
    float m2=min(min(g5,g6),max(min(g1,g2),min(g3,g4)));
    float crease=clamp(abs(m1-m2),0.0,1.0);
    f=d*(.55*tr+w*.35*crease) + w*.3*periodicSin(a,s,m*cos(t))*r
      + twist*.09*(x*x-y*y) + detail*.35*sin(8.0*x+6.0*y+m*sin(t));
  }
  // 31 — Turing Labyrinth: spectral Allen-Cahn phase separation. Stripes
  // nucleate into spots, reconnect, and dissolve as the bias field breathes.
  else if(family==31){
    float k1=2.0+w*.7, k2=2.3+w*.5;
    float mixv=cos(k1*x+m*sin(t)) + cos(k2*y+.8*m*cos(t))
      + w*.8*cos(1.7*(x+y)+s*.3+m*sin(2.0*t));
    float bias=(1.0+w*.6)*m*sin(t)+twist*.3*r;
    float sharp=1.7+2.4*detail;
    f=d*.42*tanh(sharp*(mixv-bias))
      + detail*.3*sin(5.0*x-4.0*y+m*cos(t));
  }
  // 32 — Vortex Street: a Kármán row of six alternating point vortices
  // drifts through the frame; streamfunction contours are nested cat-eyes.
  else if(family==32){
    float drift=.5*m*sin(t);
    float strain=.55*m*cos(t);
    float psi=0.0;
    for(int i=0;i<6;i++){
      float fi=float(i);
      vec2 vtx=vec2((fi-2.5)*.85+drift,(mod(fi,2.0)-.5)*.7);
      float sgn=(mod(fi,2.0)<.5)?-1.0:1.0;
      psi+=sgn*log(hyp(p-vtx));
    }
    f=d*.3*psi + w*.5*strain*y + twist*.15*x
      + detail*.4*periodicSin(a,s,5.0*r+m*sin(t));
  }
  // 33 — Chladni Webs: nodal fields of a vibrating plate. Mode numbers slide
  // continuously so cells morph through checkerboards, crosses, and eyes.
  else if(family==33){
    float n=1.7+1.0*m*sin(t)+.15*(s-2.0);
    float mm=1.7+1.0*m*cos(t);
    float c1=cos(n*x)*cos(mm*y), c2=cos(mm*x)*cos(n*y);
    f=d*.6*(c1-c2) + w*.5*sin(2.0*n*x+2.0*mm*y+m*sin(t))
      + twist*.2*(x*x-y*y) + detail*.35*sin(7.0*x+5.0*y+m*cos(t));
  }
  // 34 — Umbilic Stars: the elliptic umbilic (D4) catastrophe. Monkey-saddle
  // level sets form three-cusped stars; sweeping linear terms birth and
  // annihilate cusp pairs as the star rotates.
  else if(family==34){
    vec2 q=rot(.45*m*sin(t))*p;
    vec2 z3=cMul(cMul(q,q),q); // Re z^3 = x^3 - 3xy^2
    float sweep=.85*m*(sin(t+1.2)*q.x + cos(t+1.2)*q.y);
    f=d*(.38*z3.x + sweep + w*.3*periodicSin(a,s,m*cos(t))*dot(q,q))
      + twist*.13*(q.x*q.x-q.y*q.y)
      + detail*.4*sin(3.0*a+9.0*r+m*sin(t));
  }
  // 35 — Spirograph Gears: distance field to a rolling hypotrochoid curve.
  // The gear ratio breathes and the wheel turns, drawing cusped string-art.
  else if(family==35){
    float lambda=.24+.09*m*sin(t);
    float bigR=1.15;
    float rho=bigR*lambda;
    float pen=bigR*(.5+.3*sin(float(s)));
    float ratio=(bigR-rho)/rho;
    float wheel=t+m*sin(2.0*t);
    float best=100.0;
    for(int i=0;i<24;i++){
      // Sample the curve from a fixed parameter phase, then rotate the whole
      // gear rigidly. (Shifting θ by t would only close when the gear ratio
      // is an integer — the rotation is periodic for any ratio.)
      float th=float(i)*.2617993878;
      vec2 c=vec2((bigR-rho)*cos(th)+pen*cos(ratio*th),
                  (bigR-rho)*sin(th)-pen*sin(ratio*th));
      c=rot(wheel)*c;
      best=min(best,dot(p-c,p-c));
    }
    best=sqrt(best);
    f=d*(.9*best + twist*.08*r*r) + w*.45*sin(6.0*a+m*cos(t))
      + detail*.35*sin(9.0*best+3.0*a);
  }
  // 36 — Lagrange Garden: a restricted three-body potential. Deep 1/r wells
  // and the saddle ridges between them make bubble territories that merge
  // and split as the bodies complete integer orbits per loop.
  else if(family==36){
    float U=0.0;
    for(int i=0;i<3;i++){
      float fi=float(i);
      float ang=fi*2.0943951 + (1.0+fi)*t;
      float rad=.5+.14*fi + .08*m*sin(t+fi);
      vec2 body=rad*vec2(cos(ang),sin(ang));
      U += (.9-.2*fi)/sqrt(dot(p-body,p-body)+.012);
    }
    f=-d*.42*U + w*.4*periodicSin(a,s,m*cos(t)) + twist*.16*(x*x-y*y)
      + detail*.35*sin(5.0*x-4.0*y+m*sin(t));
  }
  return f+offset;
}

float primaryF(vec2 p,float t) {
 return engineField(p,t,u_engine,u_density,u_warp,u_twist,u_detail,u_symmetry,u_motion,u_offset);
}
float driverF(vec2 p,float t){
 return engineField(p,t,u_breedEngine,u_breedDensity,u_breedWarp,u_breedTwist,
                    u_breedDetail,u_breedSymmetry,u_breedMotion,0.0);
}
float field(vec2 p,float t){
 // OFF is pixel-identical to the original primary field, with no B evaluation.
 float original=primaryF(p,t);
 if(u_breedEnabled==0 || u_breedView==1 || (u_breedStrength<=0.00001 && u_breedView!=2)) return original;
 vec2 q=rot(radians(u_breedAngle))*p/max(u_breedScale,0.2);
 float tb=t*float(u_breedCycles)+u_breedPhase;
 float b=driverF(q,tb);
 if(u_breedView==2) return b;
 float strength=u_breedStrength;
 // Mode 3: driver modulates the primary's *scalar phase*, NOT opacity/overlaid image.
 if(u_breedMode==3) return original+strength*1.65*sin(b*.75);
 // Mode 4: driver-dependent local coordinate rotation of the primary's geometry.
 if(u_breedMode==4){
   float theta=strength*(.32*sin(.65*b)+.12*cos(tb));
   return primaryF(rot(theta)*p,t);
 }
 // Mode 2: the secondary's real scalar values push primary coordinates into folds.
 if(u_breedMode==2){
   vec2 shift=vec2(sin(b*.55+tb),cos(b*.72-tb));
   return primaryF(p+strength*.25*shift,t);
 }
 // Modes 0 / 1: finite-difference secondary gradient drives tangential flow
 // or normal flow. sin(phase) bounds singularities and avoids gigantic UV jumps.
 float eps=0.014;
 float h=sin(.73*b);
 float gx=(sin(.73*driverF(q+vec2(eps,0.0),tb))-h)/eps;
 float gy=(sin(.73*driverF(q+vec2(0.0,eps),tb))-h)/eps;
 vec2 gradient=rot(-radians(u_breedAngle))*vec2(gx,gy)/max(u_breedScale,0.2);
 gradient /= 1.0 + .34*length(gradient);
 vec2 vector=(u_breedMode==0)?vec2(-gradient.y,gradient.x):gradient;
 return primaryF(p+strength*.24*vector,t);
}

// Preserve an unwrapped scalar coordinate until the existing Colorama lookup.
// Local relief is an optical cue, not actual mesh displacement.
float candyStrata(vec2 p,float t,float depth){
 float age=field(p*uStrataZoom,t)+depth*u_strataLayers*.22;
 float cell=fract(age),edge=mix(.49,.06,uStrataSharpness);
 float terrace=floor(age)+smoothstep(.5-edge,.5+edge,cell);
 float rounded=.5-.5*cos(TAU*cell);
 vec2 grad=vec2(dFdx(rounded),dFdy(rounded));
 float shade=dot(grad,normalize(vec2(-.65,.85)))/(length(grad)+.035);
 return .42+terrace/6.+uStrataRelief*(.10*shade+.09*(rounded-.5));
}
