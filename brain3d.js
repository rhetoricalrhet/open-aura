/* Aura Brain 3D — a translucent, anatomically schematic human brain with a
   cortical spreading depression (CSD) wave you can watch, linked to what
   each brain area makes you experience.
   Needs THREE (r128) and THREE.OrbitControls loaded first.
   Units are millimetres. Axes: x = right, y = up, z = forward (anterior).

   Accuracy notes (also shown in the UI):
   - The brain surface is generated, not taken from an MRI. Sizes, lobes and
     the main fissures (lateral/Sylvian, central, calcarine, parieto-occipital)
     are placed at their typical positions; individual gyri are not real.
   - Primary visual cortex (V1) is laid along the calcarine sulcus on the
     inner (medial) face, with central vision at the occipital pole. Each
     V1 point carries visual-field coordinates from Schwartz's log map
     (k = 17.3 mm, a = 0.75 deg; Horton & Hoyt 1991), squeezed sideways to
     fit the unfolded surface (real V1 is folded into the sulcus).
   - The wave advances by geodesic distance over the surface at the speed
     you set (2–5 mm/min) and stays inside one hemisphere.
*/
(function(){
'use strict';
const K=17.3, A=0.75, VSQ=0.55;           // log-map constants, sideways squeeze of V1 onto the mesh
const DET=6;                              // icosphere subdivision (40962 vertices per hemisphere)

/* ---------------- small maths ---------------- */
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const norm3=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len=v=>Math.hypot(v[0],v[1],v[2]);

/* Perlin gradient noise, seeded so the brain looks the same every time */
const perm=new Uint8Array(512);(function(){const p=[];for(let i=0;i<256;i++)p[i]=i;let s=1234567;for(let i=255;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)perm[i]=p[i&255]})();
const G=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]];
function noise(x,y,z){
  const X=Math.floor(x)&255,Y=Math.floor(y)&255,Z=Math.floor(z)&255;x-=Math.floor(x);y-=Math.floor(y);z-=Math.floor(z);
  const f=t=>t*t*t*(t*(t*6-15)+10),u=f(x),v=f(y),w=f(z);
  const g=(h,a,b,c)=>{const q=G[h%12];return q[0]*a+q[1]*b+q[2]*c};
  const A0=perm[X]+Y,AA=perm[A0]+Z,AB=perm[A0+1]+Z,B0=perm[X+1]+Y,BA=perm[B0]+Z,BB=perm[B0+1]+Z;
  const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(g(perm[AA],x,y,z),g(perm[BA],x-1,y,z),u),L(g(perm[AB],x,y-1,z),g(perm[BB],x-1,y-1,z),u),v),
           L(L(g(perm[AA+1],x,y,z-1),g(perm[BA+1],x-1,y,z-1),u),L(g(perm[AB+1],x,y-1,z-1),g(perm[BB+1],x-1,y-1,z-1),u),v),w);
}
/* ridged noise: thin creases between rounded ridges, a decent stand-in for sulci and gyri */
function gyri(p){
  const s=0.085; let x=p[0]*s,y=p[1]*s,z=p[2]*s;
  const wx=noise(x*.5+3.1,y*.5,z*.5)*1.2, wy=noise(x*.5,y*.5+7.7,z*.5)*1.2;   // domain warp makes the folds meander
  const n1=1-Math.abs(noise(x+wx,y+wy,z));
  const n2=1-Math.abs(noise(x*2.1+5,y*2.1+wx,z*2.1));
  return Math.pow(n1,3)*0.8+Math.pow(n2,3)*0.25;
}

/* ---------------- geometry ---------------- */
function icosphere(det){
  const t=(1+Math.sqrt(5))/2;
  let V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm3);
  let F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let d=0;d<det;d++){
    const cache=new Map(),nf=[];
    const mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;let i=cache.get(k);if(i===undefined){const p=V[a],q=V[b];i=V.length;V.push(norm3([(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2]));cache.set(k,i)}return i};
    for(const [a,b,c] of F){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);nf.push([a,ab,ca],[b,bc,ab],[c,ca,bc],[ab,bc,ca])}
    F=nf;
  }
  return {V,F};
}
/* Unit-sphere direction -> right-hemisphere surface (before folding).
   dx>0 lateral, dx<0 folds onto the flat medial face that touches the midline. */
function shape(dx,dy,dz){
  const z=(dz<0?86:78)*dz;
  let y=(dy>0?62:42)*dy;
  const temporal=Math.exp(-Math.pow((dz-0.12)/0.38,2))*smooth(0.05,0.65,dx)*smooth(0,0.7,-dy);
  y-=17*temporal;
  const f=0.5*(dx+Math.sqrt(dx*dx+0.01))-0.05+0.02*dx;
  const x=4.5+64*f*(1-0.18*Math.max(0,dy)*Math.max(0,dy))*(1-(dz>0?0.15:0.1)*dz*dz)+6*temporal;
  return [x,y,z];
}
const medial=(dy,dz)=>{const r=Math.max(0,1-dy*dy-dz*dz);return shape(-Math.sqrt(r),dy,dz)};
const dirpt=(dx,dy,dz)=>{const n=norm3([dx,dy,dz]);return shape(n[0],n[1],n[2])};

/* Landmark curves (right hemisphere). Each becomes a dense polyline. */
function densify(pts,step){const out=[pts[0]];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.max(1,Math.ceil(len(sub(b,a))/step));for(let j=1;j<=n;j++){const t=j/n;out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t])}}return out}
const LM={
  calcarine:densify([dirpt(0.3,-0.04,-0.95),dirpt(0.08,-0.05,-1),medial(-0.06,-0.94),medial(-0.08,-0.84),medial(-0.10,-0.70),medial(-0.12,-0.56),medial(-0.14,-0.42),medial(-0.15,-0.28),medial(-0.15,-0.16)],1),
  parietoOcc:densify([medial(-0.12,-0.52),medial(0.15,-0.57),medial(0.45,-0.60),medial(0.72,-0.55),dirpt(0.05,0.95,-0.42)],1.5),
  central:densify([dirpt(0.02,0.99,-0.10),dirpt(0.35,0.90,-0.05),dirpt(0.62,0.72,0.02),dirpt(0.84,0.46,0.10),dirpt(0.95,0.20,0.17)],1.5),
  sylvian:densify([dirpt(0.70,-0.55,0.48),dirpt(0.92,-0.22,0.30),dirpt(0.99,-0.02,0.08),dirpt(0.95,0.14,-0.14),dirpt(0.84,0.34,-0.34)],1.5),
};
function closestOn(poly,p){ // -> {d, i, s(arc length), q(point)}
  let best=1e9,bi=0;for(let i=0;i<poly.length;i++){const q=poly[i],d=(q[0]-p[0])**2+(q[1]-p[1])**2+(q[2]-p[2])**2;if(d<best){best=d;bi=i}}
  return {d:Math.sqrt(best),i:bi,q:poly[bi]};
}
const arcLen=poly=>{const s=[0];for(let i=1;i<poly.length;i++)s.push(s[i-1]+len(sub(poly[i],poly[i-1])));return s};
const CAL_S=arcLen(LM.calcarine), CEN_S=arcLen(LM.central);
const hwV1=u=>VSQ*K*Math.atan(Math.exp(u/K)-1);      // half-width of V1 on the mesh at distance u from the foveal point

/* Regions */
const R={NONE:0,V1:1,V23:2,LEG:3,TRUNK:4,ARM:5,HAND:6,FACE:7,M1:8,WERN:9,BROCA:10};
const REGION_NAMES={1:'Primary visual cortex (V1)',2:'Visual areas V2/V3',3:'Touch map: leg',4:'Touch map: trunk',5:'Touch map: arm',6:'Touch map: hand',7:'Touch map: face and mouth',8:'Motor strip',9:"Language: Wernicke's area",10:"Language: Broca's area"};
const CENTERS={WERN:dirpt(0.97,-0.08,-0.24), BROCA:dirpt(0.86,-0.18,0.52), SILENT:dirpt(0.45,0.55,0.72)};

let BRAIN=null; // built once, shared by every instance on the page
function buildBrain(){
  if(BRAIN)return BRAIN;
  const {V,F}=icosphere(DET), n=V.length;
  const base=new Float32Array(n*3), pos=new Float32Array(n*3), region=new Float32Array(n), curv=new Float32Array(n), uu=new Float32Array(n).fill(NaN), vv=new Float32Array(n).fill(NaN);
  for(let i=0;i<n;i++){
    const [dx,dy,dz]=V[i], p=shape(dx,dy,dz);
    base.set(p,i*3);
    // folds: generic gyri + the four big landmark grooves
    let d=2.4*(gyri(p)-0.32);
    const groove=(poly,depth,w)=>{const c=closestOn(poly,p);return -depth*Math.exp(-((c.d/w)**2))};
    d+=groove(LM.sylvian,8,3.2)+groove(LM.central,5,2.4)+groove(LM.calcarine,5,2.4)+groove(LM.parietoOcc,4.5,2.4);
    const medialness=smooth(0.05,-0.15,dx); d*=1-0.35*medialness;     // medial face is smoother
    curv[i]=d;
    // V1 coordinates
    const c=closestOn(LM.calcarine,p);
    let reg=R.NONE;
    if(c.d<26){
      const s=CAL_S[c.i]; const side=Math.sign((p[1]-c.q[1])||1e-6);
      const u=s, v=side*c.d;                                                  // v>0 = above the calcarine = lower visual field
      if(u<=80&&c.i>0&&c.i<LM.calcarine.length-1){
        const hw=hwV1(u);
        if(Math.abs(v)<=hw+0.4){reg=R.V1;uu[i]=u;vv[i]=v}
        else if(Math.abs(v)<=hw+11&&p[2]<-38)reg=R.V23;
      } else if(c.i===0&&c.d<10&&p[2]<-70)reg=R.V23;
    }
    // touch (postcentral) and motor (precentral) strips
    if(reg===R.NONE&&dx>-0.2){
      const cc=closestOn(LM.central,p);
      if(cc.d<13&&cc.d>1.2){
        const t=CEN_S[cc.i]/CEN_S[CEN_S.length-1];
        const behind=p[2]<cc.q[2]-0.3;
        if(behind){reg=t<0.16?R.LEG:t<0.30?R.TRUNK:t<0.45?R.ARM:t<0.68?R.HAND:R.FACE}
        else reg=R.M1;
      }
    }
    if(reg===R.NONE&&len(sub(p,CENTERS.WERN))<15)reg=R.WERN;
    if(reg===R.NONE&&len(sub(p,CENTERS.BROCA))<12)reg=R.BROCA;
    region[i]=reg;
  }
  // displace along the (smooth) normal by the fold depth
  const geoBase=new THREE.BufferGeometry();
  geoBase.setAttribute('position',new THREE.BufferAttribute(base,3));
  const idx=new Uint32Array(F.length*3);F.forEach((f,j)=>idx.set(f,j*3));
  geoBase.setIndex(new THREE.BufferAttribute(idx,1));geoBase.computeVertexNormals();
  const bn=geoBase.attributes.normal.array;
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)pos[i*3+k]=base[i*3+k]+bn[i*3+k]*curv[i];
  // adjacency (CSR) over the smooth surface for geodesic distances
  const nb=Array.from({length:n},()=>new Set());
  for(const [a,b,c] of F){nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b)}
  const off=new Uint32Array(n+1);let tot=0;for(let i=0;i<n;i++){off[i]=tot;tot+=nb[i].size}off[n]=tot;
  const adj=new Uint32Array(tot),w=new Float32Array(tot);
  for(let i=0;i<n;i++){let k=off[i];for(const j of nb[i]){adj[k]=j;w[k]=Math.hypot(base[i*3]-base[j*3],base[i*3+1]-base[j*3+1],base[i*3+2]-base[j*3+2]);k++}}
  // region index lists and label anchors
  const lists={};for(let i=0;i<n;i++){const r=region[i];if(r)(lists[r]||(lists[r]=[])).push(i)}
  const anchor={};for(const r in lists){let x=0,y=0,z=0;for(const i of lists[r]){x+=pos[i*3];y+=pos[i*3+1];z+=pos[i*3+2]}const m=lists[r].length;anchor[r]=[x/m,y/m,z/m]}
  BRAIN={n,F,idx,base,pos,region,curv,uu,vv,off,adj,w,lists,anchor};
  return BRAIN;
}
function nearestVertex(p){const B=buildBrain();let best=1e18,bi=0;for(let i=0;i<B.n;i++){const d=(B.base[i*3]-p[0])**2+(B.base[i*3+1]-p[1])**2+(B.base[i*3+2]-p[2])**2;if(d<best){best=d;bi=i}}return bi}
function v1Vertex(u,v){const B=buildBrain();let best=1e18,bi=0;for(const i of B.lists[R.V1]){const d=(B.uu[i]-u)**2+(B.vv[i]-v)**2;if(d<best){best=d;bi=i}}return bi}
function fieldToV1(E,thDeg){ // visual field point -> mesh V1 coords (u along calcarine, v across)
  const th=thDeg*Math.PI/180, x=E*Math.cos(th)+A, y=E*Math.sin(th);
  return [K*Math.log(Math.hypot(x,y)/A), -VSQ*K*Math.atan2(y,x)];
}
function v1ToField(u,v){const wr=u+K*Math.log(A), wi=-v/VSQ, e=Math.exp(wr/K);return [e*Math.cos(wi/K)-A, e*Math.sin(wi/K)]}

/* geodesic distance (Dijkstra with a binary heap) */
function geodesic(src){
  const B=buildBrain(), n=B.n, dist=new Float32Array(n).fill(1e9), heap=new Uint32Array(B.adj.length+n), hd=new Float32Array(B.adj.length+n);
  let hs=0;
  const push=(i,d)=>{let k=hs++;heap[k]=i;hd[k]=d;while(k>0){const p=(k-1)>>1;if(hd[p]<=hd[k])break;[heap[p],heap[k]]=[heap[k],heap[p]];[hd[p],hd[k]]=[hd[k],hd[p]];k=p}};
  const pop=()=>{const top=heap[0],td=hd[0];hs--;heap[0]=heap[hs];hd[0]=hd[hs];let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<hs&&hd[l]<hd[m])m=l;if(r<hs&&hd[r]<hd[m])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];[hd[m],hd[k]]=[hd[k],hd[m]];k=m}return [top,td]};
  dist[src]=0;push(src,0);
  while(hs){const [i,d]=pop();if(d>dist[i])continue;for(let k=B.off[i];k<B.off[i+1];k++){const j=B.adj[k],nd=d+B.w[k];if(nd<dist[j]){dist[j]=nd;push(j,nd)}}}
  return dist;
}

/* ---------------- scenarios ---------------- */
/* Each wave: start vertex, direction it heads (a point), half-width of the wave segment, how far it gets, delay in minutes. */
const SCENARIOS={
  visual:{label:'Typical visual aura',conf:'Established',blurb:'One wave starts in visual cortex near central vision and travels forward along the calcarine sulcus, then dies out.'},
  sensory:{label:'Visual, then tingling (one wave)',conf:'Plausible',blurb:'The same wave keeps going over the back of the brain until it reaches the touch map. If one wave did it all, the tingling would start about half an hour after the zigzags.'},
  twowaves:{label:'Visual, then tingling (two waves)',conf:'Hypothesis',blurb:'A second wave starts in parietal cortex while the first is still in visual cortex. A 2025 fMRI study of sensory aura (Gollion et al.) saw spreading changes in parietal cortex, sometimes in both hemispheres.'},
  language:{label:'Visual, then speech trouble',conf:'Plausible',blurb:'The wave heads down and forward over the side of the brain toward the language areas, which are in the left hemisphere for most people.'},
  silent:{label:'A silent wave (no aura)',conf:'Speculation',blurb:'A wave in cortex that has no map you would notice. Some researchers propose waves like this might trigger migraine without aura. Unproven.'},
};
function wavesFor(sc,opt){
  const B=buildBrain();
  const u0v0=fieldToV1(opt.E0,opt.th0), s0=v1Vertex(u0v0[0],u0v0[1]);
  const P=i=>[B.base[i*3],B.base[i*3+1],B.base[i*3+2]];
  const calEnd=LM.calcarine[LM.calcarine.length-1];
  const hand=B.anchor[R.HAND], wern=CENTERS.WERN;
  const W=[];
  if(sc==='silent'){W.push({src:nearestVertex(CENTERS.SILENT),to:null,half:180,max:34,delay:0});return W}
  if(sc==='visual'||sc==='twowaves')W.push({src:s0,to:calEnd,half:75,max:78,delay:0});
  if(sc==='twowaves'){const pp=[hand[0]-4,hand[1]+2,hand[2]-13];W.push({src:nearestVertex(pp),to:null,half:180,max:30,delay:7})}
  // a travelling wave segment that follows a band of cortex toward an area (geodesic corridor), then spreads a little around it
  if(sc==='sensory'){W.push({src:s0,dst:nearestVertex([hand[0]+2,hand[1]-9,hand[2]-7]),slack:12,spread:17,max:0,delay:0})}
  if(sc==='language'){W.push({src:s0,dst:nearestVertex(wern),slack:16,spread:12,max:0,delay:0})}
  return W;
}

/* ---------------- shaders ---------------- */
const VERT=`
attribute float aD1;attribute float aA1;attribute float aD2;attribute float aA2;attribute float aReg;attribute float aCurv;
varying vec3 vN;varying vec3 vV;varying float vD1;varying float vA1;varying float vD2;varying float vA2;varying float vReg;varying float vCurv;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=-mv.xyz;
vD1=aD1;vA1=aA1;vD2=aD2;vA2=aA2;vReg=aReg;vCurv=aCurv;gl_Position=projectionMatrix*mv;}`;
const FRAG=`
precision highp float;
uniform float uR1;uniform float uR2;uniform float uM1;uniform float uM2;uniform float uTime;uniform float uRegions;uniform float uFocus;uniform float uDZ;uniform float uRZ;uniform float uDim;
varying vec3 vN;varying vec3 vV;varying float vD1;varying float vA1;varying float vD2;varying float vA2;varying float vReg;varying float vCurv;
vec2 wave(float d,float a,float R,float mx){
  if(a<0.02||R<=0.0)return vec2(0.0);
  float s=R-d; float fade=1.0-smoothstep(mx-7.0,mx,d);
  float front=exp(-pow((s-0.8)/1.3,2.0))*step(-2.5,s)*fade;
  float dep=smoothstep(1.5,4.5,s)*(1.0-smoothstep(uDZ,uDZ+uRZ,s))*fade;
  return vec2(front*a,dep*a);
}
void main(){
  vec3 N=normalize(vN); if(!gl_FrontFacing)N=-N;
  float ndv=abs(dot(N,normalize(vV)));
  float fres=pow(1.0-ndv,2.0);
  float sulc=clamp(-vCurv/4.0,0.0,1.0), crown=clamp(vCurv/1.6,0.0,1.0);
  vec3 col=mix(vec3(0.16,0.20,0.33),vec3(0.80,0.86,1.0),fres);
  col=mix(col,vec3(0.07,0.08,0.16),sulc*0.55)+crown*0.05;
  float alpha=(0.06+0.46*fres+0.10*sulc)*uDim;
  int r=int(vReg+0.5); vec3 rc=vec3(0.0); float ra=0.0;
  if(uRegions>0.5){
    if(r==1){rc=vec3(0.18,0.86,0.80);ra=0.40;}
    else if(r==2){rc=vec3(0.22,0.58,0.78);ra=0.20;}
    else if(r>=3&&r<=7){rc=vec3(1.0,0.46,0.62);ra=0.28;if(r==6)ra=0.40;}
    else if(r==8){rc=vec3(1.0,0.62,0.25);ra=0.22;}
    else if(r>=9){rc=vec3(0.70,0.52,1.0);ra=0.32;}
  }
  bool foc=(uFocus>0.5)&&(abs(vReg-uFocus)<0.5||(uFocus>19.5&&r>=3&&r<=7));
  if(foc){float pulse=0.6+0.4*sin(uTime*3.0);if(ra==0.0)rc=vec3(1.0);ra=max(ra,0.55*pulse+0.25);}
  col=mix(col,rc,ra); alpha=max(alpha,ra*0.85*uDim);
  vec2 w1=wave(vD1,vA1,uR1,uM1), w2=wave(vD2,vA2,uR2,uM2);
  float front=max(w1.x,w2.x), dep=max(w1.y,w2.y)*(1.0-front);
  float flick=0.78+0.22*sin(uTime*6.0+vD1*2.1+vD2*1.7);
  col=mix(col,vec3(0.09,0.07,0.28),dep*0.85); alpha=mix(alpha,0.78,dep*0.75);
  col=mix(col,vec3(1.0,0.84,0.42)*1.35*flick,front); alpha=mix(alpha,1.0,front);
  gl_FragColor=vec4(col,alpha);
}`;

/* ---------------- styles ---------------- */
const CSS=`
.ab{--ab-ink:var(--ink,#1a1f33);--ab-muted:var(--muted,#5b6482);--ab-line:var(--line,#dde1ec);--ab-surface:var(--surface,#fff);--ab-bg:var(--bg,#f3f4f8);--ab-accent:var(--accent,#3c4fd6);--ab-spark:var(--spark,#c97a0c);--ab-warn:var(--warn,#b8382a);
  display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:.8rem;color:var(--ab-ink);font-size:.95rem}
@media (max-width:860px){.ab{grid-template-columns:minmax(0,1fr)}}
.ab-stage{position:relative;border-radius:12px;overflow:hidden;background:radial-gradient(120% 90% at 50% 40%,#18203a 0%,#090c16 70%);aspect-ratio:4/3;min-width:0;touch-action:none}
@media (max-width:560px){.ab-stage{aspect-ratio:4/5}.ab-tog{bottom:2.9rem}.ab-views button,.ab-tog button{font-size:.72rem;padding:.32rem .55rem}.ab-hud{font-size:.72rem}.ab-hud b{font-size:1.05rem}.ab-lab{font-size:.6rem}}
.ab-stage canvas{display:block;width:100%;height:100%}
.ab-hud{position:absolute;left:.7rem;top:.6rem;right:.7rem;display:flex;justify-content:space-between;gap:.5rem;pointer-events:none;color:#e9edff;font-size:.8rem}
.ab-hud b{font-family:var(--f-mono,ui-monospace,Menlo,monospace);font-size:1.25rem;font-variant-numeric:tabular-nums;font-weight:600;display:block;line-height:1.1}
.ab-hud .ab-sc{text-align:right;max-width:60%}
.ab-conf{display:inline-block;font-family:var(--f-mono,ui-monospace,monospace);font-size:.66rem;letter-spacing:.08em;text-transform:uppercase;padding:.12rem .5rem;border-radius:999px;margin-top:.25rem;background:rgba(255,255,255,.12);color:#fff}
.ab-conf[data-c="Established"]{background:#1f6f4a}.ab-conf[data-c="Plausible"]{background:#3a4fb8}.ab-conf[data-c="Hypothesis"]{background:#8a5a12}.ab-conf[data-c="Speculation"]{background:#7a2e3a}
.ab-views{position:absolute;right:.6rem;bottom:.6rem;display:flex;gap:.3rem;flex-wrap:wrap;justify-content:flex-end}
.ab-views button,.ab-tog button{font:inherit;font-size:.75rem;font-weight:600;padding:.35rem .6rem;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(10,14,28,.6);color:#e9edff;cursor:pointer;backdrop-filter:blur(4px)}
.ab-views button[aria-pressed="true"],.ab-tog button[aria-pressed="true"]{background:#e9edff;color:#0b1020}
.ab-views button:focus-visible,.ab-tog button:focus-visible{outline:2px solid #ffd27a;outline-offset:1px}
.ab-tog{position:absolute;left:.6rem;bottom:.6rem;display:flex;gap:.3rem;flex-wrap:wrap}
.ab-labels{position:absolute;inset:0;pointer-events:none}
.ab-lab{position:absolute;transform:translate(-50%,-50%);font-size:.68rem;font-weight:600;color:#fff;background:rgba(8,10,22,.62);border:1px solid rgba(255,255,255,.18);padding:.1rem .4rem;border-radius:6px;white-space:nowrap}
.ab-lab.on{border-color:#ffd27a;color:#ffe7b0}
.ab-side{display:grid;gap:.6rem;align-content:start;min-width:0}
.ab-now{background:var(--ab-bg);border-radius:10px;padding:.7rem .8rem;min-height:5.5em}
.ab-now h4{margin:0 0 .25rem;font-family:var(--f-mono,ui-monospace,monospace);font-size:.7rem;letter-spacing:.1em;text-transform:uppercase;color:var(--ab-muted);font-weight:500}
.ab-now ul{margin:0;padding-left:1.1rem}.ab-now li{margin:.2rem 0}
.ab-now .ab-warn{color:var(--ab-warn)}
.ab-insets{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:.5rem}
.ab-inset{background:#0d1020;border-radius:10px;padding:.4rem;color:#cfd6f5;font-size:.7rem;text-align:center}
.ab-inset canvas{width:100%;aspect-ratio:1/1;display:block}
.ab-inset svg{width:100%;height:auto;display:block;max-height:11rem}
.ab-feed{margin:0;padding:0;list-style:none;display:grid;gap:.25rem;font-size:.85rem}
.ab-feed li{display:grid;grid-template-columns:3.4rem minmax(0,1fr);gap:.4rem;padding:.3rem .45rem;border-radius:6px;background:var(--ab-bg);opacity:.55}
.ab-feed li.past{opacity:1}
.ab-feed li b{font-family:var(--f-mono,ui-monospace,monospace);font-variant-numeric:tabular-nums;font-weight:600;color:var(--ab-accent)}
.ab-blurb{font-size:.85rem;color:var(--ab-muted);margin:0}
.ab-controls{grid-column:1/-1;display:grid;gap:.6rem}
.ab-row{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}
.ab-row input[type=range]{flex:1 1 12rem;accent-color:var(--ab-accent);min-width:0}
.ab-play{font:inherit;font-weight:700;border:0;border-radius:999px;width:2.6rem;height:2.6rem;flex:none;background:var(--ab-accent);color:var(--ab-surface);cursor:pointer}
.ab-play:focus-visible{outline:3px solid var(--ab-spark);outline-offset:2px}
.ab-clock{font-family:var(--f-mono,ui-monospace,monospace);font-variant-numeric:tabular-nums;min-width:3.6rem;text-align:right}
.ab-select{font:inherit;font-size:.9rem;padding:.45rem .6rem;border-radius:8px;border:1px solid var(--ab-line);background:var(--ab-surface);color:var(--ab-ink);max-width:100%}
.ab-seg{display:inline-flex;border:1px solid var(--ab-line);border-radius:8px;overflow:hidden}
.ab-seg button{font:inherit;font-size:.85rem;padding:.42rem .65rem;border:0;background:var(--ab-bg);color:var(--ab-ink);cursor:pointer}
.ab-seg button+button{border-left:1px solid var(--ab-line)}
.ab-seg button[aria-pressed="true"]{background:var(--ab-accent);color:var(--ab-surface);font-weight:600}
.ab-ticks{position:relative;height:1rem;margin:-.3rem 4.2rem 0 3.2rem}
.ab-tick{position:absolute;top:0;transform:translateX(-50%);font-size:.62rem;font-family:var(--f-mono,ui-monospace,monospace);color:var(--ab-muted);white-space:nowrap}
.ab-note{font-size:.78rem;color:var(--ab-muted);margin:0}
.ab-fallback{padding:1rem;color:#e9edff}
.ab [hidden],.abt[hidden],.abt [hidden]{display:none!important}
`;
function injectCSS(){if(document.getElementById('ab-css'))return;const s=document.createElement('style');s.id='ab-css';s.textContent=CSS;document.head.appendChild(s)}

/* body map (front view: the figure's right is on the viewer's left) */
const BODY_SVG=`<svg viewBox="0 0 120 150" aria-hidden="true">
<g fill="#2a3150" stroke="#55608f" stroke-width="1">
<path data-p="face-R" d="M60 7a13 13 0 0 0 0 26z"/><path data-p="face-L" d="M60 7a13 13 0 0 1 0 26z"/>
<rect data-p="trunk" x="44" y="36" width="32" height="46" rx="8"/>
<rect data-p="arm-R" x="30" y="38" width="11" height="40" rx="5"/><rect data-p="arm-L" x="79" y="38" width="11" height="40" rx="5"/>
<circle data-p="hand-R" cx="35.5" cy="85" r="6.5"/><circle data-p="hand-L" cx="84.5" cy="85" r="6.5"/>
<rect data-p="leg-R" x="46" y="84" width="12" height="54" rx="5"/><rect data-p="leg-L" x="62" y="84" width="12" height="54" rx="5"/>
</g>
<text x="20" y="148" fill="#9aa3c2" font-size="9">right</text><text x="86" y="148" fill="#9aa3c2" font-size="9">left</text>
</svg>`;

/* ---------------- the component ---------------- */
function create(el,opts){
  opts=Object.assign({controls:true,maxT:45},opts||{});
  injectCSS();
  el.classList.add('ab');
  if(!window.THREE||!THREE.OrbitControls){el.innerHTML='<div class="ab-fallback">The 3D view needs WebGL and could not load here.</div>';return null}
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.innerHTML=`
  <div class="ab-stage">
    <div class="ab-labels"></div>
    <div class="ab-hud"><div><b class="ab-hclock">0:00</b><span>minutes into the aura</span></div><div class="ab-sc"><span class="ab-hsc"></span><br><span class="ab-conf"></span></div></div>
    <div class="ab-tog">
      <button data-t="labels" aria-pressed="true">Labels</button><button data-t="regions" aria-pressed="true">Areas</button><button data-t="pathway" aria-pressed="false">Visual pathway</button>
    </div>
    <div class="ab-views">
      <button data-v="back">Back</button><button data-v="inside">Inside face</button><button data-v="side">Side</button><button data-v="top">Top</button>
    </div>
  </div>
  <div class="ab-side">
    <div class="ab-now"><h4>What you'd notice now</h4><div class="ab-nowtxt"></div></div>
    <div class="ab-insets">
      <div class="ab-inset"><canvas class="ab-field"></canvas>Your vision (cross = where you look)</div>
      <div class="ab-inset ab-body">${BODY_SVG}Your body</div>
    </div>
    <p class="ab-blurb"></p>
    <ol class="ab-feed"></ol>
  </div>
  ${opts.controls?`<div class="ab-controls">
    ${opts.controls===true?`<div class="ab-row"><button class="ab-play" aria-label="Play">▶</button><input type="range" class="ab-time" min="0" max="${opts.maxT}" step="0.01" value="0" aria-label="Minutes since aura onset"><span class="ab-clock">0:00</span></div>
    <div class="ab-ticks"></div>`:''}
    <div class="ab-row">
      <label class="ab-note" for="ab-scn-${el.id||'x'}">Scenario</label>
      <select class="ab-select ab-scn" id="ab-scn-${el.id||'x'}">${Object.entries(SCENARIOS).map(([k,s])=>`<option value="${k}">${s.label}</option>`).join('')}</select>
      ${opts.controls===true?`<span class="ab-seg ab-sidesel" role="group" aria-label="Side of vision"><button data-s="-1">Aura on left</button><button data-s="1">Aura on right</button></span>`:''}
    </div>
  </div>`:''}`;
  const q=s=>el.querySelector(s);
  const stage=q('.ab-stage'), labelsEl=q('.ab-labels');
  const state={t:0,side:1,E0:2.5,th0:15,v:3,scenario:'visual',playing:false,rate:60,labels:true,regions:true,pathway:false,view:'back',focus:0,maxT:opts.maxT};
  const B=buildBrain();

  /* renderer */
  let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){stage.innerHTML='<div class="ab-fallback">The 3D view needs WebGL, which this browser has turned off.</div>';return null}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  stage.prepend(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(34,4/3,5,2000);
  camera.position.set(110,70,-260);
  const controls=new THREE.OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.enablePan=false;controls.minDistance=120;controls.maxDistance=520;controls.target.set(0,0,-10);

  /* hemispheres */
  const uniforms={uR1:{value:0},uR2:{value:0},uM1:{value:80},uM2:{value:80},uTime:{value:0},uRegions:{value:1},uFocus:{value:0},uDZ:{value:12},uRZ:{value:15},uDim:{value:1}};
  function hemi(sign){
    const g=new THREE.BufferGeometry();
    const p=new Float32Array(B.pos);if(sign<0)for(let i=0;i<B.n;i++)p[i*3]*=-1;
    g.setAttribute('position',new THREE.BufferAttribute(p,3));
    let ix=B.idx;if(sign<0){ix=new Uint32Array(B.idx);for(let i=0;i<ix.length;i+=3){const t=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=t}}
    g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();
    const far=new Float32Array(B.n).fill(1e9),zero=new Float32Array(B.n);
    g.setAttribute('aD1',new THREE.BufferAttribute(far.slice(),1));g.setAttribute('aA1',new THREE.BufferAttribute(zero.slice(),1));
    g.setAttribute('aD2',new THREE.BufferAttribute(far.slice(),1));g.setAttribute('aA2',new THREE.BufferAttribute(zero.slice(),1));
    g.setAttribute('aReg',new THREE.BufferAttribute(B.region,1));g.setAttribute('aCurv',new THREE.BufferAttribute(B.curv,1));
    const u={};for(const k in uniforms)u[k]=sign>0?uniforms[k]:{value:uniforms[k].value};   // the inactive side gets its own copies
    const m=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(g,m);scene.add(mesh);return mesh;
  }
  const HR=hemi(1), HL=hemi(-1);
  // give both sides the same uniform objects so time/regions/focus stay in sync; wave radii are zeroed on the inactive side per frame
  HL.material.uniforms=Object.assign({},uniforms,{uR1:{value:0},uR2:{value:0},uDim:{value:1}});
  HR.material.uniforms=Object.assign({},uniforms,{uR1:{value:0},uR2:{value:0},uDim:{value:1}});

  /* visual pathway: eyes, optic nerves, chiasm, tracts, LGN, optic radiations */
  const path=new THREE.Group();scene.add(path);path.visible=false;
  const pulses=[];
  (function(){
    const eyeL=[-31,-40,90],eyeR=[31,-40,90],chi=[0,-46,42],lgnL=[-23,-28,-8],lgnR=[23,-28,-8],v1L=[-7,-6,-66],v1R=[7,-6,-66];
    const eyeMat=new THREE.MeshBasicMaterial({color:0xcfd8ff,transparent:true,opacity:.35});
    [eyeL,eyeR].forEach(p=>{const s=new THREE.Mesh(new THREE.SphereGeometry(11,24,16),eyeMat);s.position.set(...p);path.add(s)});
    const LF=0x5fe0ff, RF=0xffb347;                     // left-field signals cyan (go to the right brain), right-field amber
    const V=a=>new THREE.Vector3(...a);
    const fiber=(pts,col)=>{const c=new THREE.CatmullRomCurve3(pts.map(V));const m=new THREE.Mesh(new THREE.TubeGeometry(c,80,0.9,6,false),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));path.add(m);
      for(let k=0;k<3;k++){const s=new THREE.Mesh(new THREE.SphereGeometry(1.8,10,8),new THREE.MeshBasicMaterial({color:col,blending:THREE.AdditiveBlending,transparent:true}));path.add(s);pulses.push({c,s,o:k/3})}};
    const off=(p,dx)=>[p[0]+dx,p[1],p[2]];
    // left eye: nasal half (sees the LEFT field) crosses to the right brain; temporal half (sees the right field) stays left
    fiber([off(eyeL,4),[-14,-44,62],[ 2,-46,42],[16,-40,22],off(lgnR,0),[34,-20,-30],[22,-10,-52],v1R],LF);
    fiber([off(eyeL,-4),[-22,-44,62],[-5,-46,42],[-16,-40,22],off(lgnL,0),[-34,-20,-30],[-22,-10,-52],v1L],RF);
    // right eye: temporal half sees the LEFT field and stays right; nasal half sees the right field and crosses left
    fiber([off(eyeR,4),[22,-44,62],[5,-46,42],[16,-40,22],off(lgnR,0),[34,-20,-30],[22,-10,-52],v1R],LF);
    fiber([off(eyeR,-4),[14,-44,62],[-2,-46,42],[-16,-40,22],off(lgnL,0),[-34,-20,-30],[-22,-10,-52],v1L],RF);
    // a target in the left half of vision, with light reaching both eyes
    const star=new THREE.Mesh(new THREE.OctahedronGeometry(5),new THREE.MeshBasicMaterial({color:LF}));star.position.set(-95,-20,250);path.add(star);
    const lm=new THREE.LineBasicMaterial({color:LF,transparent:true,opacity:.5});
    [eyeL,eyeR].forEach(e=>{const g=new THREE.BufferGeometry().setFromPoints([star.position,V(e)]);path.add(new THREE.Line(g,lm))});
  })();

  /* wave state */
  let waves=[], onsets={}, dirty=true, distCache=new Map();
  const activeHemi=()=>state.scenario==='language'?-1:(state.side>0?-1:1);  // aura on the right = left hemisphere (-1)
  function recompute(){
    dirty=false;
    waves=wavesFor(state.scenario,state);
    const hm=activeHemi()>0?HR:HL, other=activeHemi()>0?HL:HR;
    const P=i=>[B.base[i*3],B.base[i*3+1],B.base[i*3+2]];
    onsets={};
    ['1','2'].forEach((k,wi)=>{
      const D=hm.geometry.attributes['aD'+k], Al=hm.geometry.attributes['aA'+k];
      const Do=other.geometry.attributes['aD'+k], Ao=other.geometry.attributes['aA'+k];
      Do.array.fill(1e9);Ao.array.fill(0);Do.needsUpdate=Ao.needsUpdate=true;
      const w=waves[wi];
      if(!w){D.array.fill(1e9);Al.array.fill(0);D.needsUpdate=Al.needsUpdate=true;return}
      let dist=distCache.get(w.src);if(!dist){dist=geodesic(w.src);distCache.set(w.src,dist);if(distCache.size>24)distCache.delete(distCache.keys().next().value)}
      const s=P(w.src), allow=Al.array;
      if(w.dst!==undefined){
        let d2=distCache.get(w.dst);if(!d2){d2=geodesic(w.dst);distCache.set(w.dst,d2)}
        const D0=dist[w.dst];
        // stay in a band along the shortest route, then fan out around the target area
        for(let i=0;i<B.n;i++)allow[i]=Math.max(1-smooth(w.slack*0.6,w.slack,dist[i]+d2[i]-D0),1-smooth(w.spread*0.7,w.spread,d2[i]));
        w.max=D0+w.spread;
      } else {
        const dir=w.to?norm3(sub(w.to,s)):null, c1=Math.cos((w.half+12)*Math.PI/180), c2=Math.cos(Math.max(0,w.half-6)*Math.PI/180);
        for(let i=0;i<B.n;i++){
          if(!dir){allow[i]=1;continue}
          const v=sub(P(i),s), l=len(v);
          allow[i]=l<6?1:smooth(c1,c2,dot(v,dir)/l);
        }
      }
      // typical auras do not enter the motor strip (weakness = hemiplegic migraine, a different, rare condition)
      for(const i of B.lists[R.M1])allow[i]=0;
      // waves that run until they reach an area
      if(w.reach){let m=1e9;for(const i of B.lists[w.reach]){if(allow[i]>0.5&&dist[i]<m)m=dist[i]}w.max=(m<1e8?m:80)+w.extra}
      D.array.set(dist);D.needsUpdate=Al.needsUpdate=true;
      for(const r in B.lists){let m=1e9;for(const i of B.lists[r]){if(allow[i]>0.5&&dist[i]<w.max-4&&dist[i]<m)m=dist[i]}
        if(m<1e8){const t=w.delay+m/state.v;if(!(r in onsets)||t<onsets[r])onsets[r]=t}}
    });
    hm.material.uniforms.uDim.value=1;
    buildFeed();
  }

  /* experience text */
  const fieldSide=()=>activeHemi()<0?'right':'left';
  function experience(r,hemi){
    const body=hemi<0?'right':'left', field=hemi<0?'right':'left', lang=hemi<0;
    switch(+r){
      case 1:return `Shimmering zigzag edge with a blurred or blank patch behind it, in the ${field} half of your vision`;
      case 2:return 'Shapes, edges or colours may look distorted (visual areas around V1)';
      case 3:return `Tingling in the ${body} leg (uncommon)`;
      case 4:return `Tingling down the ${body} side of the body (uncommon)`;
      case 5:return `Tingling creeps up the ${body} arm`;
      case 6:return `Pins and needles start in the ${body} fingers and hand`;
      case 7:return `Tingling reaches the ${body} side of the lips, tongue and face. Hand plus mouth together is called cheiro-oral`;
      case 8:return `Weakness on the ${body} side. That is hemiplegic migraine: rare, and it needs a doctor's assessment`;
      case 9:return lang?'Trouble finding words or understanding speech (language aura)':'Usually nothing: for most people this right-side area does not handle language';
      case 10:return lang?'Speech may come out jumbled or slow':'Usually nothing on the right side';
    }
    return '';
  }
  function buildFeed(){
    const feed=q('.ab-feed');feed.innerHTML='';
    const items=Object.entries(onsets).filter(([r])=>r!=='2').sort((a,b)=>a[1]-b[1]);
    if(!items.length){const li=document.createElement('li');li.className='past';li.innerHTML='<b>—</b><span></span>';li.lastChild.textContent='No symptoms: the wave never reaches an area with a map you would notice.';feed.appendChild(li)}
    for(const [r,t] of items){const li=document.createElement('li');li.dataset.t=t;li.innerHTML=`<b>${fmt(t)}</b><span></span>`;li.lastChild.textContent=experience(r,activeHemi());feed.appendChild(li)}
    const sc=SCENARIOS[state.scenario];
    q('.ab-blurb').textContent=sc.blurb+(state.scenario==='language'&&state.side<0?' Language areas sit on the left for most people, so this scenario always uses the left hemisphere (aura on the right).':'');
    q('.ab-hsc').textContent=sc.label;const cf=q('.ab-conf');cf.textContent=sc.conf;cf.dataset.c=sc.conf;
    const ticks=q('.ab-ticks');if(ticks){ticks.innerHTML='';for(const [r,t] of items){if(t>state.maxT)continue;const s=document.createElement('span');s.className='ab-tick';s.style.left=(t/state.maxT*100)+'%';s.textContent='▲'+(r==='1'?' vision':+r>=3&&+r<=7?' touch':+r>=9?' words':'');ticks.appendChild(s)}}
  }
  const fmt=t=>Math.floor(t)+':'+String(Math.floor((t%1)*60)).padStart(2,'0');

  /* labels */
  const LABELS=[
    {k:1,t:'V1 · primary visual cortex',m:1},{k:'pole',t:'Occipital pole (central vision)',m:1},{k:'cal',t:'Calcarine sulcus',m:1},
    {k:6,t:'Hand area',m:0},{k:7,t:'Face area',m:0},{k:'cs',t:'Central sulcus',m:0},{k:9,t:'Language (Wernicke)',m:0},{k:10,t:'Language (Broca)',m:0},{k:'syl',t:'Lateral (Sylvian) fissure',m:0}];
  const anchorOf=k=>k==='pole'?LM.calcarine[1]:k==='cal'?LM.calcarine[Math.floor(LM.calcarine.length*0.6)]:k==='cs'?LM.central[Math.floor(LM.central.length*0.35)]:k==='syl'?LM.sylvian[Math.floor(LM.sylvian.length*0.5)]:B.anchor[k];
  const labEls=LABELS.map(L=>{const d=document.createElement('span');d.className='ab-lab';d.textContent=L.t;labelsEl.appendChild(d);return d});
  const vtmp=new THREE.Vector3();
  function placeLabels(){
    labelsEl.hidden=!state.labels;if(!state.labels)return;
    const h=activeHemi(),W=stage.clientWidth,H=stage.clientHeight;
    LABELS.forEach((L,j)=>{const a=anchorOf(L.k),d=labEls[j];if(!a){d.hidden=true;return}
      vtmp.set(a[0]*h,a[1],a[2]).project(camera);
      const on=onsets[L.k]!==undefined&&state.t>=onsets[L.k];
      const show=state.view==='inside'?L.m===1:state.view==='side'||state.view==='top'?L.m===0:true;
      d.hidden=vtmp.z>1||!show;d.style.left=((vtmp.x+1)/2*W)+'px';d.style.top=((1-vtmp.y)/2*H)+'px';d.classList.toggle('on',on||state.focus==L.k)});
  }

  /* field inset: plots what each V1 point's state means in your vision */
  const fc=q('.ab-field'),fx=fc.getContext('2d');
  const v1list=B.lists[R.V1];
  const v1field=v1list.map(i=>v1ToField(B.uu[i],B.vv[i]));
  function drawField(){
    const S=Math.round(fc.clientWidth*Math.min(devicePixelRatio||1,2));if(!S)return;if(fc.width!==S){fc.width=fc.height=S}
    const h=activeHemi(), sideX=h<0?1:-1, cx=S/2, cy=S/2, rad=S*0.47, FOV=45, ppd=rad/FOV;
    fx.fillStyle='#14182c';fx.fillRect(0,0,S,S);
    fx.strokeStyle='rgba(255,255,255,.08)';fx.lineWidth=1;[10,20,30,40].forEach(e=>{fx.beginPath();fx.arc(cx,cy,e*ppd,0,7);fx.stroke()});
    fx.beginPath();fx.moveTo(cx,0);fx.lineTo(cx,S);fx.stroke();
    const hm=h>0?HR:HL, w1=waves[0], w2=waves[1];
    const D1=hm.geometry.attributes.aD1.array,A1=hm.geometry.attributes.aA1.array,D2=hm.geometry.attributes.aD2.array,A2=hm.geometry.attributes.aA2.array;
    const R1=w1?state.v*(state.t-w1.delay):0, R2=w2?state.v*(state.t-w2.delay):0;
    for(let j=0;j<v1list.length;j++){
      const i=v1list[j];const [x,y]=v1field[j];const E=Math.hypot(x,y);if(E>FOV)continue;
      let fr=0,dp=0;
      const ev=(D,Al,Rr,w)=>{if(!w||Rr<=0||Al[i]<0.5||D[i]>w.max)return;const s=Rr-D[i];if(s>-1&&s<2.5)fr=1;else if(s>=2.5&&s<12+15)dp=Math.max(dp,s<12?1:1-(s-12)/15)};
      ev(D1,A1,R1,w1);ev(D2,A2,R2,w2);
      if(!fr&&!dp)continue;
      const r=Math.max(1.2,(E+A)/K*1.5*ppd*0.8);
      fx.fillStyle=fr?'rgba(255,214,110,.95)':`rgba(4,5,12,${0.85*dp})`;
      fx.beginPath();fx.arc(cx+sideX*x*ppd,cy-y*ppd,r,0,7);fx.fill();
    }
    fx.strokeStyle='#ff5a5a';fx.lineWidth=Math.max(1,S/120);fx.beginPath();fx.moveTo(cx-6,cy);fx.lineTo(cx+6,cy);fx.moveTo(cx,cy-6);fx.lineTo(cx,cy+6);fx.stroke();
  }
  /* body inset */
  const bodyParts=q('.ab-body svg');
  function drawBody(){
    const s=activeHemi()<0?'R':'L';                       // the left hemisphere drives the right side of the body
    const lit=k=>onsets[k]!==undefined&&state.t>=onsets[k];
    bodyParts.querySelectorAll('[data-p]').forEach(e=>e.setAttribute('fill','#2a3150'));
    const on=n=>{const e=bodyParts.querySelector(`[data-p="${n}"]`);if(e)e.setAttribute('fill','#ff7aa0')};
    if(lit(6))on('hand-'+s);if(lit(5))on('arm-'+s);if(lit(3))on('leg-'+s);if(lit(4))on('trunk');if(lit(7))on('face-'+s);
  }
  function drawNow(){
    const cur=Object.entries(onsets).filter(([r,t])=>state.t>=t).map(([r])=>r);
    const box=q('.ab-nowtxt');box.innerHTML='';
    if(state.t<0.05){box.textContent='Nothing yet. Press play or drag the timeline.';return}
    if(!cur.length){box.textContent=waves.length?'The wave is spreading, but through cortex you would not notice.':'—';return}
    const ul=document.createElement('ul');cur.filter(r=>r!=='2'||cur.length===1).forEach(r=>{const li=document.createElement('li');li.textContent=experience(r,activeHemi());if(r==='8')li.className='ab-warn';ul.appendChild(li)});box.appendChild(ul);
  }

  /* camera views */
  let camGoal=null;
  const VIEWS={
    back:h=>[[h*115,70,-255],[h*30,0,-30]],
    inside:h=>[[-h*280,20,-45],[h*8,5,-35]],
    side:h=>[[h*265,30,-10],[h*20,0,-10]],
    top:h=>[[h*8,360,-20],[0,-10,10]],
  };
  function view(name){
    if(!VIEWS[name])name='back';state.view=name;const h=activeHemi();const [p,t]=VIEWS[name](h);
    camGoal={p:new THREE.Vector3(...p),t:new THREE.Vector3(...t)};
    el.querySelectorAll('.ab-views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===name?'true':'false'));
  }

  /* resize */
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  new ResizeObserver(resize).observe(stage);resize();

  /* loop */
  let last=performance.now(),raf=0,visible=true;
  const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting});io.observe(stage);
  const listeners=[];
  function frame(now){
    raf=requestAnimationFrame(frame);
    const dt=Math.min(0.1,(now-last)/1000);last=now;
    if(state.playing){state.t+=dt*state.rate/60;if(state.t>=state.maxT){state.t=state.maxT;state.playing=false;syncPlay()}listeners.forEach(f=>f(state))}
    if(dirty)recompute();
    if(!visible)return;
    if(camGoal){camera.position.lerp(camGoal.p,0.08);controls.target.lerp(camGoal.t,0.08);if(camera.position.distanceTo(camGoal.p)<1)camGoal=null}
    controls.update();
    const h=activeHemi(), hm=h>0?HR:HL, other=h>0?HL:HR;
    const U=hm.material.uniforms, O=other.material.uniforms;
    U.uR1.value=waves[0]?Math.max(0,state.v*(state.t-waves[0].delay)):0;
    U.uR2.value=waves[1]?Math.max(0,state.v*(state.t-waves[1].delay)):0;
    U.uM1.value=waves[0]?waves[0].max:80;U.uM2.value=waves[1]?waves[1].max:80;
    O.uR1.value=O.uR2.value=0;
    const tt=reduce?0:now/1000;[U,O].forEach(u=>{u.uTime.value=tt;u.uRegions.value=state.regions?1:0;u.uFocus.value=state.focus||0});
    // in the inside view, hide the other hemisphere so the medial face shows
    other.visible=state.view!=='inside';
    path.visible=state.pathway;
    if(state.pathway&&!reduce)pulses.forEach(p=>{const u=((now/2600)+p.o)%1;p.s.position.copy(p.c.getPointAt(u))});
    renderer.render(scene,camera);
    placeLabels();drawField();drawBody();drawNow();
    q('.ab-hclock').textContent=fmt(state.t);
    const tl=q('.ab-time');if(tl&&document.activeElement!==tl)tl.value=state.t;const ck=q('.ab-clock');if(ck)ck.textContent=fmt(state.t);
    el.querySelectorAll('.ab-feed li').forEach(li=>li.classList.toggle('past',state.t>=+li.dataset.t));
  }
  raf=requestAnimationFrame(frame);

  /* controls */
  function syncPlay(){const b=q('.ab-play');if(b){b.textContent=state.playing?'❚❚':'▶';b.setAttribute('aria-label',state.playing?'Pause':'Play')}}
  function syncUI(){
    el.querySelectorAll('.ab-tog button').forEach(b=>b.setAttribute('aria-pressed',state[b.dataset.t]?'true':'false'));
    el.querySelectorAll('.ab-sidesel button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===state.side?'true':'false'));
    const s=q('.ab-scn');if(s)s.value=state.scenario;
  }
  el.querySelectorAll('.ab-tog button').forEach(b=>b.addEventListener('click',()=>{state[b.dataset.t]=!state[b.dataset.t];if(b.dataset.t==='pathway'&&state.pathway)view('top');syncUI()}));
  el.querySelectorAll('.ab-views button').forEach(b=>b.addEventListener('click',()=>view(b.dataset.v)));
  if(opts.controls)q('.ab-scn').addEventListener('change',e=>api.set({scenario:e.target.value}));
  if(opts.controls===true){
    q('.ab-play').addEventListener('click',()=>{if(state.t>=state.maxT)state.t=0;state.playing=!state.playing;syncPlay()});
    q('.ab-time').addEventListener('input',e=>{state.t=+e.target.value;state.playing=false;syncPlay()});
    el.querySelectorAll('.ab-sidesel button').forEach(b=>b.addEventListener('click',()=>api.set({side:+b.dataset.s})));
  }

  const api={
    state,SCENARIOS,REGION_NAMES,
    set(o){
      const before=JSON.stringify([state.scenario,state.side,state.E0,state.th0,state.v]);
      Object.assign(state,o);
      if(o.t!==undefined)state.t=clamp(+o.t,0,state.maxT);
      const after=JSON.stringify([state.scenario,state.side,state.E0,state.th0,state.v]);
      if(before!==after){dirty=true;if(o.side!==undefined||o.scenario!==undefined)view(state.view)}
      syncUI();syncPlay();
    },
    view, play(on){state.playing=on===undefined?!state.playing:!!on;syncPlay()},
    focus(k){state.focus=k||0},
    onTick(f){listeners.push(f)},
    onsets:()=>Object.assign({},onsets),
    describe(){
      const h=activeHemi();
      const lines=[`Scenario: ${SCENARIOS[state.scenario].label} (${SCENARIOS[state.scenario].conf}).`,`Time: ${fmt(state.t)} minutes into the aura. Wave speed ${state.v} mm/min.`,`Wave is in the ${h<0?'left':'right'} hemisphere, so symptoms are on the ${h<0?'right':'left'} side.`,`View: ${state.view}. Labels ${state.labels?'on':'off'}, visual pathway ${state.pathway?'shown':'hidden'}.`];
      const on=Object.entries(onsets).sort((a,b)=>a[1]-b[1]).map(([r,t])=>`${REGION_NAMES[r]} reached at ${fmt(t)}${state.t>=t?' (already)':''}`);
      if(on.length)lines.push('Predicted symptom onsets: '+on.join('; ')+'.');
      return lines.join('\n');
    },
    dispose(){cancelAnimationFrame(raf);io.disconnect();renderer.dispose()}
  };
  if(stage.clientWidth<520)state.labels=false;   // labels crowd a phone screen; the Labels button turns them on
  syncUI();view('back');
  return api;
}

/* ---------------- AI tutor (uses the artifact 'sample' capability) ---------------- */
function tutor(el,brain,o){
  o=Object.assign({facts:'',title:'Ask the AI tutor',starter:[]},o||{});
  if(!document.getElementById('ab-tutor-css')){const s=document.createElement('style');s.id='ab-tutor-css';s.textContent=`
.abt{border:1px solid var(--line,#dde1ec);border-radius:12px;background:var(--surface,#fff);padding:.8rem;display:grid;gap:.6rem}
.abt h3{margin:0;font-size:1.05rem}
.abt-log{display:grid;gap:.5rem;max-height:24rem;overflow:auto;padding-right:.2rem}
.abt-msg{padding:.55rem .75rem;border-radius:10px;font-size:.93rem;white-space:pre-wrap;max-width:92%}
.abt-me{justify-self:end;background:var(--accent,#3c4fd6);color:var(--surface,#fff)}
.abt-ai{justify-self:start;background:var(--bg,#f3f4f8);color:var(--ink,#151a2d)}
.abt-act{font-size:.75rem;color:var(--muted,#5b6482);font-family:var(--f-mono,ui-monospace,monospace)}
.abt-form{display:flex;gap:.4rem}
.abt-form textarea{flex:1;min-width:0;font:inherit;font-size:.93rem;padding:.5rem .65rem;border-radius:8px;border:1px solid var(--line,#dde1ec);background:var(--bg,#f3f4f8);color:var(--ink,#151a2d);resize:vertical}
.abt-form button,.abt-chips button{font:inherit;font-size:.85rem;font-weight:600;padding:.45rem .8rem;border-radius:8px;border:1px solid var(--line,#dde1ec);background:var(--bg,#f3f4f8);color:var(--ink,#151a2d);cursor:pointer}
.abt-form button.go{background:var(--accent,#3c4fd6);color:var(--surface,#fff);border-color:transparent}
.abt-chips{display:flex;flex-wrap:wrap;gap:.35rem}
.abt-note{font-size:.78rem;color:var(--muted,#5b6482);margin:0}`;document.head.appendChild(s)}
  el.classList.add('abt');el.hidden=true;
  el.innerHTML=`<h3></h3><p class="abt-note">Answers come from Claude on your own account and draw on this guide's facts. Not medical advice.</p><div class="abt-chips"></div><div class="abt-log" aria-live="polite"></div>
  <form class="abt-form"><label class="abt-note" style="position:absolute;left:-9999px" for="abt-in-${el.id||'x'}">Your question</label><textarea id="abt-in-${el.id||'x'}" rows="2" placeholder="e.g. Show me why my aura stays on one side"></textarea><button class="go" type="submit">Ask</button><button type="button" class="stop" hidden>Stop</button></form>`;
  el.querySelector('h3').textContent=o.title;
  const log=el.querySelector('.abt-log'),form=el.querySelector('form'),ta=form.querySelector('textarea'),stop=form.querySelector('.stop'),go=form.querySelector('.go');
  const chips=el.querySelector('.abt-chips');o.starter.forEach(s=>{const b=document.createElement('button');b.type='button';b.textContent=s;b.addEventListener('click',()=>{ta.value=s;form.requestSubmit()});chips.appendChild(b)});
  const turns=[];let sample=null,useTools=false,ctl=null;
  const add=(cls,txt)=>{const d=document.createElement('div');d.className='abt-msg '+cls;d.textContent=txt;log.appendChild(d);log.scrollTop=log.scrollHeight;return d};
  const act=txt=>{const d=document.createElement('div');d.className='abt-act';d.textContent='↳ '+txt;log.appendChild(d);log.scrollTop=log.scrollHeight};
  const RULES=()=>`You are a warm, precise tutor helping someone who has migraine with aura understand the science. Explain plainly, in short paragraphs (under 170 words unless asked for more). Stay accurate: say how certain each claim is (established, likely, hypothesis, unknown). Never give personal medical advice; for warning signs (first-ever aura, sudden severe symptoms, weakness, aura over an hour, vision loss in one eye) say to get urgent medical care. End most answers with one short question that makes the learner recall or predict something.
${brain&&useTools?`You can drive the 3D brain model on the page with tools (set_scenario, set_time, set_view, highlight_area, toggle). Use them when showing would help, then explain what is now on screen. Scenario ids: ${Object.keys(brain.SCENARIOS).join(', ')}. Area ids: 1 V1, 2 V2/V3, 3 leg, 4 trunk, 5 arm, 6 hand, 7 face, 8 motor strip, 9 Wernicke, 10 Broca, 20 whole touch strip, 0 none. Views: back, inside, side, top.`:''}
Facts from the learner's study guide (trust these over memory):
${o.facts}
${brain?'Current state of the 3D brain model:\n'+brain.describe():''}`;
  const tools=brain?[
    {name:'set_scenario',description:'Switch the 3D brain to a scenario. Returns the new predicted symptom timeline.',inputSchema:{type:'object',properties:{id:{type:'string',enum:Object.keys(brain.SCENARIOS)},aura_side:{type:'string',enum:['left','right'],description:'Side of vision the aura is on'}},required:['id']},execute:i=>{const p={scenario:String(i.id)};if(i.aura_side)p.side=i.aura_side==='left'?-1:1;brain.set(p);act('scenario → '+brain.SCENARIOS[p.scenario]?.label);return brain.describe()}},
    {name:'set_time',description:'Move the aura clock to a minute (0-45) and optionally play it. Returns the model state.',inputSchema:{type:'object',properties:{minutes:{type:'number'},play:{type:'boolean'}},required:['minutes']},execute:i=>{brain.set({t:Number(i.minutes)});if(i.play)brain.play(true);act('time → '+Number(i.minutes).toFixed(1)+' min');return brain.describe()}},
    {name:'set_view',description:'Point the camera: back, inside (medial face, where V1 is), side, or top.',inputSchema:{type:'object',properties:{view:{type:'string',enum:['back','inside','side','top']}},required:['view']},execute:i=>{brain.view(String(i.view));act('view → '+i.view);return 'ok'}},
    {name:'highlight_area',description:'Make one brain area pulse so the learner can find it. Use 0 to clear.',inputSchema:{type:'object',properties:{area:{type:'number'}},required:['area']},execute:i=>{brain.focus(Number(i.area));act('highlight → '+(brain.REGION_NAMES[i.area]||'none'));return 'ok'}},
    {name:'toggle',description:'Show or hide labels, coloured areas, or the visual pathway from eyes to cortex.',inputSchema:{type:'object',properties:{what:{type:'string',enum:['labels','regions','pathway']},on:{type:'boolean'}},required:['what','on']},execute:i=>{const k=String(i.what);brain.state[k]=!!i.on;brain.set({});act(k+' '+(i.on?'on':'off'));return 'ok'}},
  ]:[];
  form.addEventListener('submit',async e=>{
    e.preventDefault();const text=ta.value.trim();if(!text||!sample)return;
    ta.value='';add('abt-me',text);turns.push({role:'user',content:text});
    while(turns.length>12)turns.shift();
    const out=add('abt-ai','Thinking…');go.disabled=true;stop.hidden=false;ctl=new AbortController();
    try{
      const msgs=[{role:'user',content:RULES()},...turns];
      const opt={signal:ctl.signal,onText:({text})=>{out.textContent=text}};
      if(useTools)opt.tools=tools;else opt.cache=false;
      const {text:ans}=await sample(msgs,opt);
      turns.push({role:'assistant',content:ans});
    }catch(err){
      out.textContent=err&&err.text?err.text:'';
      const c=err&&err.code;
      if(c==='not_granted'||c==='sampling_disabled'||c==='not_declared'){el.hidden=true;return}
      if(c!=='cancelled')add('abt-ai',c==='rate_limited'?'Claude is busy or your usage limit was reached. Try again in a while.':'That answer was interrupted. Ask again to retry.');
      if(!out.textContent)out.remove();
      turns.pop();
    }finally{go.disabled=false;stop.hidden=true}
  });
  stop.addEventListener('click',()=>ctl&&ctl.abort());
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit()}});
  (async()=>{
    try{sample=window.claude&&claude.use?await claude.use('sample'):null}catch(e){sample=null}
    if(!sample)return;
    try{const lim=await sample.limits();useTools=!!(brain&&lim&&lim.tools)}catch(e){useTools=false}
    el.hidden=false;
  })();
  return {ask(t){ta.value=t;form.requestSubmit()}};
}

window.AuraBrain={create,tutor,SCENARIOS,build:buildBrain,_v1ToField:v1ToField,_fieldToV1:fieldToV1};
})();
