/* Aura Field — draws what a typical visual aura looks like in the visual field.
   The same model as the simulator's "What you see" view (copied from aura-simulator.html
   so the simulator stays untouched): a CSD wave moving at constant speed over V1, mapped
   into the visual field with Schwartz's log map, w = k·log(z + a), k = 17.3 mm, a = 0.75°
   (Horton & Hoyt 1991). Zigzags at the wave front, a blurred blind zone behind it.

   AuraField.create(canvas, st) -> {layout(W, H, dpr, ppd, crossX), render(now)}
     st: {t, v, side, E0, th0, scene:'dark'|'text'|'room', colored, grid}
     ppd: device pixels per degree of visual angle (true size comes from calibration)
     crossX: x of the fixation cross in device pixels */
(function(){
'use strict';
const K=17.3, A=0.75, PHI=70*Math.PI/180, LAMBDA=2.2, HZ=0.43*LAMBDA;
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
function f2c(x,y){const u=x+A;return [K*Math.log(Math.hypot(u,y)),K*Math.atan2(y,u)]}
function c2f(wr,wi){const e=Math.exp(wr/K),a=wi/K;return [e*Math.cos(a)-A,e*Math.sin(a)]}
const RMQ=matchMedia('(prefers-reduced-motion: reduce)');const reduceNow=()=>{const m=document.documentElement.dataset.motion;return m?m==='reduced':RMQ.matches};   // the page's Motion setting wins over the system setting
const PASSAGE="The first sign was small. Halfway through a sentence, a few letters just to the side of the word I was reading went missing, as if someone had rubbed them out. I looked straight at the gap and it moved with my eyes. A minute later the gap had a bright, flickering edge, and the edge began to curve and grow, drifting outward like a ripple on a pond. Inside it the page was smudged and hard to see. I closed my eyes and the shimmering arc was still there, so I knew it was not in the room but in my head. ";

function create(fc,st){
  const fx=fc.getContext('2d');
  const scene=document.createElement('canvas'), deg=document.createElement('canvas'), tmp=document.createElement('canvas'), mask=document.createElement('canvas');
  let W=2,H=2,dpr=1,ppd=1,cxp=1,cyp=1,MW=160,MH=100,maskData=null,sceneKey='';

  function layout(w,h,d,p,crossX){
    W=Math.max(2,Math.round(w));H=Math.max(2,Math.round(h));dpr=d;ppd=p;cxp=crossX;cyp=H/2;
    [fc,scene,deg,tmp].forEach(c=>{if(c.width!==W||c.height!==H){c.width=W;c.height=H}});
    MH=Math.max(10,Math.round(MW*H/W));mask.width=MW;mask.height=MH;
    maskData=mask.getContext('2d').createImageData(MW,MH);
    sceneKey='';
  }
  function drawScene(){
    const s=scene.getContext('2d');s.setTransform(1,0,0,1,0,0);s.filter='none';
    let wash;
    if(st.scene==='text'){
      s.fillStyle='#efede6';s.fillRect(0,0,W,H);
      // at true size, print is drawn at book size (about 0.45 deg letters, like 11-12 pt at reading distance); zoomed out, larger so it stays legible
      const fs=Math.max(11*dpr,(st.size==='true'?0.45:0.9)*ppd),lh=fs*1.55,m=W*0.05;
      s.font=fs+'px Georgia, "Times New Roman", serif';s.fillStyle='#262626';s.textBaseline='alphabetic';
      const words=PASSAGE.split(' ').filter(Boolean);let wi=0,y=m*0.6+fs;
      while(y<H-m*0.3){let line='';
        while(true){const w=words[wi%words.length];const test=line?line+' '+w:w;if(s.measureText(test).width>W-2*m&&line)break;line=test;wi++}
        s.fillText(line,m,y);y+=lh}
      wash='rgba(214,214,206,0.62)';
    }else if(st.scene==='room'){
      const g=s.createLinearGradient(0,0,0,H);g.addColorStop(0,'#cfd3d8');g.addColorStop(.68,'#bcc0c6');g.addColorStop(.68,'#8a6e55');g.addColorStop(1,'#6e5642');
      s.fillStyle=g;s.fillRect(0,0,W,H);
      const wx=W*.58,wy=H*.12,ww=W*.3,wh=H*.42,sky=s.createLinearGradient(0,wy,0,wy+wh);sky.addColorStop(0,'#7fb3e6');sky.addColorStop(1,'#d6ecff');
      s.fillStyle=sky;s.fillRect(wx,wy,ww,wh);s.strokeStyle='#f6f6f6';s.lineWidth=W*.008;s.strokeRect(wx,wy,ww,wh);
      s.beginPath();s.moveTo(wx+ww/2,wy);s.lineTo(wx+ww/2,wy+wh);s.moveTo(wx,wy+wh/2);s.lineTo(wx+ww,wy+wh/2);s.stroke();
      s.fillStyle='#3d4a6b';s.fillRect(W*.12,H*.16,W*.16,H*.2);s.fillStyle='#e0a84a';s.beginPath();s.arc(W*.2,H*.24,H*.05,0,7);s.fill();
      s.fillStyle='#9a8268';s.fillRect(W*.34,H*.2,W*.13,H*.48);
      s.fillStyle='#5a4535';s.fillRect(W*.05,H*.6,W*.36,H*.04);
      wash='rgba(180,180,182,0.5)';
    }else{
      // eyes closed: near-black with a faint grain, tinted toward the page's night blue
      s.fillStyle='#0b0c0e';s.fillRect(0,0,W,H);
      let seed=7;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
      for(let i=0;i<W*H/900;i++){s.fillStyle='rgba(200,196,188,'+(rnd()*0.05)+')';s.fillRect(rnd()*W,rnd()*H,dpr,dpr)}
      wash='rgba(60,62,84,0.35)';
    }
    const d=deg.getContext('2d');d.clearRect(0,0,W,H);
    if('filter' in d)d.filter='blur('+Math.max(6*dpr,1.4*ppd)+'px) saturate(0.4)';
    d.drawImage(scene,0,0);d.filter='none';d.fillStyle=wash;d.fillRect(0,0,W,H);
  }
  function render(now){
    const key=[W,H,ppd.toFixed(3),cxp,st.scene].join('|');if(key!==sceneKey){sceneKey=key;drawScene()}
    fx.setTransform(1,0,0,1,0,0);fx.drawImage(scene,0,0);
    const t0=st.th0*Math.PI/180,[w0r,w0i]=f2c(st.E0*Math.cos(t0),st.E0*Math.sin(t0)),r=st.v*st.t+0.3,dz=st.v*4,rz=st.v*5;
    // blind zone behind the front
    const data=maskData.data;let any=false;
    for(let j=0;j<MH;j++){const py=(j+.5)/MH*H,y=(cyp-py)/ppd;
      for(let i=0;i<MW;i++){const px=(i+.5)/MW*W,x=st.side*(px-cxp)/ppd;let a=0;
        if(x>0){const u=x+A,wr=K*Math.log(Math.hypot(u,y)),wi=K*Math.atan2(y,u),dr=wr-w0r,di=wi-w0i,s=r-Math.hypot(dr,di);
          if(s>0){const ang=1-smooth(.78,1.08,Math.abs(Math.atan2(di,dr))/PHI);a=(s<dz?smooth(0,1.6,s):1-smooth(dz,dz+rz,s))*ang*0.94}}
        const k=(j*MW+i)*4;data[k+3]=a*255|0;if(a>0.01)any=true}}
    if(any){
      mask.getContext('2d').putImageData(maskData,0,0);
      const t=tmp.getContext('2d');t.globalCompositeOperation='source-over';t.clearRect(0,0,W,H);t.drawImage(deg,0,0);
      t.globalCompositeOperation='destination-in';t.imageSmoothingEnabled=true;t.drawImage(mask,0,0,W,H);t.globalCompositeOperation='source-over';
      fx.drawImage(tmp,0,0);
    }
    const light=st.scene!=='dark';
    if(st.grid){
      fx.save();fx.strokeStyle=light?'rgba(30,40,90,.2)':'rgba(150,200,230,.14)';fx.fillStyle=light?'rgba(30,40,90,.55)':'rgba(160,210,235,.5)';
      fx.lineWidth=dpr;fx.font=(10*dpr)+'px "IBM Plex Mono", ui-monospace, monospace';fx.textAlign='center';
      [2,5,10,20,30,40,50,60,70].forEach(e=>{const R=e*ppd;if(R>Math.hypot(W,H)*1.2||R<10*dpr)return;fx.beginPath();fx.arc(cxp,cyp,R,0,Math.PI*2);fx.stroke();
        const lx=cxp+st.side*R;if(lx>8*dpr&&lx<W-8*dpr&&R>14*dpr)fx.fillText(e+'°',lx,cyp+14*dpr)});
      fx.setLineDash([6*dpr,6*dpr]);fx.strokeStyle=light?'rgba(180,40,30,.4)':'rgba(255,140,120,.35)';
      fx.beginPath();fx.moveTo(cxp,0);fx.lineTo(cxp,H);fx.stroke();fx.setLineDash([]);fx.restore();
    }
    // the front: a shimmering spot at onset, then an arc of zigzags (flicker slowed to 1.2 per second on purpose)
    const tsec=now/1000;
    if(r<2.4){
      const [x0,y0]=c2f(w0r,w0i),M0=K/(Math.hypot(x0,y0)+A),rd=Math.max(0.15,r/M0)*ppd;
      const px=cxp+st.side*x0*ppd,py=cyp-y0*ppd,sh=reduceNow()?1:0.6+0.4*Math.sin(tsec*2*Math.PI*1.2);
      const g=fx.createRadialGradient(px,py,0,px,py,rd*1.6+2*dpr);
      g.addColorStop(0,'rgba(255,255,255,'+(0.9*sh)+')');g.addColorStop(.5,st.colored?'rgba(255,200,90,'+(0.5*sh)+')':'rgba(255,236,200,'+(0.45*sh)+')');g.addColorStop(1,'rgba(255,255,255,0)');
      fx.fillStyle=g;fx.beginPath();fx.arc(px,py,rd*1.6+2*dpr,0,7);fx.fill();
    }
    const pal=[['#ff5446','#ffe36b'],['#55b2ff','#f2f2ff']];
    fx.lineCap='round';fx.lineJoin='round';
    for(let b=0;b<2;b++){
      const rb=r-b*LAMBDA*1.15;if(rb<2.4)continue;
      const dphi=(LAMBDA/2)/rb,n=Math.floor(2*PHI/dphi);let prev=null;
      for(let j=0;j<=n;j++){
        const phi=-PHI+j*dphi,rad=rb+(j%2?HZ:-HZ),[x,y]=c2f(w0r+rad*Math.cos(phi),w0i+rad*Math.sin(phi));
        if(x<=0.02){prev=null;continue}
        const px=cxp+st.side*x*ppd,py=cyp-y*ppd;
        if(prev&&!(Math.max(px,prev[0])<0||Math.min(px,prev[0])>W||Math.max(py,prev[1])<0||Math.min(py,prev[1])>H)){
          const E=Math.hypot(x,y),M=K/(E+A),lw=Math.max(1.1*dpr,(0.32/M)*ppd);
          const sh=reduceNow()?0.95:0.62+0.38*Math.sin(tsec*2*Math.PI*1.2+j*1.3+b*2),al=(1-smooth(.7,1,Math.abs(phi)/PHI))*(b?0.65:1)*sh;
          fx.globalAlpha=al*(light?0.55:0.35);fx.strokeStyle='#0b0b14';fx.lineWidth=lw*2.3;fx.beginPath();fx.moveTo(prev[0],prev[1]);fx.lineTo(px,py);fx.stroke();
          fx.globalAlpha=al;fx.strokeStyle=st.colored?pal[b][j%2]:(j%2?'#ffffff':'#ffefd0');fx.lineWidth=lw;fx.beginPath();fx.moveTo(prev[0],prev[1]);fx.lineTo(px,py);fx.stroke();
        }
        prev=[px,py];
      }
    }
    fx.globalAlpha=1;
    const c=7*dpr;fx.strokeStyle=light?'#c0392b':'#ff6b5a';fx.lineWidth=2*dpr;
    fx.beginPath();fx.moveTo(cxp-c,cyp);fx.lineTo(cxp+c,cyp);fx.moveTo(cxp,cyp-c);fx.lineTo(cxp,cyp+c);fx.stroke();
  }
  // how far the visible edge of the aura is from the centre of gaze, in degrees (for captions)
  function edgeDeg(){const t0=st.th0*Math.PI/180,[w0r,w0i]=f2c(st.E0*Math.cos(t0),st.E0*Math.sin(t0)),r=st.v*st.t+0.3;const [x,y]=c2f(w0r+r,w0i);return Math.hypot(x,y)}
  return {layout,render,edgeDeg};
}
window.AuraField={create};
})();
