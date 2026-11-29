#!/usr/bin/env python3
"""Draw the social share image (1200x630) for the website: graphite, one aura arc in the
signature yellow, the name and the promise. Uses Helvetica Neue and Menlo from macOS.
Output: share.png (copied into docs/ by build-site.py)."""
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=1200,630; S=2   # draw at 2x, then downsample for smooth lines
img=Image.new('RGB',(W*S,H*S),(18,20,23)); d=ImageDraw.Draw(img)
# soft vignette
glow=Image.new('L',(W*S,H*S),0); gd=ImageDraw.Draw(glow)
gd.ellipse((W*S*0.45,-H*S*0.4,W*S*1.35,H*S*1.4),fill=60); glow=glow.filter(ImageFilter.GaussianBlur(160))
img=Image.composite(Image.new('RGB',img.size,(31,35,41)),img,glow); d=ImageDraw.Draw(img)
# a fortification arc from the log map (k 17.3 mm, a 0.75 deg), as in the simulator
K,A,PHI=17.3,0.75,70*math.pi/180
f2c=lambda x,y:(K*math.log(math.hypot(x+A,y)),K*math.atan2(y,x+A))
def c2f(wr,wi):e=math.exp(wr/K);a=wi/K;return e*math.cos(a)-A,e*math.sin(a)
cx,cy,ppd=820*S,315*S,9.5*S
w0r,w0i=f2c(2.4,0.4)
for b,(r,alpha,width) in enumerate([(34,255,5),(31.4,110,3)]):
    n=int(2*PHI/(1.1/r));pts=[]
    for j in range(n+1):
        phi=-PHI+j*(2*PHI/n);rad=r+(0.95 if j%2 else -0.95)
        x,y=c2f(w0r+rad*math.cos(phi),w0i+rad*math.sin(phi))
        if x>0:pts.append((cx+x*ppd,cy-y*ppd))
    col=(240,194,75) if b==0 else (160,130,55)
    d.line(pts,fill=col,width=width*S,joint='curve')
# fixation cross
d.line((cx-12*S,cy,cx+12*S,cy),fill=(232,138,122),width=3*S);d.line((cx,cy-12*S,cx,cy+12*S),fill=(232,138,122),width=3*S)
# type
F=lambda size,idx=0:ImageFont.truetype('/System/Library/Fonts/HelveticaNeue.ttc',size*S,index=idx)
M=lambda size:ImageFont.truetype('/System/Library/Fonts/Menlo.ttc',size*S)
x0=72*S
d.text((x0,92*S),'OPEN AURA',font=M(20),fill=(143,139,131))
y=150*S
for line,col in [('Migraine aura,',(235,231,223)),('from the first',(160,156,148)),('shimmer to the',(160,156,148)),('headache',(160,156,148))]:
    d.text((x0,y),line,font=F(64,1),fill=col);y+=74*S
d.text((x0,y+30*S),'Journey  ·  Simulator  ·  Guide',font=M(20),fill=(157,180,204))
d.text((x0,H*S-70*S),'rhetoricalrhet.github.io/open-aura',font=M(18),fill=(143,139,131))
img=img.resize((W,H),Image.LANCZOS)
out=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'share.png')
img.save(out,optimize=True);print('wrote',out,os.path.getsize(out),'bytes')
