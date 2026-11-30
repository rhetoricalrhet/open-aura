/* Aura Brain 3D — a translucent, anatomically schematic human brain with a
   cortical spreading depression (CSD) wave you can watch, linked to what
   each brain area makes you experience.
   Needs THREE (r128) and THREE.OrbitControls loaded first.
   Units are millimetres. Axes: x = right, y = up, z = forward (anterior).

   Anatomy: by default the real FreeSurfer fsaverage brain (an average of 40 MRI
   scans, MGH; see licenses/brain-data-LICENSE.txt), downsampled to ~41k points per
   hemisphere, with V1, V2, MT, touch (BA3/1/2), motor (BA4) and Broca (BA44/45)
   areas from post-mortem histology maps (Fischl 2008, Hinds 2008). If that file
   cannot load, the generated brain below is used instead.

   Accuracy notes for the generated fallback:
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
const R={NONE:0,V1:1,V23:2,LEG:3,TRUNK:4,ARM:5,HAND:6,FACE:7,M1:8,WERN:9,BROCA:10,MT:11};
const REGION_NAMES={1:'Primary visual cortex (V1)',2:'Visual area V2',3:'Touch map: leg',4:'Touch map: trunk',5:'Touch map: arm',6:'Touch map: hand',7:'Touch map: face and mouth',8:'Motor strip',9:"Language: Wernicke's area",10:"Language: Broca's area",11:'Visual motion area (MT)'};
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
/* ---------------- hemisphere data ----------------
   Both data sources (the real fsaverage brain, or the generated fallback) become two
   hemisphere objects with the same fields. Coordinates: x = subject's LEFT is +x
   (so a camera behind the head sees the right hemisphere on the right), y up, z forward. */
function csrAdjacency(n,idx,base){
  const nb=Array.from({length:n},()=>new Set());
  for(let f=0;f<idx.length;f+=3){const a=idx[f],b=idx[f+1],c=idx[f+2];nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b)}
  const off=new Uint32Array(n+1);let tot=0;for(let i=0;i<n;i++){off[i]=tot;tot+=nb[i].size}off[n]=tot;
  const adj=new Uint32Array(tot),w=new Float32Array(tot);
  for(let i=0;i<n;i++){let k=off[i];for(const j of nb[i]){adj[k]=j;w[k]=Math.hypot(base[i*3]-base[j*3],base[i*3+1]-base[j*3+1],base[i*3+2]-base[j*3+2]);k++}}
  return {off,adj,w};
}
function finishHemi(H){
  H.lists={};for(let i=0;i<H.n;i++){const r=H.region[i];if(r)(H.lists[r]||(H.lists[r]=[])).push(i)}
  for(const r in H.lists){if(H.anchor[r])continue;let x=0,y=0,z=0;for(const i of H.lists[r]){x+=H.pos[i*3];y+=H.pos[i*3+1];z+=H.pos[i*3+2]}const m=H.lists[r].length;H.anchor[r]=[x/m,y/m,z/m]}
  H.anchorIdx={};for(const k in H.anchor)H.anchorIdx[k]=nearestVertex(H,H.anchor[k]);
  const v1=H.lists[R.V1]||[];H.v1list=v1;H.v1field=v1.map(i=>v1ToField(H.uu[i],H.vv[i]));
  return H;
}
function proceduralHemis(){
  const B=buildBrain(), n=B.n;
  const anchor={pole:LM.calcarine[1],cal:LM.calcarine[Math.floor(LM.calcarine.length*0.6)],calEnd:LM.calcarine[LM.calcarine.length-1],
    cs:LM.central[Math.floor(LM.central.length*0.35)],syl:LM.sylvian[Math.floor(LM.sylvian.length*0.5)],silent:CENTERS.SILENT,wern:CENTERS.WERN,broca:CENTERS.BROCA};
  for(const r in B.anchor)anchor[r]=B.anchor[r];
  const make=sx=>{
    const flip=a=>{const o=new Float32Array(a);if(sx<0)for(let i=0;i<n;i++)o[i*3]*=-1;return o};
    let idx=B.idx;if(sx<0){idx=new Uint32Array(B.idx);for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}}
    const an={};for(const k in anchor)an[k]=[anchor[k][0]*sx,anchor[k][1],anchor[k][2]];
    const pos=flip(B.pos);
    return finishHemi({real:false,xsign:sx,n,idx,base:flip(B.base),pos,infl:pos,region:B.region,curv:B.curv,uu:B.uu,vv:B.vv,off:B.off,adj:B.adj,w:B.w,anchor:an,v1len:80});
  };
  return {L:make(1),R:make(-1)};   // generated shape is a left hemisphere at +x; the right one is its mirror image
}
async function loadReal(url){
  let buf;
  if(/\.js$/.test(url)){             // the data ships as base64 inside a script (artifacts serve .js but not .bin)
    if(!window.AURA_BRAIN_B64)await new Promise((ok,bad)=>{const sc=document.createElement('script');sc.src=url;sc.onload=ok;sc.onerror=()=>bad(new Error('brain data did not load'));document.head.appendChild(sc)});
    const bin=atob(window.AURA_BRAIN_B64), u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);buf=u8.buffer;
  } else {const res=await fetch(url);if(!res.ok)throw new Error('brain data '+res.status);buf=await res.arrayBuffer()}
  const dv=new DataView(buf), hl=dv.getUint32(0,true);
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))), base0=4+hl;
  const arr=(d)=>{const T={int16:Int16Array,int8:Int8Array,uint8:Uint8Array,uint16:Uint16Array}[d.t];return new T(buf,base0+d.o,d.n)};
  const faces=arr(head.faces), n=head.n;
  const idx=new Uint32Array(faces.length);
  // RAS -> view coords (x' = -x, y' = z, z' = y) is a proper rotation, so triangle winding is kept
  for(let i=0;i<faces.length;i++)idx[i]=faces[i];
  const conv=a=>{const o=new Float32Array(n*3);for(let i=0;i<n;i++){o[i*3]=-a[i*3]/100;o[i*3+1]=a[i*3+2]/100;o[i*3+2]=a[i*3+1]/100}return o};
  const cv=p=>[-p[0],p[2],p[1]];
  const out={};
  for(const [h,key] of [['lh','L'],['rh','R']]){
    const d=head.hemis[h];
    const pos=conv(arr(d.mid)), infl=conv(arr(d.infl)), sul=arr(d.sulc), reg=arr(d.region), u16=arr(d.uu), v16=arr(d.vv);
    const region=new Float32Array(n), curv=new Float32Array(n), uu=new Float32Array(n), vv=new Float32Array(n);
    for(let i=0;i<n;i++){region[i]=reg[i];curv[i]=-sul[i]/10*0.6;uu[i]=u16[i]===-32768?NaN:u16[i]/100;vv[i]=v16[i]===-32768?NaN:v16[i]/100}
    const {off,adj,w}=csrAdjacency(n,idx,pos);
    const anchor={};for(const k in d.anchors)anchor[k]=cv(d.anchors[k]);
    out[key]=finishHemi({real:true,xsign:key==='L'?1:-1,n,idx,base:pos,pos,infl,region,curv,uu,vv,off,adj,w,anchor,v1len:d.v1len});
  }
  return out;
}
function nearestVertex(H,p){let best=1e18,bi=0;for(let i=0;i<H.n;i++){const d=(H.base[i*3]-p[0])**2+(H.base[i*3+1]-p[1])**2+(H.base[i*3+2]-p[2])**2;if(d<best){best=d;bi=i}}return bi}
function v1Vertex(H,u,v){let best=1e18,bi=0;for(const i of H.v1list){const d=(H.uu[i]-u)**2+(H.vv[i]-v)**2;if(d<best){best=d;bi=i}}return bi}
function fieldToV1(E,thDeg){ // visual field point -> V1 map coords (u along calcarine, v across, squeezed by VSQ)
  const th=thDeg*Math.PI/180, x=E*Math.cos(th)+A, y=E*Math.sin(th);
  return [K*Math.log(Math.hypot(x,y)/A), -VSQ*K*Math.atan2(y,x)];
}
function v1ToField(u,v){const wr=u+K*Math.log(A), wi=-v/VSQ, e=Math.exp(wr/K);return [e*Math.cos(wi/K)-A, e*Math.sin(wi/K)]}

/* geodesic distance over the surface (Dijkstra with a binary heap) */
function geodesic(H,src){
  const n=H.n, dist=new Float32Array(n).fill(1e9), heap=new Uint32Array(H.adj.length+n), hd=new Float32Array(H.adj.length+n);
  let hs=0;
  const push=(i,d)=>{let k=hs++;heap[k]=i;hd[k]=d;while(k>0){const p=(k-1)>>1;if(hd[p]<=hd[k])break;[heap[p],heap[k]]=[heap[k],heap[p]];[hd[p],hd[k]]=[hd[k],hd[p]];k=p}};
  const pop=()=>{const top=heap[0],td=hd[0];hs--;heap[0]=heap[hs];hd[0]=hd[hs];let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<hs&&hd[l]<hd[m])m=l;if(r<hs&&hd[r]<hd[m])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];[hd[m],hd[k]]=[hd[k],hd[m]];k=m}return [top,td]};
  dist[src]=0;push(src,0);
  while(hs){const [i,d]=pop();if(d>dist[i])continue;for(let k=H.off[i];k<H.off[i+1];k++){const j=H.adj[k],nd=d+H.w[k];if(nd<dist[j]){dist[j]=nd;push(j,nd)}}}
  return dist;
}

/* ---------------- scenarios ---------------- */
/* Each wave: start vertex, where it heads, how wide the wave segment is, how far it gets, delay in minutes. */
const SCENARIOS={
  visual:{label:'Typical visual aura',conf:'Established',blurb:'One wave starts in visual cortex near central vision and travels forward along the calcarine sulcus, then dies out.'},
  sensory:{label:'Visual, then tingling (one wave)',conf:'Plausible',blurb:'The same wave keeps going over the back of the brain until it reaches the touch map. If one wave did it all, the tingling would start about half an hour after the zigzags.'},
  twowaves:{label:'Visual, then tingling (two waves)',conf:'Hypothesis',blurb:'A second wave starts in parietal cortex while the first is still in visual cortex. A 2025 fMRI study (Gollion et al., 6 people) saw sensory-aura changes in the parietal cortex of both hemispheres, despite one-sided symptoms, with no earlier change in visual cortex.'},
  language:{label:'Visual, then speech trouble',conf:'Plausible',blurb:'The wave heads down and forward over the side of the brain toward the language areas, which are in the left hemisphere for most people.'},
  silent:{label:'A silent wave (no aura)',conf:'Speculation',blurb:'A wave in cortex that has no map you would notice. Some researchers propose waves like this might trigger migraine without aura. Unproven.'},
};
function wavesFor(sc,opt,H){
  const u0v0=fieldToV1(opt.E0,opt.th0), s0=v1Vertex(H,u0v0[0],u0v0[1]);
  const hand=H.anchor[R.HAND], xs=H.xsign, med=-xs;   // med: direction toward the midline
  const W=[];
  if(sc==='silent'){ // front of the frontal lobe, well away from any map you would notice
    let bi=0,bv=-1e9;for(let i=0;i<H.n;i++){const v=H.base[i*3+2]+0.35*H.base[i*3+1];if(v>bv){bv=v;bi=i}}
    W.push({src:bi,to:null,half:180,max:26,delay:0});return W}
  if(sc==='visual'||sc==='twowaves')W.push({src:s0,to:H.anchor.calEnd,half:75,max:H.v1len+(H.real?6:-2),delay:0});
  if(sc==='twowaves'){const pp=[hand[0]+4*med,hand[1]+2,hand[2]-13];W.push({src:nearestVertex(H,pp),to:null,half:180,max:24,delay:7})}
  // a travelling wave segment that follows a band of cortex toward an area (geodesic corridor), then fans out around it
  if(sc==='sensory')W.push({src:s0,dst:nearestVertex(H,[hand[0]-2*med,hand[1]-9,hand[2]-7]),slack:12,spread:17,max:0,delay:0});
  if(sc==='language')W.push({src:s0,dst:nearestVertex(H,H.anchor.wern),slack:16,spread:12,max:0,delay:0});
  return W;
}

/* ---------------- shaders ---------------- */
const VERT=`
attribute float aD1;attribute float aA1;attribute float aD2;attribute float aA2;attribute float aReg;attribute float aCurv;attribute vec3 aInfl;attribute vec3 aNInfl;
uniform float uInfl;
varying vec3 vN;varying vec3 vV;varying float vD1;varying float vA1;varying float vD2;varying float vA2;varying float vReg;varying float vCurv;
void main(){vec3 p=mix(position,aInfl,uInfl);vec3 nn=normalize(mix(normal,aNInfl,uInfl));
vec4 mv=modelViewMatrix*vec4(p,1.0);vN=normalize(normalMatrix*nn);vV=-mv.xyz;
vD1=aD1;vA1=aA1;vD2=aD2;vA2=aA2;vReg=aReg;vCurv=aCurv;gl_Position=projectionMatrix*mv;}`;
const FRAG=`
precision highp float;
uniform float uR1;uniform float uR2;uniform float uM1;uniform float uM2;uniform float uTime;uniform float uRegions;uniform float uFocus;uniform float uDZ;uniform float uRZ;uniform float uDim;uniform float uInfl;uniform float uFlow;uniform float uV;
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
  col=mix(col,vec3(0.07,0.08,0.16),sulc*(0.55+0.25*uInfl))+crown*(0.05+0.12*uInfl);
  float alpha=(0.06+0.46*fres+0.10*sulc+0.30*uInfl)*uDim;
  int r=int(vReg+0.5); vec3 rc=vec3(0.0); float ra=0.0;
  if(uRegions>0.5){
    if(r==1){rc=vec3(0.18,0.86,0.80);ra=0.40;}
    else if(r==2){rc=vec3(0.22,0.58,0.78);ra=0.20;}
    else if(r>=3&&r<=7){rc=vec3(1.0,0.46,0.62);ra=0.28;if(r==6)ra=0.40;}
    else if(r==8){rc=vec3(1.0,0.62,0.25);ra=0.22;}
    else if(r==9||r==10){rc=vec3(0.70,0.52,1.0);ra=0.32;}
    else if(r==11){rc=vec3(0.40,0.72,1.0);ra=0.26;}
  }
  bool foc=(uFocus>0.5)&&(abs(vReg-uFocus)<0.5||(uFocus>19.5&&r>=3&&r<=7));
  if(foc){float pulse=0.6+0.4*sin(uTime*3.0);if(ra==0.0)rc=vec3(1.0);ra=max(ra,0.55*pulse+0.25);}
  col=mix(col,rc,ra); alpha=max(alpha,ra*0.85*uDim);
  vec2 w1=wave(vD1,vA1,uR1,uM1), w2=wave(vD2,vA2,uR2,uM2);
  float front=max(w1.x,w2.x), dep=max(w1.y,w2.y)*(1.0-front);
  float flick=0.78+0.22*sin(uTime*6.0+vD1*2.1+vD2*1.7);
  if(uFlow>0.5){  // blood flow after the wave (Olesen, Lauritzen): a brief rise, then about 25% less for hours
    float s1=(vA1>0.02&&uR1>0.0&&vD1<uM1)?(uR1-vD1)/uV:-1.0, s2=(vA2>0.02&&uR2>0.0&&vD2<uM2)?(uR2-vD2)/uV:-1.0;
    float sm=max(s1,s2);
    float hyper=smoothstep(0.2,1.0,sm)*(1.0-smoothstep(2.0,4.0,sm));
    float olig=smoothstep(3.0,8.0,sm);
    col=mix(col,vec3(1.0,0.38,0.32),hyper*0.55); alpha=max(alpha,hyper*0.6*uDim);
    col=mix(col,vec3(0.25,0.50,1.0),olig*0.50); alpha=max(alpha,olig*0.45*uDim);
    dep*=0.6;
  }
  col=mix(col,vec3(0.09,0.07,0.28),dep*0.85); alpha=mix(alpha,0.78,dep*0.75);
  col=mix(col,vec3(1.0,0.84,0.42)*1.35*flick,front); alpha=mix(alpha,1.0,front);
  gl_FragColor=vec4(col,alpha);
}`;

/* ---------------- wave physics: reaction-diffusion on the cortical surface ----------------
   A FitzHugh–Nagumo excitable medium, the model family Dahlem and colleagues use for
   spreading depression (Dahlem & Hadjikhani 2009, PLoS One; global feedback after Dahlem & Isele 2013):
     du/dt = u - u^3/3 - v + D * Laplacian(u)        u: activator (tissue "tipping over")
     dv/dt = eps * (u + beta - gamma*v) + eps*G*(active area / A0)   v: inhibitor (recovery)
   beta sets excitability (higher = harder to tip over). G is a global, activity-dependent
   brake: the more cortex is active, the stronger the recovery everywhere. With a brake the
   wave can't engulf the cortex and breaks into travelling segments that may retract and die.
   The Laplacian is a graph Laplacian on the midthickness mesh, scaled per vertex by the
   local edge length so it approximates the surface Laplacian in mm.
   Output: for every vertex the model time it first activated (or Infinity), plus the time it
   recovered, which the renderer turns into the moving front and the silent zone behind it. */
function csdPrep(H){
  if(H.csd)return H.csd;
  const n=H.n, lap=new Float32Array(n), area=new Float32Array(n), B=H.base, I=H.idx;
  for(let i=0;i<n;i++){let s=0,c=0;for(let k=H.off[i];k<H.off[i+1];k++){s+=H.w[k]*H.w[k];c++}
    const h2=Math.max(s/c,1.0);           // clamp very short edges for numerical stability
    lap[i]=4/(c*h2)}
  for(let f=0;f<I.length;f+=3){const a=I[f]*3,b=I[f+1]*3,c=I[f+2]*3;   // one third of each triangle's area to each corner
    const ux=B[b]-B[a],uy=B[b+1]-B[a+1],uz=B[b+2]-B[a+2],vx=B[c]-B[a],vy=B[c+1]-B[a+1],vz=B[c+2]-B[a+2];
    const ar=0.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/3;area[I[f]]+=ar;area[I[f+1]]+=ar;area[I[f+2]]+=ar}
  let tot=0;for(let i=0;i<n;i++)tot+=area[i];
  return H.csd={lap,area,total:tot};
}
const CSD_DEFAULT={beta:0.85,gamma:0.8,eps:0.08,D:6,G:0,seedR:3.5};
function csdSimulate(H,seeds,par,tMaxTau,onStep){
  // seeds: [{v:vertex index, tau: start time}]
  const P=Object.assign({},CSD_DEFAULT,par||{}), {lap,area,total}=csdPrep(H), n=H.n;
  // resting state for these parameters (u - u^3/3 = (u+beta)/gamma) by Newton
  let ur=-1.2;for(let k=0;k<50;k++){const f=ur-ur*ur*ur/3-(ur+P.beta)/P.gamma, df=1-ur*ur-1/P.gamma;ur-=f/df}
  const vr=(ur+P.beta)/P.gamma;
  const u=new Float32Array(n).fill(ur), v=new Float32Array(n).fill(vr), lu=new Float32Array(n);
  const tAct=new Float32Array(n).fill(Infinity), tRec=new Float32Array(n).fill(Infinity);
  const dt=Math.min(0.05,0.8/(4*P.D));   // explicit-Euler stability limit for the clamped Laplacian
  const A0=total*0.02;                    // brake reference: 2% of the hemisphere active
  let tau=0, step=0, alive=true, pending=seeds.slice().sort((a,b)=>a.tau-b.tau);
  const seedNow=s=>{const p=[H.base[s.v*3],H.base[s.v*3+1],H.base[s.v*3+2]];
    for(let i=0;i<n;i++){const d=Math.hypot(H.base[i*3]-p[0],H.base[i*3+1]-p[1],H.base[i*3+2]-p[2]);if(d<P.seedR){u[i]=2.0}}};
  return {
    P,dt,tAct,tRec,
    // advance up to `budget` steps; returns false when finished
    run(budget){
      for(let b=0;b<budget;b++){
        while(pending.length&&pending[0].tau<=tau)seedNow(pending.shift());
        let active=0;
        for(let i=0;i<n;i++){let s=0;const ui=u[i];for(let k=H.off[i];k<H.off[i+1];k++)s+=u[H.adj[k]]-ui;lu[i]=s*lap[i];if(ui>0)active+=area[i]}
        const brake=P.G*active/A0;
        let any=false;
        for(let i=0;i<n;i++){
          const ui=u[i],vi=v[i];
          const nu=ui+dt*(ui-ui*ui*ui/3-vi+P.D*lu[i]);
          v[i]=vi+dt*P.eps*(ui+P.beta-P.gamma*vi+brake);
          u[i]=nu;
          if(nu>0){any=true;if(tAct[i]===Infinity)tAct[i]=tau}
          else if(tAct[i]!==Infinity&&tRec[i]===Infinity&&nu<ur*0.6)tRec[i]=tau;
        }
        tau+=dt;step++;
        if((!any&&!pending.length&&step>20)||tau>=tMaxTau){alive=false;break}
      }
      onStep&&onStep(tau);
      return alive;
    },
    get tau(){return tau}
  };
}
/* speed of the front in mm per model-time unit, measured from geodesic distance vs activation time near the seed */
function csdSpeed(tAct,geo){
  const r=[];for(let i=0;i<tAct.length;i++){const d=geo[i];if(isFinite(tAct[i])&&d>8&&d<35&&tAct[i]>0)r.push(d/tAct[i])}
  if(r.length<20)return null;r.sort((a,b)=>a-b);return r[Math.floor(r.length/2)];
}

/* ---------------- treatment map ----------------
   Where each treatment acts on the wave-to-headache chain, and what the 3D view shows.
   step: CHAIN indexes (0 wave, 1 blood flow, 2 lining signals, 3 pain nerves/CGRP, 4 brainstem/thalamus).
   wave: 'fizzle' (the wave fails to take off) or 'stop' (stopped when the device is used).
   pain: 'dim' (lining nerves fire less), 'half' (one fibre type blocked), 'block' (the relay is blocked).
   at: where the "acts here" marker goes. Teaching, not advice. */
const TREATMENTS={
  prev:{name:'Older daily preventives (topiramate, valproate, propranolol, amitriptyline)',short:'Older preventives',group:'Preventive',step:[0],wave:'fizzle',at:'wave',conf:'Plausible',
    how:'Taken every day for weeks to months. In rats, weeks of daily dosing made cortex harder to tip into a wave: potassium set off 40–80% fewer waves, and it took a stronger electrical jolt to start one. A single dose did nothing, which fits with these drugs needing weeks to work in people.',
    ev:'Fewer migraine days: established in large trials in people. The wave effect shown here: rat studies only (Ayata 2006), so the badge rates the mechanism, not the benefit.',
    shows:'The wave starts but fizzles out before it can spread. In real life a preventive makes attacks less frequent, not impossible.'},
  lam:{name:'Lamotrigine',short:'Lamotrigine',group:'Preventive',step:[0],wave:'fizzle',at:'wave',conf:'Plausible',
    how:'An anti-seizure drug that calms overactive sodium channels and glutamate release. In a 3-year open-label study of 59 people, auras fell from about 1.5 to 0.4 a month and got shorter (27 to 8 minutes on average); attacks fell less, from 2.1 to 1.2 a month. It is not licensed for migraine; doctors sometimes use it off-label for frequent or long auras.',
    ev:'Open-label studies with no placebo group (Lampl 2005), so the effect is not proven.',
    shows:'The wave fizzles out. Lamotrigine is one of the few drugs studied specifically for the aura itself.'},
  cgrpab:{name:'CGRP antibodies (erenumab, fremanezumab, galcanezumab, eptinezumab)',short:'CGRP antibody',group:'Preventive',step:[3],pain:'half',at:'lining',conf:'Established',
    how:'An injection every month (or every three months), or an infusion. These large proteins barely enter the brain, so they work on the nerves in the brain\'s lining and the trigeminal ganglion. In rats given fremanezumab beforehand, the wave no longer switched on one type of lining pain fibre (thinly myelinated Aδ fibres) but still switched on the other (C fibres).',
    ev:'Fewer migraine days: large trials. Fibre detail: rats (Melo-Carrillo 2017).',
    shows:'The aura is unchanged. About half the lining nerves stay dark, so less pain signal gets through.'},
  nsaid:{name:'Anti-inflammatory painkillers (ibuprofen, naproxen, aspirin)',short:'NSAID',group:'For an attack',step:[2],pain:'dim',at:'lining',conf:'Established',
    how:'They block the COX enzymes that make prostaglandins, inflammatory signals that sensitise the pain nerves in the brain\'s lining.',
    ev:'Large trials for migraine attacks.',
    shows:'The aura is unchanged. The lining nerves fire more weakly, so the headache should be milder.'},
  trip:{name:'Triptans (sumatriptan, rizatriptan and others)',short:'Triptan',group:'For an attack',step:[3,4],pain:'block',at:'gang',timing:true,conf:'Established',
    how:'They act on serotonin 5-HT1B/1D receptors on the trigeminal nerves and blood vessels: they cut CGRP release, damp the signal in the brainstem and narrow the vessels. Because of the vessel effect they are avoided in people with heart disease or past stroke, and US labels list hemiplegic and basilar-type (brainstem) migraine as reasons not to use them.',
    ev:'Large trials. Timing: Bates 1994, Olesen 2004 (during aura), Burstein 2004 (allodynia).',
    shows:{aura:'Taken during the aura: in two trials (sumatriptan injection, eletriptan) this did not prevent the headache any better than placebo, so the model lets the signal through.',onset:'Taken when the headache starts: the signal is blocked at the ganglion and brainstem. Triptans work best early, before the skin turns sensitive (allodynia).'}},
  gep:{name:'Gepants (ubrogepant, rimegepant, zavegepant)',short:'Gepant',group:'For an attack',step:[3],pain:'block',at:'gang',conf:'Established',
    how:'Small molecules that block the CGRP receptor, so the CGRP released by the pain nerves cannot pass the signal on. They do not narrow blood vessels. In a large trial, after ubrogepant taken during the prodrome (the hours of warning signs before some attacks), 46% of attacks had no moderate or severe headache within 24 hours, vs 29% with placebo. No trial has tested a gepant taken during the aura.',
    ev:'Large trials, including PRODROME (Dodick 2023).',
    shows:'The aura is unchanged. CGRP can\'t pass the signal on at the ganglion, so the relays stay dark.'},
  las:{name:'Lasmiditan',short:'Lasmiditan',group:'For an attack',step:[3,4],pain:'block',at:'nuc',conf:'Established',
    how:'Acts on serotonin 5-HT1F receptors in the pain pathway without narrowing blood vessels, so it is an option when triptans are unsafe. It often causes dizziness and sleepiness, and the label says not to drive for at least 8 hours after a dose.',
    ev:'Large trials.',
    shows:'The aura is unchanged. The signal reaches the brainstem but is damped there, so it doesn\'t reach the thalamus.'},
  tms:{name:'Single-pulse TMS device',short:'TMS device',group:'Device',step:[0],wave:'stop',at:'wave',conf:'Plausible',
    how:'A hand-held device held against the back of the head gives a brief magnetic pulse that induces a small current in the cortex. In rats, a pulse given right after a wave was set off suppressed it (a pulse given beforehand did nothing). In a trial where people used it during their aura, 39% were pain-free at 2 hours vs 22% with a sham device.',
    ev:'Rats: Andreou 2016. People: one trial in migraine with aura (Lipton 2010).',
    shows:'Used 6 minutes into the aura, the wave stops where it is, the way pulses suppressed it in rats (less consistently in cats). The trial in people measured pain, not the aura, so whether it shortens a real aura is unknown.'}
};

/* ---------------- styles ---------------- */
const CSS=`
.ab{--ab-ink:var(--ink,#1a1f33);--ab-muted:var(--muted,#5b6482);--ab-line:var(--line,#dde1ec);--ab-surface:var(--surface,#fff);--ab-bg:var(--bg,#f3f4f8);--ab-accent:var(--accent,#3c4fd6);--ab-spark:var(--spark,#c97a0c);--ab-warn:var(--warn,#b8382a);
  display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:.8rem;color:var(--ab-ink);font-size:.95rem}
@media (max-width:860px){.ab{grid-template-columns:minmax(0,1fr)}}
.ab-stage{position:relative;border-radius:12px;overflow:hidden;background:radial-gradient(120% 90% at 50% 40%,#1d2127 0%,#0b0d10 70%);aspect-ratio:4/3;min-width:0;touch-action:none}
@media (max-width:560px){.ab-stage{aspect-ratio:4/5}.ab-views{top:4.6rem}.ab-views button,.ab-tog button{font-size:.72rem;padding:.32rem .55rem}.ab-hud{font-size:.72rem}.ab-hud b{font-size:1.05rem}.ab-lab{font-size:.6rem}}
.ab-stage canvas{display:block;width:100%;height:100%}
.ab-hud{position:absolute;left:.7rem;top:.6rem;right:.7rem;display:flex;justify-content:space-between;gap:.5rem;pointer-events:none;color:#e9edff;font-size:.8rem}
.ab-hud b{font-family:var(--f-mono,ui-monospace,Menlo,monospace);font-size:1.25rem;font-variant-numeric:tabular-nums;font-weight:600;display:block;line-height:1.1}
.ab-hud .ab-sc{text-align:right;max-width:60%}
.ab-conf{display:inline-block;font-family:var(--f-mono,ui-monospace,monospace);font-size:.66rem;letter-spacing:.08em;text-transform:uppercase;padding:.12rem .5rem;border-radius:999px;margin-top:.25rem;background:rgba(255,255,255,.12);color:#fff}
.ab-conf[data-c="Established"]{background:#1f6f4a}.ab-conf[data-c="Plausible"]{background:#3a4fb8}.ab-conf[data-c="Hypothesis"]{background:#8a5a12}.ab-conf[data-c="Speculation"]{background:#7a2e3a}
.ab-views{position:absolute;right:.6rem;top:5rem;display:flex;flex-direction:column;align-items:flex-end;gap:.3rem}
.ab-views button,.ab-tog button{font:inherit;font-size:.75rem;font-weight:600;padding:.35rem .6rem;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(14,16,19,.72);color:#e9edff;cursor:pointer;backdrop-filter:blur(4px)}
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
.ab-inset{background:#0f1114;border-radius:10px;padding:.4rem;color:#cfd6f5;font-size:.7rem;text-align:center}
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
.ab-phys{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:.6rem 1rem;align-items:end;background:var(--ab-bg);border-radius:10px;padding:.7rem .8rem}
.ab-phys label{display:flex;justify-content:space-between;font-size:.8rem;font-weight:600}
.ab-phys label output{font-family:var(--f-mono,ui-monospace,monospace);font-weight:400;color:var(--ab-muted)}
.ab-phys input[type=range]{width:100%;accent-color:var(--ab-accent)}
.ab-phys small{display:block;font-size:.74rem;color:var(--ab-muted);line-height:1.35}
.ab-presets{display:flex;flex-wrap:wrap;gap:.3rem;grid-column:1/-1}
.ab-presets button{font:inherit;font-size:.78rem;font-weight:600;padding:.3rem .6rem;border-radius:999px;border:1px solid var(--ab-line);background:var(--ab-surface);color:var(--ab-ink);cursor:pointer}
.ab-presets button[aria-pressed="true"]{background:var(--ab-accent);color:var(--ab-surface);border-color:transparent}
.ab-physnote{grid-column:1/-1;font-size:.8rem;color:var(--ab-muted);margin:0}
.ab-busy{position:absolute;left:50%;bottom:3.4rem;transform:translateX(-50%);font-size:.75rem;color:#ffe7b0;background:rgba(10,14,28,.7);border:1px solid rgba(255,210,122,.4);padding:.25rem .7rem;border-radius:999px;pointer-events:none}
.ab-feed li.pain b{color:var(--ab-warn)}
.ab-chain{background:var(--ab-bg);border-radius:10px;padding:.5rem .7rem}
.ab-chain summary{cursor:pointer;font-weight:650;font-size:.88rem;color:var(--ab-accent)}
.ab-steps{margin:.5rem 0 .3rem;padding:0;list-style:none;display:grid;gap:.45rem}
.ab-steps li{border-left:3px solid var(--ab-line);padding:.15rem 0 .15rem .6rem;opacity:.6}
.ab-steps li.on{border-color:var(--ab-warn);opacity:1}
.ab-steps b{display:block;font-size:.88rem}
.ab-steps p{margin:.15rem 0;font-size:.8rem}
.ab-steps ul{margin:.2rem 0 0;padding-left:1rem;font-size:.78rem}
.ab-steps em{font-style:normal;font-family:var(--f-mono,ui-monospace,monospace);font-size:.68rem;color:var(--ab-muted);margin-left:.3rem}
.ab-loading{position:absolute;inset:0;display:grid;place-items:center;color:#cfd6f5;font-size:.85rem;pointer-events:none}
.ab-infl{position:absolute;left:.7rem;top:3.4rem;display:flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;color:#e9edff;background:rgba(14,16,19,.72);border:1px solid rgba(255,255,255,.22);border-radius:999px;padding:.25rem .65rem;backdrop-filter:blur(4px)}
.ab-infl input{width:6.5rem;accent-color:#ffd27a}
.ab-src{position:absolute;right:.7rem;top:3.6rem;font-size:.62rem;color:#9aa3c2;text-align:right;pointer-events:none;max-width:45%}
.ab-rx{grid-column:1/-1;background:var(--ab-bg);border-radius:10px;padding:.7rem .8rem;display:grid;gap:.55rem}
.ab-rxhead{display:flex;flex-wrap:wrap;align-items:baseline;gap:.2rem .6rem}
.ab-rxhead b{font-size:.95rem}
.ab-rxgroups{display:flex;flex-wrap:wrap;gap:.45rem 1rem}
.ab-rxg{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem}
.ab-rxg>span{font-family:var(--f-mono,ui-monospace,monospace);font-size:.66rem;letter-spacing:.08em;text-transform:uppercase;color:var(--ab-muted);margin-right:.15rem}
.ab-rxg button{font:inherit;font-size:.8rem;font-weight:600;padding:.3rem .65rem;border-radius:999px;border:1px solid var(--ab-line);background:var(--ab-surface);color:var(--ab-ink);cursor:pointer}
.ab-rxg button[aria-pressed="true"]{background:#2f7fd8;color:#fff;border-color:transparent}
.ab-rxg button:focus-visible{outline:2px solid var(--ab-spark);outline-offset:1px}
.ab-rxcard{background:var(--ab-surface);border:1px solid var(--ab-line);border-left:4px solid #2f7fd8;border-radius:8px;padding:.6rem .75rem;display:grid;gap:.35rem}
.ab-rxcard h5{margin:0;font-size:.95rem;display:flex;flex-wrap:wrap;gap:.4rem;align-items:center}
.ab-rxcard p{margin:0;font-size:.85rem;line-height:1.45}
.ab-rxcard .ab-rxout{font-weight:600;color:#2f7fd8}
.ab-rxcard .ab-rxev{font-size:.76rem;color:var(--ab-muted)}
.ab-rxmore{display:none;justify-self:start;font:inherit;font-size:.8rem;font-weight:600;color:var(--ab-accent);background:none;border:0;padding:.2rem 0;cursor:pointer}
.ab-rxcard .ab-conf{color:#fff}
.ab-steps li.rx{border-color:#2f7fd8;opacity:1}
.ab-rxtag{display:inline-block;margin-left:.4rem;font-size:.66rem;font-weight:700;color:#fff;background:#2f7fd8;border-radius:999px;padding:.05rem .45rem;vertical-align:middle}
.ab-lab.ab-rxlab{background:#2f7fd8;border-color:#9cc8ff;color:#fff;font-size:.72rem}
.ab-feed li.rx b{color:#2f7fd8}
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
  opts=Object.assign({controls:true,maxT:45,data:'brain-fsavg6.js'},opts||{});
  injectCSS();
  el.classList.add('ab');
  if(!window.THREE||!THREE.OrbitControls){el.innerHTML='<div class="ab-fallback">The 3D view needs WebGL and could not load here.</div>';return null}
  const RMQ=matchMedia('(prefers-reduced-motion: reduce)');const reduceNow=()=>{const m=document.documentElement.dataset.motion;return m?m==='reduced':RMQ.matches};   // the page's Motion setting wins over the system setting
  el.innerHTML=`
  <div class="ab-stage">
    <div class="ab-labels"></div>
    <div class="ab-loading">Loading the brain…</div>
    <div class="ab-busy" hidden>Simulating the wave…</div>
    <label class="ab-infl" hidden>Folded <input type="range" class="ab-inflr" min="0" max="1" step="0.01" value="0" aria-label="Inflate the brain surface"> Inflated</label>
    <span class="ab-src"></span>
    <div class="ab-hud"><div><b class="ab-hclock">0:00</b><span>minutes into the aura</span></div><div class="ab-sc"><span class="ab-hsc"></span><br><span class="ab-conf"></span></div></div>
    <div class="ab-tog">
      <button data-t="labels" aria-pressed="true">Labels</button><button data-t="regions" aria-pressed="true">Areas</button><button data-t="pathway" aria-pressed="false">Visual pathway</button><button data-t="flow" aria-pressed="false">Blood flow</button><button data-t="pain" aria-pressed="false">Pain pathway</button>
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
    <details class="ab-chain"><summary>From wave to headache: the five steps and what acts on each</summary><ol class="ab-steps"></ol><p class="ab-note">This describes what research shows about each treatment in general. It is not advice about your own care.</p></details>
  </div>
  ${opts.controls?`<div class="ab-controls">
    ${opts.controls===true?`<div class="ab-row"><button class="ab-play" aria-label="Play">▶</button><input type="range" class="ab-time" min="0" max="${opts.maxT}" step="0.01" value="0" aria-label="Minutes since aura onset"><span class="ab-clock">0:00</span></div>
    <div class="ab-ticks"></div>`:''}
    <div class="ab-row">
      <label class="ab-note" for="ab-scn-${el.id||'x'}">Scenario</label>
      <select class="ab-select ab-scn" id="ab-scn-${el.id||'x'}">${Object.entries(SCENARIOS).map(([k,s])=>`<option value="${k}">${s.label}</option>`).join('')}</select>
      <span class="ab-seg ab-modelsel" role="group" aria-label="Wave model"><button data-m="ring">Simple ring</button><button data-m="physics">Wave physics</button></span>
      ${opts.controls===true?`<span class="ab-seg ab-sidesel" role="group" aria-label="Side of vision"><button data-s="-1">Aura on left</button><button data-s="1">Aura on right</button></span>`:''}
    </div>
    ${opts.rx!==false?`<div class="ab-rx">
      <div class="ab-rxhead"><b>Treatment map</b><span class="ab-note">Pick a treatment to see where it acts on the brain and the wave-to-headache chain.</span></div>
      <div class="ab-rxgroups">${['Preventive','For an attack','Device'].map(g=>`<div class="ab-rxg" role="group" aria-label="${g}"><span>${g}</span>${Object.entries(TREATMENTS).filter(([,x])=>x.group===g).map(([k,x])=>`<button data-rx="${k}" aria-pressed="false">${x.short}</button>`).join('')}</div>`).join('')}<div class="ab-rxg"><button data-rx="" aria-pressed="true">None</button></div></div>
      <div class="ab-rxcard" hidden aria-live="polite">
        <h5><span class="ab-rxname"></span><span class="ab-conf ab-rxconf"></span></h5>
        <span class="ab-seg ab-rxwhen" role="group" aria-label="When it is taken" hidden><button data-w="aura">Taken during the aura</button><button data-w="onset">Taken when the headache starts</button></span>
        <p class="ab-rxout"></p><p class="ab-rxshow"></p><p class="ab-rxhow"></p><p class="ab-rxev"></p><button type="button" class="ab-rxmore" aria-expanded="false">How it works</button>
      </div>
      <p class="ab-note">A teaching model of what research shows about each treatment in general. It is not advice about your own care: which treatment suits you, and when to take it, is a decision for you and your doctor.</p>
    </div>`:''}
    <div class="ab-phys" hidden>
      <div class="ab-presets" role="group" aria-label="Physics presets">
        <button data-p="typical">Typical aura</button><button data-p="long">Long aura that spreads</button><button data-p="fizzle">Fizzles out</button><button data-p="lab">Lab CSD (no brake)</button>
      </div>
      <div><label for="ab-ex-${el.id||'x'}">How easily cortex tips over <output class="ab-exo"></output></label>
        <input type="range" class="ab-ex" id="ab-ex-${el.id||'x'}" min="0" max="100" step="1">
        <small>Excitability. Low: the wave can't sustain itself. High: it spreads easily.</small></div>
      <div><label for="ab-br-${el.id||'x'}">Brake from the whole cortex <output class="ab-bro"></output></label>
        <input type="range" class="ab-br" id="ab-br-${el.id||'x'}" min="0" max="40" step="1">
        <small>The more cortex is active, the faster all of it recovers. This keeps the wave from engulfing the brain.</small></div>
      <p class="ab-physnote"></p>
    </div>
  </div>`:''}`;
  const q=s=>el.querySelector(s);
  const stage=q('.ab-stage'), labelsEl=q('.ab-labels');
  const state={t:0,side:1,E0:2.5,th0:15,v:3,scenario:'visual',playing:false,rate:60,labels:true,regions:true,pathway:false,view:'back',focus:0,inflate:0,model:'ring',beta:0.70,brake:0.10,flow:false,pain:false,painDelay:15,rx:'',rxWhen:'onset',rxT:6,dim:1,maxT:opts.maxT};
  let HD=null, HR=null, HL=null;            // hemisphere data and meshes, ready once the brain has loaded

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
  const shared={uTime:{value:0},uRegions:{value:1},uFocus:{value:0},uDZ:{value:12},uRZ:{value:15},uInfl:{value:0},uFlow:{value:0},uV:{value:3}};
  function hemiMesh(H){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(H.pos),3));
    g.setIndex(new THREE.BufferAttribute(H.idx,1));g.computeVertexNormals();
    const gi=new THREE.BufferGeometry();gi.setAttribute('position',new THREE.BufferAttribute(H.infl,3));gi.setIndex(new THREE.BufferAttribute(H.idx,1));gi.computeVertexNormals();
    g.setAttribute('aInfl',new THREE.BufferAttribute(H.infl,3));g.setAttribute('aNInfl',gi.attributes.normal);
    const far=new Float32Array(H.n).fill(1e9),zero=new Float32Array(H.n);
    g.setAttribute('aD1',new THREE.BufferAttribute(far.slice(),1));g.setAttribute('aA1',new THREE.BufferAttribute(zero.slice(),1));
    g.setAttribute('aD2',new THREE.BufferAttribute(far.slice(),1));g.setAttribute('aA2',new THREE.BufferAttribute(zero.slice(),1));
    g.setAttribute('aReg',new THREE.BufferAttribute(H.region,1));g.setAttribute('aCurv',new THREE.BufferAttribute(H.curv,1));
    const u=Object.assign({},shared,{uR1:{value:0},uR2:{value:0},uM1:{value:80},uM2:{value:80},uDim:{value:1}});
    const m=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    const mesh=new THREE.Mesh(g,m);scene.add(mesh);return mesh;
  }
  function install(D){
    HD=D;HR=hemiMesh(D.R);HL=hemiMesh(D.L);buildPath();PAIN.R=buildPain(D.R);PAIN.L=buildPain(D.L);
    q('.ab-loading').hidden=true;q('.ab-infl').hidden=!D.R.real;
    q('.ab-src').textContent=D.R.real?'Real anatomy: FreeSurfer fsaverage (MGH)':'Generated brain (real anatomy file did not load)';
    dirty=true;view(state.view);
  }
  loadReal(opts.data).catch(()=>proceduralHemis()).then(install).catch(e=>{q('.ab-loading').textContent='The 3D brain could not be built here.'});

  /* visual pathway: eyes, optic nerves, chiasm, tracts, LGN, optic radiations.
     The subject's left is +x. Left-field signals (cyan) end in the right hemisphere, right-field (amber) in the left. */
  const path=new THREE.Group();scene.add(path);path.visible=false;
  const pulses=[];
  function buildPath(){
    const eyeL=[31,-40,100],eyeR=[-31,-40,100],chi=[0,-44,46],lgnL=[22,-24,-6],lgnR=[-22,-24,-6],radL=[34,-14,-34],radR=[-34,-14,-34];
    const v1L=HD.L.anchor.cal, v1R=HD.R.anchor.cal;
    const eyeMat=new THREE.MeshBasicMaterial({color:0xcfd8ff,transparent:true,opacity:.35});
    [eyeL,eyeR].forEach(p=>{const s=new THREE.Mesh(new THREE.SphereGeometry(11,24,16),eyeMat);s.position.set(...p);path.add(s)});
    const LF=0x5fe0ff, RF=0xffb347;
    const V=a=>new THREE.Vector3(...a);
    const fiber=(pts,col)=>{const c=new THREE.CatmullRomCurve3(pts.map(V));const m=new THREE.Mesh(new THREE.TubeGeometry(c,90,0.9,6,false),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}));path.add(m);
      for(let k=0;k<3;k++){const s=new THREE.Mesh(new THREE.SphereGeometry(1.8,10,8),new THREE.MeshBasicMaterial({color:col,blending:THREE.AdditiveBlending,transparent:true}));path.add(s);pulses.push({c,s,o:k/3})}};
    const mid=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
    const route=(eye,nasalDx,toLeft)=>{const st=[eye[0]+nasalDx,eye[1],eye[2]-8];const lgn=toLeft?lgnL:lgnR,rad=toLeft?radL:radR,v1=toLeft?v1L:v1R;
      return [st,[st[0]*0.55,-43,72],[toLeft?2:-2,chi[1],chi[2]],[lgn[0]*0.7,-34,22],lgn,rad,mid(rad,v1,0.55),v1]};
    // nasal retina sees the same-side half of vision and crosses; temporal retina sees the opposite half and stays
    fiber(route(eyeL,-5,false),LF);  // left eye, nasal half: left field -> right brain
    fiber(route(eyeL, 5,true),RF);   // left eye, temporal half: right field -> left brain
    fiber(route(eyeR, 5,true),RF);   // right eye, nasal half: right field -> left brain
    fiber(route(eyeR,-5,false),LF);  // right eye, temporal half: left field -> right brain
    const star=new THREE.Mesh(new THREE.OctahedronGeometry(5),new THREE.MeshBasicMaterial({color:LF}));star.position.set(95,-20,260);path.add(star);
    const lm=new THREE.LineBasicMaterial({color:LF,transparent:true,opacity:.5});
    [eyeL,eyeR].forEach(e=>{const g=new THREE.BufferGeometry().setFromPoints([star.position,V(e)]);path.add(new THREE.Line(g,lm))});
  }

  /* pain pathway: trigeminal nerve branches in the brain's lining (dura), the trigeminal ganglion,
     the brainstem nucleus and the relay to the thalamus. One set per hemisphere. */
  const pain=new THREE.Group();scene.add(pain);pain.visible=false;
  const PAIN={R:null,L:null};
  const TUBE_VERT=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
  const TUBE_FRAG=`precision highp float;uniform float uP;uniform vec3 uCol;uniform float uTime;varying vec2 vUv;
    void main(){float lit=smoothstep(1.0-uP-0.04,1.0-uP,vUv.x)*step(0.001,uP);float pulse=0.75+0.25*sin(uTime*5.0+vUv.x*30.0);
    vec3 c=mix(vec3(0.55,0.62,0.85),uCol*pulse*1.3,lit);gl_FragColor=vec4(c,0.28+0.62*lit);}`;
  function buildPain(H){
    const xs=H.xsign, g=new THREE.Group(), n=H.n, P=H.pos;
    let cx=0,cy=0,cz=0;for(let i=0;i<n;i++){cx+=P[i*3];cy+=P[i*3+1];cz+=P[i*3+2]}cx/=n;cy/=n;cz/=n;
    const G=[xs*22,-50,6], N=[0,-60,-30], T=[-xs*10,-6,-12];
    const far=d=>{const l=Math.hypot(...d),u=[d[0]/l,d[1]/l,d[2]/l];let bi=0,bv=-1e9;for(let i=0;i<n;i++){const v=(P[i*3]-cx)*u[0]+(P[i*3+1]-cy)*u[1]+(P[i*3+2]-cz)*u[2];if(v>bv){bv=v;bi=i}}return bi};
    const DIRS=[[1,.2,-.8],[1,.5,-.4],[1,.75,0],[1,.6,.5],[1,.1,.85],[.35,.3,1],[.45,.7,.85],[1,-.45,.3],[1,-.35,-.45],[.55,1,-.35],[.55,1,.35],[-1,0,-.85,1],[-1,.55,-.5,1]];
    const branches=[];
    const mk=(pts,col)=>{const c=new THREE.CatmullRomCurve3(pts.map(a=>new THREE.Vector3(...a)));
      const m=new THREE.ShaderMaterial({vertexShader:TUBE_VERT,fragmentShader:TUBE_FRAG,uniforms:{uP:{value:0},uCol:{value:new THREE.Color(col)},uTime:shared.uTime},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
      const mesh=new THREE.Mesh(new THREE.TubeGeometry(c,60,0.7,6,false),m);g.add(mesh);return m};
    for(const d of DIRS){
      const v=far([d[0]*xs,d[1],d[2]]), p=[P[v*3],P[v*3+1],P[v*3+2]], o=norm3([p[0]-cx,p[1]-cy,p[2]-cz]);
      const tgt=[p[0]+o[0]*5,p[1]+o[1]*5,p[2]+o[2]*5];
      const pts=d[3]?[G,[xs*14,-32,-18],[xs*5,-14,-58],tgt]:[G,[xs*58,-44,8],[(xs*58+tgt[0])/2+o[0]*12,(-44+tgt[1])/2+o[1]*12,(8+tgt[2])/2+o[2]*12],tgt];
      const near=[];for(let i=0;i<n;i++){if(Math.hypot(H.base[i*3]-H.base[v*3],H.base[i*3+1]-H.base[v*3+1],H.base[i*3+2]-H.base[v*3+2])<20)near.push(i)}
      branches.push({mat:mk(pts,0xff5a6e),near,t:Infinity,p:tgt});
    }
    const relay1=mk([N,[xs*12,-58,-10],G],0xff8a4a), relay2=mk([T,[0,-40,-26],N],0xffb04a);
    const gang=new THREE.Mesh(new THREE.SphereGeometry(4.5,20,14),new THREE.MeshBasicMaterial({color:0x8a93b8,transparent:true,opacity:.7}));gang.position.set(...G);g.add(gang);
    const nuc=new THREE.Mesh(new THREE.SphereGeometry(3.5,16,12),new THREE.MeshBasicMaterial({color:0x8a93b8,transparent:true,opacity:.6}));nuc.position.set(...N);g.add(nuc);
    const thal=new THREE.Mesh(new THREE.SphereGeometry(4,16,12),new THREE.MeshBasicMaterial({color:0x8a93b8,transparent:true,opacity:.5}));thal.position.set(...T);g.add(thal);
    g.visible=false;pain.add(g);
    return {g,branches,relay1,relay2,gang,nuc,thal,G,N,T};
  }
  let painT={nerve:Infinity,head:Infinity};
  function computePain(){
    const B=activeData();if(!B)return;const S=PAIN[activeHemi()>0?'R':'L'];if(!S)return;
    const hm=activeHemi()>0?HR:HL, at=hm.geometry.attributes;
    const D1=at.aD1.array,A1=at.aA1.array,D2=at.aD2.array,A2=at.aA2.array,w1=waves[0],w2=waves[1];
    let first=Infinity;
    for(const br of S.branches){let m=Infinity;
      for(const i of br.near){
        if(w1&&A1[i]>0.5&&D1[i]<=w1.max){const t=w1.delay+D1[i]/state.v;if(t<m)m=t}
        if(w2&&A2[i]>0.5&&D2[i]<=w2.max){const t=w2.delay+D2[i]/state.v;if(t<m)m=t}}
      br.t=m+state.painDelay;br.blocked=false;if(br.t<first)first=br.t}
    painT={nerve:first,head:first+3,blocked:Infinity,mild:false};
    const X=rxNow();if(!X)return;
    if(X.wave==='fizzle'){S.branches.forEach(b=>b.t=Infinity);painT={nerve:Infinity,head:Infinity,blocked:Infinity,mild:false};return}
    if(X.pain==='half'){first=Infinity;S.branches.forEach((b,j)=>{if(j%2===0){b.blocked=true;b.t=Infinity}else if(b.t<first)first=b.t});painT.nerve=first;painT.head=first+3;painT.mild=true}
    if(X.pain==='dim')painT.mild=true;
    if(X.pain==='block'&&!(X.timing&&state.rxWhen==='aura')&&isFinite(painT.head)){painT.blocked=painT.head;painT.head=Infinity}
  }
  const rxNow=()=>state.rx&&TREATMENTS[state.rx]?TREATMENTS[state.rx]:null;
  function drawPain(){
    const k=activeHemi()>0?'R':'L';['R','L'].forEach(h=>{if(PAIN[h])PAIN[h].g.visible=state.pain&&h===k});
    pain.visible=state.pain;const S=PAIN[k];if(!S||!state.pain)return;
    const ramp=(t0,dur)=>clamp((state.t-t0)/dur,0,1);
    const X=rxNow(), dim=X&&X.pain==='dim', blk=isFinite(painT.blocked), at=X&&X.at;
    for(const br of S.branches){br.mat.uniforms.uP.value=isFinite(br.t)?ramp(br.t,2.5)*(dim?0.45:1):0;br.mat.uniforms.uCol.value.set(br.blocked?0x2f7fd8:0xff5a6e);if(br.blocked)br.mat.uniforms.uP.value=0.25}
    S.relay1.uniforms.uP.value=blk&&at==='gang'?0:ramp(painT.nerve+1,1.5)*(dim?0.6:1);
    S.relay2.uniforms.uP.value=blk?0:ramp(painT.head,2)*(dim?0.6:1);
    const glow=(m,on,stop)=>{m.material.color.set(stop?0x2f7fd8:on?0xff5a6e:0x8a93b8);m.material.opacity=on||stop?0.95:0.6};
    glow(S.gang,state.t>=painT.nerve+1,blk&&at==='gang');glow(S.nuc,!(blk&&at==='gang')&&state.t>=painT.nerve+2.5,blk&&at==='nuc');glow(S.thal,state.t>=painT.head+2,false);
  }

  /* wave state */
  let waves=[], onsets={}, dirty=true, distCache=new Map();
  const activeHemi=()=>state.scenario==='language'?-1:(state.side>0?-1:1);  // aura on the right = left hemisphere (-1)
  const activeData=()=>HD?(activeHemi()>0?HD.R:HD.L):null;
  function recompute(){
    if(!HD)return;
    dirty=false;
    painT={nerve:Infinity,head:Infinity,blocked:Infinity,mild:false};
    const B=activeData(), hk=activeHemi()>0?'R':'L';
    waves=wavesFor(state.scenario,state,B);
    const hm=activeHemi()>0?HR:HL, other=activeHemi()>0?HL:HR;
    if(state.model==='physics'){startPhysics(B,hm,other,hk);return}
    job=null;q('.ab-busy').hidden=true;
    const P=i=>[B.base[i*3],B.base[i*3+1],B.base[i*3+2]];
    const geo=src=>{const key=hk+src;let d=distCache.get(key);if(!d){d=geodesic(B,src);distCache.set(key,d);if(distCache.size>24)distCache.delete(distCache.keys().next().value)}return d};
    onsets={};
    ['1','2'].forEach((k,wi)=>{
      const D=hm.geometry.attributes['aD'+k], Al=hm.geometry.attributes['aA'+k];
      const Do=other.geometry.attributes['aD'+k], Ao=other.geometry.attributes['aA'+k];
      Do.array.fill(1e9);Ao.array.fill(0);Do.needsUpdate=Ao.needsUpdate=true;
      const w=waves[wi];
      if(!w){D.array.fill(1e9);Al.array.fill(0);D.needsUpdate=Al.needsUpdate=true;return}
      const dist=geo(w.src);
      const s=P(w.src), allow=Al.array;
      if(w.dst!==undefined){
        const d2=geo(w.dst);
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
      for(const i of (B.lists[R.M1]||[]))allow[i]=0;
      // waves that run until they reach an area
      if(w.reach){let m=1e9;for(const i of B.lists[w.reach]){if(allow[i]>0.5&&dist[i]<m)m=dist[i]}w.max=(m<1e8?m:80)+w.extra}
      // treatments that act on the wave itself
      const X=rxNow();
      if(X&&X.wave==='fizzle')w.max=Math.min(w.max,9);
      // onsets count points closer than max-4 mm, so cap 4 mm past the pulse point: nothing reached after the pulse is listed. Waves that start after the pulse are untouched
      if(X&&X.wave==='stop'&&w.delay<state.rxT)w.max=Math.min(w.max,(state.rxT-w.delay)*state.v+4);
      D.array.set(dist);D.needsUpdate=Al.needsUpdate=true;
      for(const r in B.lists){let m=1e9;for(const i of B.lists[r]){if(allow[i]>0.5&&dist[i]<w.max-4&&dist[i]<m)m=dist[i]}
        if(m<1e8){const t=w.delay+m/state.v;if(!(r in onsets)||t<onsets[r])onsets[r]=t}}
    });
    hm.material.uniforms.uDim.value=1;
    buildFeed();
  }

  /* ---- wave physics mode: simulate once per setting, then play back activation times ---- */
  let job=null; const physCache=new Map();
  function physSeeds(B){
    const u0v0=fieldToV1(state.E0,state.th0), s0=v1Vertex(B,u0v0[0],u0v0[1]);
    if(state.scenario==='silent')return [{v:wavesFor('silent',state,B)[0].src,tau:0}];
    const seeds=[{v:s0,tau:0}];
    if(state.scenario==='twowaves'){const w=wavesFor('twowaves',state,B);seeds.push({v:w[1].src,tau:7*state.v/2.1})}   // ~2.1 mm per model-time unit
    return seeds;
  }
  function startPhysics(B,hm,other,hk){
    const seeds=physSeeds(B), key=[hk,state.scenario,seeds.map(s=>s.v).join('+'),state.beta.toFixed(3),state.brake.toFixed(3)].join('|');
    const cached=physCache.get(key);
    if(cached){finishPhysics(B,hm,other,cached);return}
    const sim=csdSimulate(B,seeds,{beta:state.beta,G:state.brake,seedR:6},220);
    job={B,hm,other,sim,seeds,key};q('.ab-busy').hidden=false;syncRx();
  }
  function stepPhysics(){
    if(!job)return;
    if(job.sim.run(state.playing?60:140))return;     // keep playback smooth while it runs
    const j=job;job=null;q('.ab-busy').hidden=true;
    const geo=geodesic(j.B,j.seeds[0].v), c=csdSpeed(j.sim.tAct,geo)||2.1;
    const res={tAct:j.sim.tAct,tRec:j.sim.tRec,c};physCache.set(j.key,res);if(physCache.size>12)physCache.delete(physCache.keys().next().value);
    finishPhysics(j.B,j.hm,j.other,res);
  }
  function finishPhysics(B,hm,other,res){
    const n=B.n, D=hm.geometry.attributes.aD1, Al=hm.geometry.attributes.aA1;
    for(let i=0;i<n;i++){const t=res.tAct[i];if(isFinite(t)){D.array[i]=t*res.c;Al.array[i]=1}else{D.array[i]=1e9;Al.array[i]=0}}
    D.needsUpdate=Al.needsUpdate=true;
    ['aD2','aA2'].forEach(k=>{hm.geometry.attributes[k].array.fill(k==='aD2'?1e9:0);hm.geometry.attributes[k].needsUpdate=true});
    ['aD1','aA1','aD2','aA2'].forEach(k=>{other.geometry.attributes[k].array.fill(k[1]==='D'?1e9:0);other.geometry.attributes[k].needsUpdate=true});
    waves=[{delay:0,max:1e8,physics:true}];
    onsets={};
    for(const r in B.lists){let m=Infinity;for(const i of B.lists[r]){const t=res.tAct[i];if(t<m)m=t}if(isFinite(m))onsets[r]=m*res.c/state.v}
    let area=0,cnt=0,last=0;const pr=csdPrep(B);for(let i=0;i<n;i++)if(isFinite(res.tAct[i])){area+=pr.area[i];cnt++;if(res.tAct[i]>last)last=res.tAct[i]}
    physInfo={area:area/100,total:pr.total/100,minutes:last*res.c/state.v,v1:(B.v1list.filter(i=>isFinite(res.tAct[i])).length/B.v1list.length)};
    buildFeed();
  }
  let physInfo=null;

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
      case 11:return 'Moving things may look jerky or strange (motion area MT). Rarely described: treat this as the model\'s prediction';
    }
    return '';
  }
  const CHAIN=[
    {t:'1. The wave (CSD) spreads through cortex',d:'About 3 mm per minute. This is the aura.',rx:[['Several older preventive drugs (topiramate, valproate and others) make animal cortex harder to tip into CSD','Animal studies'],['Tonabersat, which blocks gap junctions between cells, reduced attacks with aura but not without aura in a small trial','One small trial, 2009']]},
    {t:'2. Blood flow drops behind it',d:'A brief rise, then about 20–30% less flow for hours. It follows the wave rather than causing it, which led most researchers to abandon the old "narrowed blood vessels cause aura" theory.',rx:[['No treatment targets this step','Established physiology']]},
    {t:'3. Signals seep into the brain\'s lining',d:'In animal studies, potassium, glutamate and inflammatory signals (via pannexin-1 channels and HMGB1) reach the meninges. This has not been shown directly in people.',rx:[['Anti-inflammatory painkillers (NSAIDs such as ibuprofen, naproxen) help many attacks','Established'],['Blocking pannexin-1 stopped this cascade in mice','Animal studies']]},
    {t:'4. Pain nerves in the lining fire and release CGRP',d:'In rats, trigeminal nerves switch on about 15 minutes after the wave on average (range about 3–30, in roughly half of experiments) and release CGRP and PACAP.',rx:[['Triptans calm these nerves and cut CGRP release. Taking one during the aura itself did not prevent the headache in two trials, so guidelines generally recommend them at the start of the headache rather than during the aura','Established'],['Gepants and CGRP antibodies block CGRP or its receptor','Established, large trials'],['An antibody against PACAP (bocunebart) reduced migraine days','Phase 2 trials']]},
    {t:'5. Brainstem and thalamus: the headache',d:'The signal is relayed through the brainstem to the thalamus and cortex. If it keeps building, these relays become sensitised, so even touch on the skin can hurt (allodynia).',rx:[['Triptans worked better when taken before allodynia set in','Clinical studies'],['Lasmiditan acts on 5-HT1F receptors without narrowing blood vessels','Established']]},
  ];
  function buildChain(){
    const ol=q('.ab-steps');if(!ol||ol.childElementCount)return;
    CHAIN.forEach(c=>{const li=document.createElement('li');const b=document.createElement('b');b.textContent=c.t;const p=document.createElement('p');p.textContent=c.d;const ul=document.createElement('ul');
      c.rx.forEach(([x,ev])=>{const r=document.createElement('li');r.textContent=x;const e=document.createElement('em');e.textContent=ev;r.appendChild(e);ul.appendChild(r)});
      const tag=document.createElement('span');tag.className='ab-rxtag';tag.hidden=true;b.appendChild(tag);li.append(b,p,ul);ol.appendChild(li)});
  }
  function syncRx(){
    const X=rxNow();
    el.querySelectorAll('.ab-rxg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rx===(state.rx||'')?'true':'false'));
    const items=q('.ab-steps')?[...q('.ab-steps').children]:[];
    items.forEach((li,i)=>{const on=!!X&&X.step.includes(i);li.classList.toggle('rx',on);const t=li.querySelector('.ab-rxtag');if(t){t.hidden=!on;t.textContent=X?X.short+' acts here':''}});
    const card=q('.ab-rxcard');if(!card)return;card.hidden=!X;if(!X)return;
    q('.ab-rxname').textContent=X.name;const cf=q('.ab-rxconf');cf.textContent=X.conf;cf.dataset.c=X.conf;
    q('.ab-rxhow').textContent=X.how;q('.ab-rxev').textContent='Evidence: '+X.ev;
    q('.ab-rxshow').textContent='In the 3D view: '+(typeof X.shows==='string'?X.shows:X.shows[state.rxWhen]);
    const wh=q('.ab-rxwhen');wh.hidden=!X.timing;wh.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===state.rxWhen?'true':'false'));
    q('.ab-rxout').textContent=job?'This run: simulating…':rxOutcome();
  }
  function rxOutcome(){
    const X=rxNow();if(!X)return '';
    const aura=Object.keys(onsets).length?(X.wave==='fizzle'?'a brief flicker at most':X.wave==='stop'?`stops spreading at about ${fmt(state.rxT)}`:'unchanged'):'none';
    const head=isFinite(painT.blocked)?`blocked (it would have started at about ${fmt(painT.blocked)})`:isFinite(painT.head)?`starts at about ${fmt(painT.head)}${painT.mild?', with a weaker pain signal':''}`:'none predicted';
    return `This run: aura ${aura}; headache ${head}.`;
  }
  function drawChain(){
    const items=q('.ab-steps')?q('.ab-steps').children:[];if(!items.length)return;
    const first=Math.min(...Object.values(onsets),Infinity), t=state.t;
    const on=[isFinite(first)&&t>=first||waves.length&&t>0.05, t>=1, t>=painT.nerve-6, t>=painT.nerve, t>=painT.head];
    for(let i=0;i<items.length;i++)items[i].classList.toggle('on',!!on[i]);
  }
  function buildFeed(){
    computePain();buildChain();
    const feed=q('.ab-feed');feed.innerHTML='';
    const items=Object.entries(onsets).filter(([r])=>r!=='2'&&r!=='11').sort((a,b)=>a[1]-b[1]);
    if(!items.length){const li=document.createElement('li');li.className='past';li.innerHTML='<b>—</b><span></span>';li.lastChild.textContent='No aura: the wave never reaches an area with a map you would notice.';feed.appendChild(li)}
    for(const [r,t] of items){const li=document.createElement('li');li.dataset.t=t;li.innerHTML=`<b>${fmt(t)}</b><span></span>`;li.lastChild.textContent=experience(r,activeHemi());feed.appendChild(li)}
    const X=rxNow();
    if(X&&isFinite(painT.blocked)){const li=document.createElement('li');li.className='rx';li.dataset.t=painT.blocked;li.innerHTML=`<b>${fmt(painT.blocked)}</b><span></span>`;li.lastChild.textContent=`The headache would start here, but the ${X.short.toLowerCase()} blocks the signal (in this model)`;feed.appendChild(li)}
    if(X&&X.wave){const t=X.wave==='stop'?state.rxT:1.5,li=document.createElement('li');li.className='rx';li.dataset.t=t;li.innerHTML=`<b>${fmt(t)}</b><span></span>`;li.lastChild.textContent=X.wave==='stop'?'TMS pulse: the wave stops spreading (as suppressed in rats)':'The wave fizzles out before it can spread';feed.appendChild(li)}
    if(isFinite(painT.head)){const side=activeHemi()<0?'left':'right';
      [[painT.nerve,'Pain nerves in the brain\'s lining switch on (timing from animal studies)'],[painT.head,`Headache likely begins, often on the ${side} side (the same side as the wave), though it can be on both sides or the other side`]].forEach(([t,txt])=>{
        const li=document.createElement('li');li.className='pain';li.dataset.t=t;li.innerHTML=`<b>${fmt(t)}</b><span></span>`;li.lastChild.textContent=txt;feed.appendChild(li)});
      }
    [...feed.children].sort((a,b)=>(+a.dataset.t||0)-(+b.dataset.t||0)).forEach(li=>feed.appendChild(li));
    syncRx();
    const sc=SCENARIOS[state.scenario];
    q('.ab-blurb').textContent=(state.model==='physics'?'Wave physics: the wave is simulated, not drawn. Where it goes and how long it lasts come out of the simulation. ':sc.blurb)+(state.scenario==='language'&&state.side<0?' Language areas sit on the left for most people, so this scenario always uses the left hemisphere (aura on the right).':'');
    const pn=q('.ab-physnote');if(pn)pn.textContent=state.model==='physics'&&physInfo?`This run: the wave covered ${physInfo.area.toFixed(0)} cm² of the ${physInfo.total.toFixed(0)} cm² hemisphere (${Math.round(physInfo.v1*100)}% of V1) and lasted about ${Math.round(physInfo.minutes)} minutes at ${state.v} mm/min.${physInfo.area>physInfo.total*0.8?' It engulfed the whole hemisphere, as CSD does in rodent experiments. Real auras stay far smaller, which is one reason researchers think human cortex has a brake like this.':''}`:'';
    const phys=state.model==='physics', conf=phys?'Hypothesis':sc.conf;
    q('.ab-hsc').textContent=phys?sc.label+' · simulated':sc.label;const cf=q('.ab-conf');cf.textContent=conf;cf.dataset.c=conf;
    const ticks=q('.ab-ticks');if(ticks){ticks.innerHTML='';for(const [r,t] of items){if(t>state.maxT)continue;const s=document.createElement('span');s.className='ab-tick';s.style.left=(t/state.maxT*100)+'%';s.textContent='▲'+(r==='1'?' vision':+r>=3&&+r<=7?' touch':+r>=9?' words':'');ticks.appendChild(s)}}
  }
  const fmt=t=>Math.floor(t)+':'+String(Math.floor((t%1)*60)).padStart(2,'0');

  /* labels */
  const LABELS=[
    {k:1,t:'V1 · primary visual cortex',m:1},{k:'pole',t:'Occipital pole (central vision)',m:1},{k:'cal',t:'Calcarine sulcus',m:1},
    {k:6,t:'Hand area',m:0},{k:7,t:'Face area',m:0},{k:'cs',t:'Central sulcus',m:0},{k:9,t:'Language (Wernicke)',m:0},{k:10,t:'Language (Broca)',m:0},{k:'syl',t:'Lateral (Sylvian) fissure',m:0}];
  const anchorOf=k=>{const B=activeData();if(!B)return null;const i=B.anchorIdx[k];if(i===undefined)return null;const f=state.inflate,a=B.pos,b=B.infl;return [a[i*3]+(b[i*3]-a[i*3])*f,a[i*3+1]+(b[i*3+1]-a[i*3+1])*f,a[i*3+2]+(b[i*3+2]-a[i*3+2])*f]};
  const labEls=LABELS.map(L=>{const d=document.createElement('span');d.className='ab-lab';d.textContent=L.t;labelsEl.appendChild(d);return d});
  const rxLab=document.createElement('span');rxLab.className='ab-lab ab-rxlab';rxLab.hidden=true;stage.appendChild(rxLab);
  function placeRx(){
    const X=rxNow();rxLab.hidden=true;if(!X||!HD)return;
    let p=null;const k=activeHemi()>0?'R':'L',S=PAIN[k],B=activeData();
    if(X.at==='wave'&&waves[0]&&waves[0].src!==undefined){const i=waves[0].src,f=state.inflate;p=[0,1,2].map(c=>B.pos[i*3+c]+(B.infl[i*3+c]-B.pos[i*3+c])*f)}
    else if(S&&state.pain){p=X.at==='gang'?S.G:X.at==='nuc'?S.N:S.branches[2].p}
    if(!p)return;
    vtmp.set(p[0],p[1],p[2]).project(camera);if(vtmp.z>1)return;
    rxLab.textContent=X.short+' acts here';rxLab.style.left=((vtmp.x+1)/2*stage.clientWidth)+'px';rxLab.style.top=((1-vtmp.y)/2*stage.clientHeight)+'px';rxLab.hidden=false;
  }
  const vtmp=new THREE.Vector3();
  function placeLabels(){
    labelsEl.hidden=!state.labels;if(!state.labels)return;
    const h=activeHemi(),W=stage.clientWidth,H=stage.clientHeight;
    LABELS.forEach((L,j)=>{const a=anchorOf(L.k),d=labEls[j];if(!a){d.hidden=true;return}
      vtmp.set(a[0],a[1],a[2]).project(camera);
      const on=onsets[L.k]!==undefined&&state.t>=onsets[L.k];
      const show=state.view==='inside'?L.m===1:state.view==='side'||state.view==='top'?L.m===0:true;
      d.hidden=vtmp.z>1||!show;d.style.left=((vtmp.x+1)/2*W)+'px';d.style.top=((1-vtmp.y)/2*H)+'px';d.classList.toggle('on',on||state.focus==L.k)});
  }

  /* field inset: plots what each V1 point's state means in your vision */
  const fc=q('.ab-field'),fx=fc.getContext('2d');
  function drawField(){
    const B=activeData();if(!B)return;const v1list=B.v1list, v1field=B.v1field;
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
      const r=Math.max(1.2,(E+A)/K*(B.real?0.85:1.2)*ppd);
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
    if(!cur.length&&state.t<painT.head&&state.t<painT.blocked){box.textContent=waves.length?'The wave is spreading, but through cortex you would not notice.':'—';return}
    const ul=document.createElement('ul');cur.filter(r=>r!=='11'&&(r!=='2'||cur.length===1)).forEach(r=>{const li=document.createElement('li');li.textContent=experience(r,activeHemi());if(r==='8')li.className='ab-warn';ul.appendChild(li)});
    if(state.t>=painT.head){const li=document.createElement('li');li.className='ab-warn';li.textContent=`Headache, often on the ${activeHemi()<0?'left':'right'} side`+(painT.mild?', likely milder':'');ul.appendChild(li)}
    const RX=rxNow();if(RX&&state.t>=painT.blocked){const li=document.createElement('li');li.textContent=`No headache: the ${RX.short.toLowerCase()} blocked the pain signal in this model`;ul.appendChild(li)}
    box.appendChild(ul);
  }

  /* camera views */
  let camGoal=null;
  const VIEWS={
    back:h=>[[h*115,70,-255],[h*30,0,-30]],
    inside:h=>[[-h*280,20,-45],[h*8,5,-35]],
    side:h=>[[h*265,30,-10],[h*20,0,-10]],
    top:h=>[[h*8,380,-10],[0,-10,15]],
  };
  function view(name){
    if(!VIEWS[name])name='back';state.view=name;const B=activeData();const h=B?B.xsign:1;const [p,t]=VIEWS[name](h);
    // the inflated surface is bigger and sits further from the midline: aim at it and step back
    const f=state.inflate, tt=new THREE.Vector3(t[0]+h*40*f,t[1],t[2]), pp=new THREE.Vector3(...p).sub(new THREE.Vector3(...t)).multiplyScalar(1+0.45*f).add(tt);
    if(!opts.externalCamera)camGoal={p:pp,t:tt};   // a host page that drives the camera itself turns this off
    el.querySelectorAll('.ab-views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===name?'true':'false'));
  }

  /* resize */
  function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  new ResizeObserver(resize).observe(stage);resize();

  /* loop */
  let last=performance.now(),raf=0,visible=true;
  const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting});io.observe(stage);
  const listeners=[], frameHooks=[];
  const pickRay=new THREE.Raycaster();
  function frame(now){
    raf=requestAnimationFrame(frame);
    const dt=Math.min(0.1,(now-last)/1000);last=now;
    if(state.playing){state.t+=dt*state.rate/60;if(state.t>=state.maxT){state.t=state.maxT;state.playing=false;syncPlay()}listeners.forEach(f=>f(state))}
    if(dirty)recompute();
    stepPhysics();
    for(const f of frameHooks)f(now,dt);
    if(!visible||!HR){if(HR===null&&visible)renderer.render(scene,camera);return}
    if(camGoal){camera.position.lerp(camGoal.p,0.08);controls.target.lerp(camGoal.t,0.08);if(camera.position.distanceTo(camGoal.p)<1)camGoal=null}
    controls.update();
    const h=activeHemi(), hm=h>0?HR:HL, other=h>0?HL:HR;
    const U=hm.material.uniforms, O=other.material.uniforms;
    U.uR1.value=waves[0]?Math.max(0,state.v*(state.t-waves[0].delay)):0;
    U.uR2.value=waves[1]?Math.max(0,state.v*(state.t-waves[1].delay)):0;
    U.uM1.value=waves[0]?waves[0].max:80;U.uM2.value=waves[1]?waves[1].max:80;
    O.uR1.value=O.uR2.value=0;
    U.uDim.value=O.uDim.value=state.dim;
    shared.uFlow.value=state.flow?1:0;shared.uV.value=state.v;
    shared.uTime.value=reduceNow()?0:now/1000;shared.uRegions.value=state.regions?1:0;shared.uFocus.value=state.focus||0;shared.uInfl.value=state.inflate;
    // in the inside view, hide the other hemisphere so the medial face shows
    other.visible=state.view!=='inside';
    path.visible=state.pathway;
    if(state.pathway&&!reduceNow())pulses.forEach(p=>{const u=((now/2600)+p.o)%1;p.s.position.copy(p.c.getPointAt(u))});
    renderer.render(scene,camera);
    placeLabels();placeRx();drawField();drawBody();drawNow();drawPain();drawChain();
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
    el.querySelectorAll('.ab-modelsel button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===state.model?'true':'false'));
    const ph=q('.ab-phys');if(ph){ph.hidden=state.model!=='physics';
      const ex=Math.round((0.80-state.beta)/0.14*100),br=Math.round(state.brake*100),ae=document.activeElement;
      if(ae!==q('.ab-ex')){q('.ab-ex').value=ex;q('.ab-exo').textContent=ex+'%'}
      if(ae!==q('.ab-br')){q('.ab-br').value=br;q('.ab-bro').textContent=br===0?'off':state.brake.toFixed(2)}
      const PRE={typical:[0.70,0.10],long:[0.69,0.05],fizzle:[0.76,0.10],lab:[0.70,0]};
      el.querySelectorAll('.ab-presets button').forEach(b=>{const p=PRE[b.dataset.p];b.setAttribute('aria-pressed',Math.abs(p[0]-state.beta)<1e-3&&Math.abs(p[1]-state.brake)<1e-3?'true':'false')})}
  }
  el.querySelectorAll('.ab-tog button').forEach(b=>b.addEventListener('click',()=>{state[b.dataset.t]=!state[b.dataset.t];if(b.dataset.t==='pathway'&&state.pathway)view('top');if(b.dataset.t==='pain'&&state.pain){view('side');const c=q('.ab-chain');if(c)c.open=true}syncUI()}));
  el.querySelectorAll('.ab-views button').forEach(b=>b.addEventListener('click',()=>view(b.dataset.v)));
  q('.ab-inflr').addEventListener('input',e=>{state.inflate=+e.target.value;view(state.view)});
  if(opts.controls){
    q('.ab-scn').addEventListener('change',e=>api.set({scenario:e.target.value}));
    el.querySelectorAll('.ab-modelsel button').forEach(b=>b.addEventListener('click',()=>{const X=rxNow();api.set(b.dataset.m==='physics'&&X&&X.wave?{model:'physics',rx:''}:{model:b.dataset.m})}));
    const PRE={typical:[0.70,0.10],long:[0.69,0.05],fizzle:[0.76,0.10],lab:[0.70,0]};
    el.querySelectorAll('.ab-presets button').forEach(b=>b.addEventListener('click',()=>{const [be,br]=PRE[b.dataset.p];api.set({beta:be,brake:br,model:'physics'})}));
    q('.ab-ex').addEventListener('change',e=>api.set({beta:0.80-(+e.target.value)/100*0.14}));   // 0..100 -> beta 0.80..0.66
    q('.ab-br').addEventListener('change',e=>api.set({brake:(+e.target.value)/100}));
    q('.ab-ex').addEventListener('input',e=>{q('.ab-exo').textContent=e.target.value+'%'});
    q('.ab-br').addEventListener('input',e=>{q('.ab-bro').textContent=e.target.value==='0'?'off':(+e.target.value/100).toFixed(2)});
  }
  el.querySelectorAll('.ab-rxg button').forEach(b=>b.addEventListener('click',()=>api.set({rx:b.dataset.rx})));
  const more=q('.ab-rxmore');if(more)more.addEventListener('click',()=>{const c=q('.ab-rxcard'),on=!c.classList.contains('more');c.classList.toggle('more',on);more.setAttribute('aria-expanded',on?'true':'false');more.textContent=on?'Less':'How it works'});
  el.querySelectorAll('.ab-rxwhen button').forEach(b=>b.addEventListener('click',()=>api.set({rxWhen:b.dataset.w})));
  if(opts.controls===true){
    q('.ab-play').addEventListener('click',()=>{if(state.t>=state.maxT)state.t=0;state.playing=!state.playing;syncPlay()});
    q('.ab-time').addEventListener('input',e=>{state.t=+e.target.value;state.playing=false;syncPlay()});
    el.querySelectorAll('.ab-sidesel button').forEach(b=>b.addEventListener('click',()=>api.set({side:+b.dataset.s})));
  }

  const api={
    state,SCENARIOS,REGION_NAMES,
    set(o){
      const KEY=()=>JSON.stringify([state.scenario,state.side,state.E0,state.th0,state.v,state.model,state.beta,state.brake,state.rx,state.rxWhen]);
      const before=KEY(), rxBefore=state.rx;
      Object.assign(state,o);
      if(o.rx!==undefined){if(!TREATMENTS[state.rx])state.rx='';const X=rxNow();
        if(X&&X.wave){state.model='ring';if(state.rx!==rxBefore&&state.view!=='back'&&state.view!=='inside')view('back')}
        if(X&&X.pain){state.pain=true;if(state.rx!==rxBefore)view('side');const c=q('.ab-chain');if(c)c.open=true}}
      // the physics model simulates the wave itself, so a treatment drawn as acting on the wave can't apply to it
      else if(state.model==='physics'&&rxNow()&&rxNow().wave)state.rx='';
      if(o.t!==undefined)state.t=clamp(+o.t,0,state.maxT);
      const after=KEY();
      if(before!==after){dirty=true;if(o.side!==undefined||o.scenario!==undefined)view(state.view)}
      if(o.inflate!==undefined){state.inflate=clamp(+o.inflate,0,1);const r=q('.ab-inflr');if(r)r.value=state.inflate;view(state.view)}
      syncUI();syncPlay();if(o.rx!==undefined||o.rxWhen!==undefined||o.model!==undefined)syncRx();
    },
    view, play(on){state.playing=on===undefined?!state.playing:!!on;syncPlay()},
    focus(k){state.focus=k||0},
    onTick(f){listeners.push(f)},
    onFrame(f){frameHooks.push(f)},          // called every frame before rendering, for host pages that add objects or drive the camera
    three:{scene,camera,controls,renderer,stage},
    painTimes:()=>Object.assign({},painT),                     // minutes: lining nerves on, headache, or blocked
    waveMax:()=>waves[0]&&isFinite(waves[0].max)?waves[0].max:0, // how far the first wave travels before it stops (mm)
    anchorPos:k=>anchorOf(k),                                   // e.g. 'cal' (calcarine sulcus, V1) on the active hemisphere
    // what is under a screen point (normalised device coords): brain area, and for V1 the spot in your vision it handles
    pick(nx,ny){
      if(!HD)return null;pickRay.setFromCamera(new THREE.Vector2(nx,ny),camera);
      const hits=pickRay.intersectObjects([HR,HL].filter(m=>m.visible),false);if(!hits.length)return null;
      const h=hits[0],isR=h.object===HR,B=isR?HD.R:HD.L,f=h.face;let best=f.a,bd=1e18;
      for(const i of [f.a,f.b,f.c]){const d=(B.pos[i*3]-h.point.x)**2+(B.pos[i*3+1]-h.point.y)**2+(B.pos[i*3+2]-h.point.z)**2;if(d<bd){bd=d;best=i}}
      const reg=Math.round(B.region[best]);let field=null;
      if(reg===1&&isFinite(B.uu[best])){const xy=v1ToField(B.uu[best],B.vv[best]);field={dx:(isR?-1:1)*xy[0],dy:xy[1]}}
      const at=h.object.geometry.attributes,w=waves[0];let arrive=null;
      if(w&&at.aA1.array[best]>0.5&&at.aD1.array[best]<=w.max)arrive=(w.delay||0)+at.aD1.array[best]/state.v;
      return {i:best,region:reg,name:REGION_NAMES[reg]||null,field,arrive,point:[h.point.x,h.point.y,h.point.z],hemi:isR?'right':'left'};
    },
    // the V1 point that handles a spot in your vision (dx: degrees right of centre, dy: degrees up)
    v1Point(dx,dy){
      if(!HD)return null;const B=dx>=0?HD.L:HD.R,E=Math.max(0.05,Math.hypot(dx,dy)),th=Math.atan2(dy,Math.abs(dx))*180/Math.PI,uv=fieldToV1(E,th),i=v1Vertex(B,uv[0],uv[1]),f=state.inflate;
      return {pos:[0,1,2].map(c=>B.pos[i*3+c]+(B.infl[i*3+c]-B.pos[i*3+c])*f),hemi:dx>=0?'left':'right',mmFromPole:uv[0]};
    },
    painAnchors(){const S=PAIN[activeHemi()>0?'R':'L'];return S?{G:S.G,N:S.N,T:S.T,branch:S.branches[2].p}:null},
    onsets:()=>Object.assign({},onsets),
    describe(){
      const h=activeHemi();
      const lines=[`Scenario: ${SCENARIOS[state.scenario].label} (${SCENARIOS[state.scenario].conf}).`,`Time: ${fmt(state.t)} minutes into the aura. Wave speed ${state.v} mm/min.`,`Wave is in the ${h<0?'left':'right'} hemisphere, so symptoms are on the ${h<0?'right':'left'} side.`,`View: ${state.view}. Labels ${state.labels?'on':'off'}, visual pathway ${state.pathway?'shown':'hidden'}, blood flow ${state.flow?'shown':'hidden'}, pain pathway ${state.pain?'shown':'hidden'}, surface ${state.inflate>0.5?'inflated':'folded'}.`,`Wave model: ${state.model==='physics'?`reaction-diffusion physics (excitability ${Math.round((0.80-state.beta)/0.14*100)}%, brake ${state.brake.toFixed(2)})${physInfo?`, this run covered ${physInfo.area.toFixed(0)} cm² and lasted ~${Math.round(physInfo.minutes)} min`:''}`:'simple expanding ring with a chosen route'}.`,`Anatomy: ${HD&&HD.R.real?'real FreeSurfer fsaverage brain with histology-based area labels':'generated schematic brain'}.`];
      const on=Object.entries(onsets).sort((a,b)=>a[1]-b[1]).map(([r,t])=>`${REGION_NAMES[r]} reached at ${fmt(t)}${state.t>=t?' (already)':''}`);
      if(on.length)lines.push('Predicted symptom onsets: '+on.join('; ')+'.');
      const X=rxNow();if(X)lines.push(`Treatment shown: ${X.name}${X.timing?` (taken ${state.rxWhen==='aura'?'during the aura':'when the headache starts'})`:''}. ${rxOutcome()}`);
      if(isFinite(painT.head))lines.push(`Pain pathway (animal timing, ${state.painDelay} min delay): lining nerves switch on at ${fmt(painT.nerve)}, headache predicted at ${fmt(painT.head)}, often on the same side as the wave (many people get it on both sides or the other side).`);
      return lines.join('\n');
    },
    ready:()=>!!HD,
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
${brain&&useTools?`You can drive the 3D brain model on the page with tools (set_scenario, set_time, set_view, highlight_area, set_physics, inflate, toggle, set_treatment). Use them when showing would help, then explain what is now on screen. Scenario ids: ${Object.keys(brain.SCENARIOS).join(', ')}. Area ids: 1 V1, 2 V2, 3 leg, 4 trunk, 5 arm, 6 hand, 7 face, 8 motor strip, 9 Wernicke, 10 Broca, 11 MT (motion), 20 whole touch strip, 0 none. Views: back, inside, side, top. Treatment ids for set_treatment: ${Object.entries(TREATMENTS).map(([k,x])=>k+' ('+x.short+')').join(', ')}, none. When asked where or how a treatment works, show it with set_treatment, and remind the learner that choosing treatment is for them and their doctor.`:''}
Facts from the learner's study guide (trust these over memory):
${o.facts}
${brain?'Current state of the 3D brain model:\n'+brain.describe():''}`;
  const tools=brain?[
    {name:'set_scenario',description:'Switch the 3D brain to a scenario. Returns the new predicted symptom timeline.',inputSchema:{type:'object',properties:{id:{type:'string',enum:Object.keys(brain.SCENARIOS)},aura_side:{type:'string',enum:['left','right'],description:'Side of vision the aura is on'}},required:['id']},execute:i=>{const p={scenario:String(i.id)};if(i.aura_side)p.side=i.aura_side==='left'?-1:1;brain.set(p);act('scenario → '+brain.SCENARIOS[p.scenario]?.label);return brain.describe()}},
    {name:'set_time',description:'Move the aura clock to a minute (0-45) and optionally play it. Returns the model state.',inputSchema:{type:'object',properties:{minutes:{type:'number'},play:{type:'boolean'}},required:['minutes']},execute:i=>{brain.set({t:Number(i.minutes)});if(i.play)brain.play(true);act('time → '+Number(i.minutes).toFixed(1)+' min');return brain.describe()}},
    {name:'set_view',description:'Point the camera: back, inside (medial face, where V1 is), side, or top.',inputSchema:{type:'object',properties:{view:{type:'string',enum:['back','inside','side','top']}},required:['view']},execute:i=>{brain.view(String(i.view));act('view → '+i.view);return 'ok'}},
    {name:'highlight_area',description:'Make one brain area pulse so the learner can find it. Use 0 to clear.',inputSchema:{type:'object',properties:{area:{type:'number'}},required:['area']},execute:i=>{brain.focus(Number(i.area));act('highlight → '+(brain.REGION_NAMES[i.area]||'none'));return 'ok'}},
    {name:'set_physics',description:'Switch to the reaction-diffusion wave model and set it. excitability 0-100 (how easily cortex tips over; ~70 is the model default, not a measured value), brake 0-0.4 (global feedback; 0.10 is the default, 0 = rodent-style CSD that engulfs the hemisphere). Use model "ring" to go back to the simple model. Returns the model state once the run finishes or starts.',inputSchema:{type:'object',properties:{model:{type:'string',enum:['physics','ring']},excitability:{type:'number'},brake:{type:'number'}},required:['model']},execute:i=>{const p={model:String(i.model)};if(i.excitability!==undefined)p.beta=0.80-clamp(Number(i.excitability),0,100)/100*0.14;if(i.brake!==undefined)p.brake=clamp(Number(i.brake),0,0.4);brain.set(p);act('wave model → '+p.model);return brain.describe()}},
    {name:'inflate',description:'Inflate the brain surface like a balloon (1) so the folds open up and V1 inside the calcarine sulcus becomes visible, or fold it back (0).',inputSchema:{type:'object',properties:{amount:{type:'number'}},required:['amount']},execute:i=>{brain.set({inflate:Number(i.amount)});act('inflate → '+Number(i.amount));return 'ok'}},
    {name:'set_treatment',description:'Show where a treatment acts: highlights its step in the wave-to-headache chain and shows its effect in 3D (preventives make the wave fizzle, the TMS device stops it, NSAIDs dim the lining nerves, CGRP antibodies block about half of them, triptans/gepants/lasmiditan block the relay). Use "none" to clear. Returns the model state with the outcome.',inputSchema:{type:'object',properties:{id:{type:'string',enum:['none',...Object.keys(TREATMENTS)],description:Object.entries(TREATMENTS).map(([k,x])=>k+' = '+x.name).join('; ')},when:{type:'string',enum:['aura','onset'],description:'Triptans only: taken during the aura or when the headache starts'}},required:['id']},execute:i=>{const p={rx:i.id==='none'?'':String(i.id)};if(i.when)p.rxWhen=String(i.when);brain.set(p);act('treatment → '+(TREATMENTS[p.rx]?TREATMENTS[p.rx].short:'none'));return brain.describe()}},
    {name:'toggle',description:'Show or hide labels, coloured areas, the visual pathway from eyes to cortex, the blood-flow layer (brief rise then ~25% drop behind the wave), or the pain pathway (trigeminal nerves in the brain lining, ganglion, brainstem, thalamus).',inputSchema:{type:'object',properties:{what:{type:'string',enum:['labels','regions','pathway','flow','pain']},on:{type:'boolean'}},required:['what','on']},execute:i=>{const k=String(i.what);brain.state[k]=!!i.on;brain.set({});act(k+' '+(i.on?'on':'off'));return 'ok'}},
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

window.AuraBrain={create,tutor,SCENARIOS,TREATMENTS,_v1ToField:v1ToField,_fieldToV1:fieldToV1};
})();
