#!/usr/bin/env python3
"""Build the standalone Open Aura website into docs/ (for GitHub Pages or any static host).

The pages in the repo root are written for Claude artifacts, which wrap each page in a
standard skeleton (doctype, charset, mobile viewport, a small CSS reset) when published.
A plain web host doesn't, so this script adds the same skeleton, points links between the
pages at the local files instead of claude.ai, and copies the scripts and data they need.

AI features (the tutor, Ask, the teach-back grader, read-aloud) need Claude's artifact
runtime. Every page already hides them when that runtime isn't there, so the site works
for anyone; those features simply don't appear.

Usage:  python3 tools/build-site.py      (from the repo root)
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = 'https://rhetoricalrhet.github.io/open-aura/'   # the public address, for share previews
OUT = os.path.join(ROOT, 'docs')

PAGES = {                      # source file -> published file
    'home.html': 'index.html',
    'journey.html': 'journey.html',
    'aura-simulator.html': 'aura-simulator.html',
    'migraine-aura.html': 'migraine-aura.html',
}
ASSETS = ['brain3d.js', 'brain-fsavg6.js', 'aura-field.js', 'aura-micro.js',
          'licenses/brain-data-LICENSE.txt', 'share.png'] + ['audio/film-%02d.mp3' % i for i in range(1, 10)]
# claude.ai links to our own pages -> local files
LINKS = {
    'https://claude.ai/artifact/XoMQzWo1StDTeSMJLQp5KM': 'aura-simulator.html',
    'https://claude.ai/artifact/DfPT6zfYL8Nkj9cNHDu5sQ': 'migraine-aura.html',
    'https://claude.ai/artifact/XUwudxfZ6zQa9EZSVEFrZs': 'journey.html',
}

# the same skeleton Claude artifacts add (charset, viewport, safe-area padding, small reset)
HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{base}{dst}">
<meta property="og:image" content="{base}share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Open Aura: migraine aura, from the first shimmer to the headache">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="{base}{dst}">
<meta name="theme-color" content="#05060c">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2305060c'/%3E%3Cpath d='M18 44a18 18 0 0 1 28-26' fill='none' stroke='%23f3c46a' stroke-width='5' stroke-linecap='round'/%3E%3Ccircle cx='32' cy='32' r='4' fill='%23ffe6b0'/%3E%3C/svg%3E">
<style>:root{{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}}body{{margin:0;font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
</head>
<body>
'''
TAIL = '\n</body>\n</html>\n'
DESC = {
    'index.html': 'Open Aura: migraine aura from the first shimmer to the headache. An interactive journey, a simulator and a guide, built on published research.',
    'journey.html': 'One migraine aura at its real size for your eyes, then a continuous zoom from your eyes to the pain relay, with treatments at every level.',
    'aura-simulator.html': 'An interactive simulation of a migraine aura: what you see, where the wave is in the brain, and where treatments act.',
    'migraine-aura.html': 'A guide to the science of migraine aura, with a guided 3D tour and tools to help you remember it.',
}

def build():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    for src, dst in PAGES.items():
        html = open(os.path.join(ROOT, src), encoding='utf-8').read()
        m = re.search(r'<title>(.*?)</title>', html, re.S)
        title = m.group(1).strip() if m else 'Open Aura'
        html = re.sub(r'<title>.*?</title>\s*', '', html, count=1, flags=re.S)
        html = re.sub(r'<meta name="claude:[^"]*"[^>]*>\s*', '', html)
        for a, b in LINKS.items():
            html = html.replace(a, b)
        # links written as public-site URLs (so they also work from Claude artifacts) become local links
        html = re.sub(re.escape(BASE) + r'(journey\.html|aura-simulator\.html|migraine-aura\.html)', r'\1', html)
        html = html.replace('href="' + BASE + '"', 'href="index.html"')
        page = HEAD.format(title=title, desc=DESC.get(dst, ''), base=BASE, dst='' if dst == 'index.html' else dst) + html + TAIL
        open(os.path.join(OUT, dst), 'w', encoding='utf-8').write(page)
    for a in ASSETS:
        d = os.path.join(OUT, a)
        os.makedirs(os.path.dirname(d), exist_ok=True)
        shutil.copy2(os.path.join(ROOT, a), d)
    open(os.path.join(OUT, '.nojekyll'), 'w').close()   # serve files as they are, no Jekyll processing
    left = [f for f in os.listdir(OUT) if f.endswith('.html')
            if 'claude.ai/artifact' in open(os.path.join(OUT, f), encoding='utf-8').read()]
    print('Built', OUT, '·', len(PAGES), 'pages,', len(ASSETS), 'assets')
    if left:
        print('Warning: claude.ai links remain in', ', '.join(left))
        sys.exit(1)

if __name__ == '__main__':
    build()
