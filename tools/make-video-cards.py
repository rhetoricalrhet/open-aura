#!/usr/bin/env python3
"""Render the social-video title overlay and end cards (1080x1920 PNG) in the site's own type and colours.

Usage:  python3 tools/make-video-cards.py [--out exports/cards]
"""
import argparse, os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap">'
BASE = '''<style>
*{box-sizing:border-box;margin:0}
html,body{width:432px;height:768px;font-family:"IBM Plex Sans","Helvetica Neue",sans-serif;-webkit-font-smoothing:antialiased}
.k{font-family:"IBM Plex Mono",Menlo,monospace;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#f0c24b}
</style>'''

TITLE = BASE + '''<style>
body{background:transparent}
.box{position:absolute;left:16px;right:16px;top:122px;padding:18px 20px 20px;border-radius:16px;background:rgba(15,17,19,.88);border:1px solid rgba(235,231,223,.16)}
h1{font-weight:500;font-size:29px;line-height:1.12;color:#ebe7df;margin-top:8px;letter-spacing:-.01em;text-wrap:balance}
h1 b{font-weight:500;color:#f7d98a}
</style><div class="box"><div class="k">Open Aura</div><h1>What your brain is doing during a <b>migraine aura</b></h1></div>'''

def end(head, sub):
    return BASE + '''<style>
body{background:#0f1113;color:#ebe7df;display:flex;flex-direction:column;justify-content:center;padding:0 34px 90px;gap:0}
.arc{width:74px;height:74px;margin-bottom:26px}
h1{font-weight:500;font-size:34px;line-height:1.1;letter-spacing:-.01em;margin:10px 0 14px;text-wrap:balance}
p{font-size:16px;line-height:1.5;color:#c3bfb6;max-width:22em}
.url{margin-top:26px;font-family:"IBM Plex Mono",Menlo,monospace;font-size:15.5px;color:#f7d98a;padding:12px 14px;border:1px solid rgba(240,194,75,.4);border-radius:12px;background:rgba(240,194,75,.08);align-self:flex-start}
.fine{margin-top:22px;font-size:12.5px;color:#8f8b83;line-height:1.5}
</style>
<svg class="arc" viewBox="0 0 64 64"><path d="M18 44a18 18 0 0 1 28-26" fill="none" stroke="#f0c24b" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#f7d98a"/></svg>
<div class="k">Open Aura</div><h1>''' + head + '''</h1><p>''' + sub + '''</p>
<div class="url">rhetoricalrhet.github.io/open-aura</div>
<p class="fine">Free and open source. Built on published research; every view says whether it's anatomy, a model or an illustration. A teaching model, not medical advice.</p>'''

# the full film's end: just the name and the address, no pitch
SIGN_OFF = BASE + '''<style>
body{background:#0f1113;color:#ebe7df;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding-bottom:80px}
svg{width:64px;height:64px}
.n{font-weight:500;font-size:30px;letter-spacing:-.01em}
.u{font-family:"IBM Plex Mono",Menlo,monospace;font-size:15px;color:#c3bfb6}
</style>
<svg viewBox="0 0 64 64"><path d="M18 44a18 18 0 0 1 28-26" fill="none" stroke="#f0c24b" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="32" r="4" fill="#f7d98a"/></svg>
<div class="n">Open Aura</div><div class="u">rhetoricalrhet.github.io/open-aura</div>'''

CARDS = {
    'end-sign-off.png': (SIGN_OFF, False),
    'title.png': (TITLE, True),
    'end-film.png': (end('Explore it yourself', 'See your own aura at its real size, zoom from your eyes to the pain relay, and see where each treatment acts.'), False),
    'end-teaser.png': (end('Watch the full journey', 'A two-minute narrated film, then explore it yourself: from the first shimmer to the headache, and where treatments act.'), False),
}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--out', default=os.path.join(ROOT, 'exports', 'cards')); a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 432, 'height': 768}, device_scale_factor=2.5)
        for name, (html, transparent) in CARDS.items():
            pg.set_content(FONTS + html, wait_until='networkidle')
            pg.evaluate('document.fonts.ready.then(()=>1)')
            pg.screenshot(path=os.path.join(a.out, name), omit_background=transparent)
        b.close()
    print('cards in', a.out)

if __name__ == '__main__':
    main()
