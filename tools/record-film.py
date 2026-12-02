#!/usr/bin/env python3
"""Record the Journey's narrated film as a video, frame by frame.

A hidden browser plays journey.html's film mode on a virtual clock: time only moves when this
script says so, so every frame is rendered fully (no dropped frames, however slow the machine).
The recorded narration (audio/film-NN.mp3) is replaced by a stand-in that "plays" for each clip's
real length on the same clock; the moment each clip starts is logged, and ffmpeg lays the real
clips back in at exactly those moments.

Needs: python3 -m pip install playwright && python3 -m playwright install chromium; ffmpeg.
A local server for the built site must be running (python3 -m http.server 8790 --bind 127.0.0.1).

Usage:  python3 tools/record-film.py [--fps 30] [--out exports/raw]
Writes <out>/frames/*.jpg, <out>/clips.json and <out>/film-raw.mp4 (with narration).
"""
import argparse, json, os, shutil, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def dur(path):
    return float(subprocess.check_output(['ffprobe', '-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]).decode())

CLOCK = r'''
(() => {
  let vt = 0, tid = 1, rafs = [];
  const timers = [], D0 = Date.now();
  performance.now = () => vt;
  Date.now = () => D0 + vt;
  window.setTimeout = (fn, ms = 0, ...a) => { const id = tid++; if (typeof fn === 'function') timers.push({id, t: vt + Math.max(0, +ms || 0), fn, a}); return id; };
  window.clearTimeout = id => { for (let i = timers.length - 1; i >= 0; i--) if (timers[i].id === id) timers.splice(i, 1); };
  window.setInterval = (fn, ms, ...a) => { const id = tid++; const arm = () => timers.push({id, t: vt + Math.max(1, +ms || 1), fn: () => { arm(); fn(...a); }, a: []}); arm(); return id; };
  window.clearInterval = window.clearTimeout;
  window.requestAnimationFrame = fn => { rafs.push(fn); return rafs.length; };
  window.cancelAnimationFrame = () => {};
  window.__step = dt => {
    const end = vt + dt;
    for (;;) {
      timers.sort((x, y) => x.t - y.t);
      if (!timers.length || timers[0].t > end) break;
      const x = timers.shift(); vt = Math.max(vt, x.t);
      try { x.fn(...x.a); } catch (e) { console.error(e); }
    }
    vt = end;
    const r = rafs; rafs = [];
    r.forEach(f => { try { f(vt); } catch (e) { console.error(e); } });
    return vt;
  };
  // the narration: a stand-in element that "plays" each clip for its real length on this clock
  const DUR = __DUR__;
  window.__clips = [];
  class FakeAudio {
    constructor() { this.paused = true; this.currentTime = 0; this.preload = ''; this._t = 0; this.onended = null; this.onerror = null; }
    set src(v) { this._src = v; this.currentTime = 0; this.paused = true; clearTimeout(this._t); }
    get src() { return this._src; }
    play() {
      const m = /film-(\d+)\.mp3/.exec(this._src || ''); const n = m ? +m[1] : 0;
      window.__clips.push({n, t: performance.now()});
      this.paused = false; this.currentTime = 0.01; clearTimeout(this._t);
      this._t = setTimeout(() => { this.paused = true; this.onended && this.onended(); }, (DUR[n] || 5) * 1000);
      return Promise.resolve();
    }
    pause() { this.paused = true; clearTimeout(this._t); }
    addEventListener() {}
    removeEventListener() {}
  }
  window.Audio = FakeAudio;
})();
'''

OPENING = "This is a migraine aura, as it might look to you. Keep looking at the red cross. First, a few letters beside the word you're reading start to go missing."
OPENING_AUDIO = os.path.join(ROOT, 'audio', 'video', 'film-01-video.mp3')   # the same voice reading OPENING

SOCIAL_CSS = '''
.fctl{display:none!important}
.tl{visibility:hidden!important}
header.top .tools{display:none!important}
header.top{transform:translateY(44px)}
.film{bottom:170px!important;left:16px!important;right:64px!important;transform:none!important;width:auto!important}
.film .ftext{font-size:1.05rem!important;line-height:1.42!important}
'''

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--fps', type=int, default=30)
    ap.add_argument('--out', default=os.path.join(ROOT, 'exports', 'raw'))
    ap.add_argument('--url', default='http://127.0.0.1:8790/docs/journey.html')
    ap.add_argument('--max', type=float, default=240, help='safety limit in seconds')
    a = ap.parse_args()
    frames = os.path.join(a.out, 'frames')
    shutil.rmtree(frames, ignore_errors=True); os.makedirs(frames)
    clip = lambda i: OPENING_AUDIO if i == 1 else os.path.join(ROOT, 'audio', 'film-%02d.mp3' % i)
    durs = {i: dur(clip(i)) for i in range(1, 10)}
    dt = 1000 / a.fps
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        ctx = b.new_context(viewport={'width': 432, 'height': 768}, device_scale_factor=2.5, is_mobile=True, has_touch=True)
        # "Whole aura" size: a viewer's screen isn't calibrated, and at true size the arc leaves a phone-shaped frame early
        ctx.add_init_script("try{localStorage.setItem('oa-seen','1');localStorage.setItem('oa-journey-prefs',JSON.stringify({size:'fit'}));localStorage.removeItem('oa-predict')}catch(e){}")
        ctx.add_init_script(CLOCK.replace('__DUR__', json.dumps(durs)))
        pg = ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and print('page error:', m.text, file=sys.stderr))
        pg.goto(a.url, wait_until='networkidle')
        pg.evaluate('document.fonts.ready.then(()=>1)')
        # let the brain load and the splash go
        for _ in range(2000):
            pg.evaluate(f'__step({dt})')
            if pg.evaluate("!document.getElementById('splash')"): break
        for _ in range(int(a.fps * 0.5)): pg.evaluate(f'__step({dt})')
        # for social video: no player buttons, and the caption and title kept clear of the zones
        # that TikTok, Reels and Shorts cover with their own controls (top, bottom ~20%, right edge)
        pg.add_style_tag(content=SOCIAL_CSS)
        pg.evaluate('''(t)=>{const el=document.getElementById('fText');new MutationObserver(()=>{if(el.textContent.startsWith('This is a migraine aura, drawn'))el.textContent=t}).observe(el,{childList:true,characterData:true,subtree:true})}''', OPENING)
        t0 = pg.evaluate('performance.now()')
        pg.evaluate("document.getElementById('watchBtn').click()")
        n = 0; started = False
        while n < a.max * a.fps:
            pg.evaluate(f'__step({dt})')
            pg.screenshot(path=os.path.join(frames, '%05d.jpg' % n), type='jpeg', quality=92)
            n += 1
            filming = pg.evaluate("document.body.classList.contains('filming')")
            started = started or filming
            if started and not filming: break
            if n % (a.fps * 10) == 0: print('recorded', n // a.fps, 's', flush=True)
        clips = [{'n': c['n'], 't': (c['t'] - t0) / 1000} for c in pg.evaluate('__clips')]
        b.close()
    total = n / a.fps
    json.dump({'fps': a.fps, 'frames': n, 'seconds': total, 'clips': clips}, open(os.path.join(a.out, 'clips.json'), 'w'), indent=1)
    # narration laid back in at the logged moments
    ins, filt = [], []
    for k, c in enumerate(clips):
        ins += ['-i', clip(c['n'])]
        ms = max(0, round(c['t'] * 1000))
        filt.append(f'[{k + 1}:a]adelay={ms}|{ms}[a{k}]')
    mix = ''.join(f'[a{k}]' for k in range(len(clips))) + f'amix=inputs={len(clips)}:normalize=0,apad=whole_dur={total:.3f}[aud]'
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-framerate', str(a.fps), '-i', os.path.join(frames, '%05d.jpg')] + ins +
        ['-filter_complex', ';'.join(filt) + ';' + mix, '-map', '0:v', '-map', '[aud]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18',
         '-c:a', 'aac', '-b:a', '192k', '-t', f'{total:.3f}', os.path.join(a.out, 'film-raw.mp4')])
    print('done:', n, 'frames,', round(total, 1), 's;', len(clips), 'clips')

if __name__ == '__main__':
    main()
