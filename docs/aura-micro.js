/* Aura Micro — the small-scale levels of Journey Through a Migraine, drawn on one canvas.
   m = 4: the cortex surface (about 5-6 mm across). Orientation columns, coloured by the edge angle
          each one prefers, with the wave front lighting them. One leading explanation for the
          zigzags (Richards 1971; Grüsser 1995; Dahlem 2004): the lit columns may be read as short bright
          lines that join into the zigzag. Strokes snap to one of two alternating angles, as real
          fortification lines meet at roughly 60-90 degrees.
          An illustration of a hypothesis; the map is generated, not a measured human map.
   m = 5: the tissue (well under 1 mm). Neurons fire in a burst as the front arrives, then fall
          silent while potassium and glutamate build up around them. Shown at real speed.
          Based on animal recordings.
   m = 6: the brain's lining (dura) above the same spot. Signals seep up; in rats, pain nerves there
          switch on about 15 minutes after the wave and release CGRP, which widens blood vessels.
   In between, the view zooms (4 -> 5) or pans up (5 -> 6), so there are no cuts.

   AuraMicro.create(canvas) -> {layout(cssW, cssH, dpr), render(now, m, ctx)}
     ctx: {t, v, waveMax, passT, nerveT, rx (treatment object or null), rxWhen, side} */
(function(){
'use strict';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const RMQ=matchMedia('(prefers-reduced-motion: reduce)');const reduceNow=()=>{const m=document.documentElement.dataset.motion;return m?m==='reduced':RMQ.matches};   // the page's Motion setting wins over the system setting
const GOLD='243,196,106',HOT='255,230,176',CYAN='111,211,230',VIOLET='184,160,255',CORAL='255,116,130',RX='143,180,255';
function rng(seed){return ()=>((seed=(seed*16807)%2147483647)/2147483647)}

/* orientation map: a sum of plane waves (the standard way to make pinwheel maps).
   Column spacing about 1.5 mm, as measured in human V1 with 7T fMRI (Yacoub 2008: 1.4-1.8 mm). */
const NW=10,LAM=1.5,WAVES=(()=>{const r=rng(91);const w=[];for(let j=0;j<NW;j++){const a=Math.PI*j/NW+(r()-.5)*.25,k=2*Math.PI/LAM*(0.9+0.2*r());w.push([k*Math.cos(a),k*Math.sin(a),r()*Math.PI*2])}return w})();
function ori(X,Y){let re=0,im=0;for(const [kx,ky,p] of WAVES){const ph=kx*X+ky*Y+p;re+=Math.cos(ph);im+=Math.sin(ph)}return [0.5*Math.atan2(im,re),Math.hypot(re,im)/NW]}
// a cyclic, muted palette for the edge angle (0-180 degrees)
function hue(o){const h=((o/Math.PI)+0.5)*360;return h}
function hsl2rgb(h,s,l){h/=360;const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return [f(0)*255,f(8)*255,f(4)*255]}

function create(cv){
  const g=cv.getContext('2d');
  const low=document.createElement('canvas'),lg=low.getContext('2d');
  let W=2,H=2,dpr=1,img=null,GW=160,GH=90;
  // a repeating tile of tissue (1.2 mm wide) so the view can follow the wave forever
  const TILE=1.2,cells=[],ions=[],astro=[];
  (function(){const r=rng(17);
    for(let i=0;i<30;i++)cells.push({x:r()*TILE,y:0.08+r()*0.9,s:0.8+r()*0.5,a:(r()-.5)*.25});
    for(let i=0;i<9;i++)astro.push({x:r()*TILE,y:0.05+r()*0.95,s:0.7+r()*0.6});
    for(let i=0;i<900;i++)ions.push({x:r()*TILE,y:-0.02+r()*1.05,k:r(),ph:r()*6.28,kind:r()<0.62?0:1});
  })();
  const fibres=[];(function(){const r=rng(5);for(let i=0;i<6;i++){const y=-0.6+r()*0.2;const pts=[];let x=-0.2;while(x<TILE+0.4){pts.push([x,y+Math.sin(x*7+i)*0.02]);x+=0.05}fibres.push({pts,ends:[0.15+r()*0.3,0.55+r()*0.3,0.9+r()*0.2].map(e=>({x:e,len:0.08+r()*0.12})),half:i%2===0})}})();
  const lift=[];(function(){const r=rng(33);for(let i=0;i<260;i++)lift.push({x:r()*TILE,k:r(),ph:r()*6.28,kind:r()<0.4?0:r()<0.6?1:2})})();

  function layout(cssW,cssH,d){dpr=Math.min(d,1.5);W=Math.max(2,Math.round(cssW*dpr));H=Math.max(2,Math.round(cssH*dpr));cv.width=W;cv.height=H;cv.style.width=cssW+'px';cv.style.height=cssH+'px';
    GW=Math.round(clamp(cssW/5,90,200));GH=Math.max(10,Math.round(GW*H/W));low.width=GW;low.height=GH;img=lg.createImageData(GW,GH)}

  // where the front is, how alive it is, and which way it is going
  function front(ctx){
    const F=ctx.v*ctx.t, maxF=ctx.waveMax||0;
    if(ctx.t<0.02||maxF<=0)return {F:0,amp:0,started:false};
    if(F<=maxF)return {F,amp:1,started:true};
    const tEnd=maxF/ctx.v;return {F:maxF,amp:Math.exp(-(ctx.t-tEnd)/0.6),started:true,ended:true};
  }

  /* ---- level 4: the cortex surface ---- */
  function drawSurface(now,ctx,alpha,zoomIn){
    const fr=front(ctx), ppmm=Math.min(W,H)/(5.5/(1+zoomIn*5)), xF=W*0.56, cy=H*0.5;
    const toX=x=>fr.F+(x-xF)/ppmm, toY=y=>(y-cy)/ppmm;
    const d=img.data;
    for(let j=0;j<GH;j++){const y=(j+.5)/GH*H,Y=toY(y);
      for(let i=0;i<GW;i++){const x=(i+.5)/GW*W,X=toX(x),[o,mag]=ori(X,Y);
        const s=fr.started?fr.F-X:-1;     // mm behind the front
        const silent=fr.started&&s>0?sm(0,0.35,s)*(1-sm(12,27,s)):0;
        const lift=fr.started?Math.exp(-Math.pow((s+0.05)/0.18,2))*fr.amp:0;
        const [r,gg,b]=hsl2rgb(hue(o),0.32,0.09+0.13*Math.min(1,mag*1.6));
        const k=(j*GW+i)*4,dk=1-0.82*silent;
        d[k]=r*dk+lift*90;d[k+1]=gg*dk+lift*70;d[k+2]=b*dk+silent*16+lift*30;d[k+3]=255}}
    lg.putImageData(img,0,0);
    g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=true;g.drawImage(low,0,0,W,H);
    // the front: lit columns drawn as short bright strokes at each column's preferred angle
    if(fr.started&&fr.amp>0.02){
      const step=0.2*ppmm,len=0.42*ppmm,t=now/1000;
      g.lineCap='round';
      for(let y=-step;y<H+step;y+=step){
        const Y=toY(y),bend=Math.pow(Y/6,2)*ppmm*1.2,x=xF-bend,[o0]=ori(fr.F-bend/ppmm,Y);
        // the front runs roughly up the screen; zigzag lines sit about 38 degrees either side of it
        const A1=Math.PI/2+0.66,A2=Math.PI/2-0.66,dd=(a,b)=>{let d=Math.abs(a-b)%Math.PI;return Math.min(d,Math.PI-d)},o=dd(o0,A1)<dd(o0,A2)?A1:A2;
        const sh=reduceNow()?1:0.7+0.3*Math.sin(t*2*Math.PI*1.2+y*0.05);
        const dx=Math.cos(o)*len/2,dy=-Math.sin(o)*len/2;
        g.strokeStyle=`rgba(${GOLD},${0.35*fr.amp*sh})`;g.lineWidth=Math.max(5*dpr,0.14*ppmm);g.beginPath();g.moveTo(x-dx,y-dy);g.lineTo(x+dx,y+dy);g.stroke();
        g.strokeStyle=`rgba(${HOT},${0.95*fr.amp*sh})`;g.lineWidth=Math.max(2*dpr,0.05*ppmm);g.beginPath();g.moveTo(x-dx,y-dy);g.lineTo(x+dx,y+dy);g.stroke();
      }
    }
    // scale bar and legend
    scale(ppmm,1,'1 mm');
    if(W/dpr>700){const lx=70*dpr,ly=H*0.2+20*dpr,R=24*dpr;g.font=`${10*dpr}px "IBM Plex Mono", monospace`;g.fillStyle='rgba(197,202,228,.75)';g.textAlign='center';
      for(let a=0;a<12;a++){const o=-Math.PI/2+a*Math.PI/12,[r,gg,b]=hsl2rgb(hue(o),0.5,0.55);g.strokeStyle=`rgb(${r|0},${gg|0},${b|0})`;g.lineWidth=3*dpr;const c=Math.cos(o),s=Math.sin(o),ang=a*Math.PI/6;const px=lx+Math.cos(ang)*R,py=ly+Math.sin(ang)*R;g.beginPath();g.moveTo(px-c*7*dpr,py+s*7*dpr);g.lineTo(px+c*7*dpr,py-s*7*dpr);g.stroke()}
      g.fillText('colour = preferred',lx,ly+R+20*dpr);g.fillText('edge angle',lx,ly+R+33*dpr)}
    g.restore();
  }

  /* ---- levels 5-6: the tissue and the lining above it ---- */
  function drawTissue(now,ctx,alpha,pan,zoomIn){
    const fr=front(ctx), ppmm=Math.min(W,H)/(0.62*(1+(1-zoomIn)*4)*(1+0.75*ease(pan))), xF=W*0.55;
    // follow the wave in the tissue; stop at one spot when looking up at the lining
    const spotX=isFinite(ctx.passT)?ctx.v*ctx.passT:fr.F, ride=1-ease(pan), viewX=ride*fr.F+(1-ride)*spotX;
    const camY=0.32+(-0.43-0.32)*ease(pan), cy=H*0.5;
    const SX=X=>xF+(X-viewX)*ppmm, SY=Y=>cy+(Y-camY)*ppmm;
    const t=now/1000;
    g.save();g.globalAlpha=alpha;
    // backgrounds by depth: dura, CSF, cortex
    const yD0=SY(-0.64),yD1=SY(-0.38),yP=SY(0);
    g.fillStyle='#0c0d10';g.fillRect(0,0,W,H);
    const cg=g.createLinearGradient(0,yP,0,SY(1.1));cg.addColorStop(0,'#1a1730');cg.addColorStop(1,'#10111f');g.fillStyle=cg;g.fillRect(0,yP,W,Math.max(0,H-yP));
    g.fillStyle='#0b1424';g.fillRect(0,yD1,W,Math.max(0,yP-yD1));
    const dg=g.createLinearGradient(0,yD0,0,yD1);dg.addColorStop(0,'#2a2030');dg.addColorStop(1,'#3a2b38');g.fillStyle=dg;g.fillRect(0,yD0,W,Math.max(0,yD1-yD0));
    // dura fibres (texture), arachnoid strands, pia
    g.strokeStyle='rgba(255,210,220,.06)';g.lineWidth=1*dpr;
    for(let k=0;k<14;k++){const Y=-0.63+k*0.018;g.beginPath();for(let x=0;x<=W;x+=12*dpr){const X=viewX+(x-xF)/ppmm;const y=SY(Y+Math.sin(X*9+k)*0.006);x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
    g.strokeStyle='rgba(111,211,230,.08)';for(let k=0;k<10;k++){const X0=Math.floor(viewX/0.12)*0.12+(k-5)*0.12;const x=SX(X0+0.03*Math.sin(k));g.beginPath();g.moveTo(x,yD1);g.quadraticCurveTo(x+12*dpr,(yD1+yP)/2,x-6*dpr,yP);g.stroke()}
    g.strokeStyle='rgba(200,190,255,.35)';g.lineWidth=1.5*dpr;g.beginPath();g.moveTo(0,yP);g.lineTo(W,yP);g.stroke();
    const visX0=viewX-(xF)/ppmm-0.05,visX1=viewX+(W-xF)/ppmm+0.05;
    const tiles=(fn)=>{for(let k=Math.floor(visX0/TILE)-1;k<=Math.floor(visX1/TILE)+1;k++)fn(k*TILE)};
    // the silent zone behind the front
    if(fr.started){const xs=SX(fr.F);if(xs>0){const sg=g.createLinearGradient(xs,0,xs-0.12*ppmm,0);sg.addColorStop(0,'rgba(30,14,70,0)');sg.addColorStop(1,`rgba(30,14,70,${0.45*(fr.ended?fr.amp*0.5+0.5:1)})`);g.fillStyle=sg;g.fillRect(0,SY(0),Math.min(W,xs),H)}}
    // capillary
    g.strokeStyle='rgba(255,116,130,.18)';g.lineWidth=Math.max(2*dpr,0.008*ppmm);
    tiles(o=>{g.beginPath();for(let s=0;s<=1;s+=0.05){const X=o+0.4+s*0.6,Y=0.55+Math.sin(s*6+o)*0.08;const x=SX(X),y=SY(Y);s?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()});
    // astrocytes
    g.strokeStyle='rgba(111,211,230,.12)';g.lineWidth=1*dpr;
    tiles(o=>astro.forEach(a=>{const x=SX(o+a.x),y=SY(a.y);if(x<-40||x>W+40)return;const r=0.03*ppmm*a.s;for(let q=0;q<7;q++){const an=q*0.9;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(an)*r,y+Math.sin(an)*r);g.stroke()}}));
    // ions: potassium (cyan) and glutamate (gold), densest just behind the front
    const sAt=X=>fr.started?fr.F-X:-9;
    tiles(o=>ions.forEach(p=>{const X=o+p.x,s=sAt(X);const dens=p.kind===0?(s>-0.06?Math.exp(-Math.pow((s-0.12)/0.22,2))*0.9+(s>0.3?0.3:0):0):(s>-0.02?Math.exp(-Math.pow((s-0.12)/0.3,2)):0);
      if(p.k>dens*fr.amp*(p.kind?0.8:1)||p.y<0)return;const x=SX(X+0.006*Math.sin(t*0.8+p.ph)),y=SY(p.y+0.006*Math.cos(t*0.7+p.ph));if(x<0||x>W||y<0||y>H)return;
      g.fillStyle=p.kind===0?`rgba(${CYAN},.75)`:`rgba(${GOLD},.85)`;g.beginPath();g.arc(x,y,Math.max(1.3*dpr,(p.kind?0.0035:0.0045)*ppmm),0,7);g.fill()}));
    // neurons
    tiles(o=>cells.forEach(c=>{const X=o+c.x,x=SX(X),y=SY(c.y);if(x<-60||x>W+60||y<-80||y>H+80)return;
      const s=sAt(X),fire=fr.started?Math.exp(-Math.pow(s/0.035,2))*fr.amp:0,silent=fr.started&&s>0.03&&fr.F-X<fr.F+1?sm(0.03,0.08,s)*(fr.amp>0.02||fr.ended?1:0):0;
      const sz=0.016*ppmm*c.s*(1+0.1*silent);
      // dendrites
      g.strokeStyle=fire>0.05?`rgba(${HOT},${0.25+0.6*fire})`:silent>0.5?'rgba(150,130,220,.28)':'rgba(170,185,230,.22)';g.lineWidth=Math.max(1*dpr,0.002*ppmm);
      g.beginPath();g.moveTo(x,y-sz*0.6);g.lineTo(x+c.a*ppmm*0.05,SY(Math.max(0.01,c.y-0.35)));g.stroke();
      g.beginPath();g.moveTo(x-sz*0.5,y+sz*0.4);g.lineTo(x-sz*2.2,y+sz*1.8);g.moveTo(x+sz*0.5,y+sz*0.4);g.lineTo(x+sz*2.2,y+sz*1.6);g.stroke();
      // body
      g.beginPath();g.moveTo(x,y-sz);g.lineTo(x+sz*0.8,y+sz*0.6);g.lineTo(x-sz*0.8,y+sz*0.6);g.closePath();
      if(fire>0.05){const fl=reduceNow()?1:0.75+0.25*Math.sin(t*20+c.x*40);g.fillStyle=`rgba(${HOT},${0.95*fire*fl})`;g.shadowColor=`rgba(${GOLD},.9)`;g.shadowBlur=14*dpr*fire}
      else if(silent>0.05){g.fillStyle=`rgba(90,70,170,${0.55*silent})`;g.shadowBlur=0}
      else{g.fillStyle='rgba(120,135,190,.45)';g.shadowBlur=0}
      g.fill();g.shadowBlur=0;
    }));
    // signals seeping up toward the lining, and the pain nerves there
    const passT=ctx.passT,nerveT=ctx.nerveT,X=ctx.rx;
    const dim=X&&X.pain==='dim'?0.45:1;
    if(isFinite(passT)&&ctx.t>passT){
      const u=clamp((ctx.t-passT)/15,0,1);
      tiles(o=>lift.forEach(p=>{const kind=p.kind,h=(p.k*0.55)*u+0.01*Math.sin(t+p.ph);if(p.k>u*1.3)return;
        if(kind===2&&dim<1&&p.k>0.5)return;
        const xx=SX(o+p.x+0.01*Math.sin(t*0.5+p.ph)),yy=SY(-h);if(xx<0||xx>W)return;
        g.fillStyle=kind===0?`rgba(${CYAN},.6)`:kind===1?`rgba(${GOLD},.6)`:`rgba(${CORAL},.55)`;g.beginPath();g.arc(xx,yy,Math.max(1.4*dpr,0.004*ppmm),0,7);g.fill()}));
    }
    // meningeal artery, widened by CGRP once the nerves fire
    const on=isFinite(nerveT)&&ctx.t>=nerveT,onU=on?sm(nerveT,nerveT+2,ctx.t):0;
    const cgrpAb=X&&X.pain==='half',gep=X&&X.short==='Gepant',trip=X&&X.short==='Triptan'&&ctx.rxWhen!=='aura';
    const widen=1+0.18*onU*(gep||cgrpAb?0.35:trip?0.5:1);
    const yA=SY(-0.5),rA=0.022*ppmm*widen;
    const ag=g.createLinearGradient(0,yA-rA,0,yA+rA);ag.addColorStop(0,'rgba(120,30,50,.9)');ag.addColorStop(.5,'rgba(220,70,90,.9)');ag.addColorStop(1,'rgba(120,30,50,.9)');
    g.fillStyle=ag;g.fillRect(0,yA-rA,W,rA*2);
    fibres.forEach((f,fi)=>{
      const quiet=cgrpAb&&f.half, lit=on&&!quiet?onU*dim:0;
      g.strokeStyle=lit>0.05?`rgba(${CORAL},${0.3+0.5*lit})`:quiet&&on?`rgba(${RX},.45)`:'rgba(255,150,160,.18)';g.lineWidth=Math.max(1.2*dpr,0.0028*ppmm);
      g.beginPath();f.pts.forEach((pt,i)=>{const x=SX(Math.floor(viewX/TILE)*TILE+pt[0]),y=SY(pt[1]);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
      const base=Math.floor(viewX/TILE)*TILE;
      f.ends.forEach(e=>{const x=SX(base+e.x),y0=SY(f.pts[0][1]),y1=SY(f.pts[0][1]+e.len);g.beginPath();g.moveTo(x,y0);g.lineTo(x+6*dpr,y1);g.stroke();
        if(lit>0.05&&!(trip&&Math.sin(e.x*50)>0)){const n=gep?6:trip?3:6;for(let q=0;q<n;q++){const a=q*1.05+t*0.6,r=(0.012+0.02*((t*0.3+q*0.17)%1))*ppmm;g.fillStyle=gep?`rgba(${RX},.8)`:`rgba(${HOT},.85)`;g.beginPath();g.arc(x+6*dpr+Math.cos(a)*r,y1+Math.sin(a)*r,Math.max(1.3*dpr,0.003*ppmm),0,7);g.fill()}}});
      if(lit>0.05&&!reduceNow()){for(let q=0;q<3;q++){const u=((t*0.5+q/3+fi*0.13)%1),i=Math.floor(u*(f.pts.length-1)),pt=f.pts[i];g.fillStyle=`rgba(${HOT},${lit})`;g.beginPath();g.arc(SX(base+pt[0]),SY(pt[1]),Math.max(2*dpr,0.0045*ppmm),0,7);g.fill()}}
    });
    // labels
    g.font=`${11*dpr}px "IBM Plex Sans", system-ui, sans-serif`;g.textAlign='left';
    const lab=(txt,x,y,c)=>{if(y<20*dpr||y>H-20*dpr)return;g.fillStyle=c||'rgba(197,202,228,.7)';g.fillText(txt,x,y)};
    const lx=W*0.06+(W/dpr>640?0:0);
    const LX=W/dpr>640?W*0.36:16*dpr;
    lab('Dura · the brain\'s lining',LX,SY(-0.62)+14*dpr);
    lab('Artery',LX,yA-rA-6*dpr,'rgba(255,170,180,.85)');
    lab('Pain nerve fibres  →  to the trigeminal ganglion',LX,SY(-0.39)+4*dpr,'rgba(255,150,160,.85)');
    lab('Arachnoid',LX,SY(-0.36)+12*dpr);
    lab('Fluid space (CSF)',LX,SY(-0.2));
    lab('Cortex · neurons',LX,SY(0.06)+10*dpr);
    scale(ppmm,0.1,'0.1 mm');
    g.restore();
  }
  function scale(ppmm,mm,txt){const L=mm*ppmm,x=W*0.06,y=H-8.6*16*dpr;g.save();g.globalAlpha=1;g.strokeStyle='rgba(238,240,251,.7)';g.lineWidth=2*dpr;g.beginPath();g.moveTo(x,y);g.lineTo(x+L,y);g.stroke();g.fillStyle='rgba(238,240,251,.75)';g.font=`${10*dpr}px "IBM Plex Mono", monospace`;g.textAlign='left';g.fillText(txt,x,y-6*dpr);g.restore()}

  function render(now,m,ctx){
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
    if(m<5){
      const u=clamp(m-4,0,1);
      // zoom into one patch of columns, then hand over to the tissue
      drawSurface(now,ctx,1,ease(sm(0,0.9,u))*0.8);
      if(u>0.45){g.globalAlpha=1;drawTissue(now,ctx,sm(0.45,0.95,u),0,sm(0.45,1,u))}
    }else drawTissue(now,ctx,1,clamp(m-5,0,1),1);
    g.globalAlpha=1;
  }
  // what is under a tap (CSS pixels), using the same geometry as render
  function inspect(m,xc,yc,ctx){
    const x=xc*dpr,y=yc*dpr,fr=front(ctx),mm=v=>v<1?Math.round(v*1000)+' µm':v.toFixed(1)+' mm';
    if(m<4.5){
      const ppmm=Math.min(W,H)/5.5,xF=W*0.56,cy=H*0.5,X=fr.F+(x-xF)/ppmm,Y=(y-cy)/ppmm,[o]=ori(X,Y);
      let ang=Math.round(((o*180/Math.PI)+180)%180);
      const s=fr.started?fr.F-X:null;
      let state;
      if(!fr.started)state='The wave has not started yet.';
      else if(fr.amp<0.05&&s<0)state='The wave stopped before reaching it.';
      else if(s<-0.15)state=`The front is ${mm(-s)} away and reaches it in about ${Math.max(1,Math.round(-s/ctx.v*60))} seconds.`;
      else if(s<=0.15)state='The front is passing it right now: it is firing, and may be part of the zigzag you see.';
      else state=`The front passed it ${Math.max(1,Math.round(s/ctx.v*60))} seconds ago; it is now silent, part of the blind patch.`;
      return {kind:'column',title:`An orientation column · prefers ${ang}° edges`,text:`Neurons in this column respond best to edges tilted about ${ang}°. ${state} The map is generated to look like measured human maps, with columns about 1.5 mm apart.`,ctx:`orientation column preferring ${ang} degree edges; ${state}`};
    }
    const pan=clamp(m-5,0,1),ppmm=Math.min(W,H)/(0.62*(1+0.75*ease(pan))),xF=W*0.55,cy=H*0.5;
    const spotX=isFinite(ctx.passT)?ctx.v*ctx.passT:fr.F,ride=1-ease(pan),viewX=ride*fr.F+(1-ride)*spotX,camY=0.32+(-0.43-0.32)*ease(pan);
    const X=viewX+(x-xF)/ppmm,Y=camY+(y-cy)/ppmm;
    const on=isFinite(ctx.nerveT)&&ctx.t>=ctx.nerveT;
    if(Y<-0.64)return {kind:'skull',title:'Above the lining',text:'Beyond the dura is the inner surface of the skull. Nothing here is involved in the aura.',ctx:'the space above the dura, toward the skull'};
    if(Y<-0.38){
      if(Math.abs(Y+0.5)<0.03)return {kind:'artery',title:'A small artery in the dura',text:`Branches of the middle meningeal artery run in the dura. ${on?'CGRP released by nearby pain fibres is widening it now (in animal studies).':'In animal studies, CGRP released by pain fibres widens these vessels.'} Widening alone probably doesn't cause the pain; the nerve activity does.`,ctx:`meningeal artery in the dura; ${on?'currently widened by CGRP':'not yet widened'}`};
      for(const f of fibres){const k=Math.max(0,Math.min(f.pts.length-1,Math.round((((X%TILE)+TILE)%TILE+0.2)/0.05)));if(Math.abs(f.pts[k][1]-Y)<0.02)return {kind:'fibre',title:'A trigeminal pain fibre',text:`Branches of the trigeminal nerve run through the dura and carry pain signals to the trigeminal ganglion. ${on?'It is firing now and releasing CGRP.':isFinite(ctx.nerveT)?`In rats, fibres like this switched on about 15 minutes after the wave; here at about ${Math.floor(ctx.nerveT)} min.`:'No wave reached this spot, so it stays quiet.'}`,ctx:`trigeminal pain fibre in the dura; ${on?'firing and releasing CGRP':'quiet'}`}}
      return {kind:'dura',title:'The dura, the brain\'s outer lining',text:'A tough membrane under the skull, rich in pain-sensing nerve fibres and blood vessels. The brain itself has no pain sensors; headache pain is thought to start in coverings like this.',ctx:'dura mater, the outer brain lining'};
    }
    if(Y<-0.03)return {kind:'csf',title:'Arachnoid and fluid space',text:`A web-like membrane and the cerebrospinal fluid around the brain. ${isFinite(ctx.passT)&&ctx.t>ctx.passT?'Signals released by the wave (potassium, glutamate, inflammatory molecules) are thought to diffuse through here toward the dura, based on animal studies.':'After the wave passes beneath, signals are thought to diffuse through here.'}`,ctx:'arachnoid and CSF space between cortex and dura'};
    // cortex: nearest neuron in the repeating tile
    let best=null,bd=0.035;
    const k0=Math.floor(X/TILE);for(let k=k0-1;k<=k0+1;k++)for(const c of cells){const d=Math.hypot(k*TILE+c.x-X,c.y-Y);if(d<bd){bd=d;best={c,X:k*TILE+c.x}}}
    if(best){const s=fr.started?fr.F-best.X:-9;let st;
      if(!fr.started||s<-0.04)st=fr.started&&fr.ended?'The wave stopped before reaching it, so it is resting normally.':'It is resting, firing now and then as usual.';
      else if(s<=0.04)st='The front is here: it is firing in an intense burst.';
      else st=`The front passed ${Math.max(1,Math.round(s/ctx.v*60))} seconds ago. It is silent and slightly swollen, and will stay quiet for several minutes before recovering.`;
      return {kind:'neuron',title:'A pyramidal neuron',text:`The main signalling cells of the cortex. ${st} Based on animal recordings.`,ctx:`pyramidal neuron in visual cortex; ${st}`}}
    return {kind:'space',title:'The space between cells',text:`Cyan dots stand for potassium and gold for glutamate. During the wave, potassium outside the cells rises several-fold (to about 30-60 mM in animal studies) and glutamate floods out, which helps the wave spread to neighbouring cells. Shown far larger and sparser than real.`,ctx:'extracellular space with potassium and glutamate'};
  }
  return {layout,render,inspect};
}
window.AuraMicro={create};
})();
