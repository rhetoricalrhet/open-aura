#!/usr/bin/env python3
"""Cut the vertical social videos from the recorded film (run record-film.py and make-video-cards.py first).

  exports/open-aura-film-vertical.mp4    the whole narrated film, title over the opening, end card
  exports/open-aura-teaser-vertical.mp4  about 40 s: a few scenes from it, title, end card

Usage:  python3 tools/make-social-videos.py [--teaser 2,4,5,8]
"""
import argparse, json, os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EX = os.path.join(ROOT, 'exports')
RAW = os.path.join(EX, 'raw', 'film-raw.mp4')
CARDS = os.path.join(EX, 'cards')
END_S = 4.5     # end card length
TITLE = (0.4, 3.8)   # title overlay on screen from..to (s)
FADE = 0.35

def run(args):
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error'] + args)

def finish(video_in, end_png, out, end_s=END_S):
    """Title overlay over the opening, then the end card (fading in), silence under it."""
    a, b = TITLE
    fc = (f"[1:v]format=rgba,fade=t=in:st={a}:d={FADE}:alpha=1,fade=t=out:st={b}:d={FADE}:alpha=1[t];"
          f"[0:v][t]overlay=0:0:shortest=0:eof_action=pass,format=yuv420p,setsar=1[v0];"
          f"[2:v]scale=1080:1920,format=yuv420p,setsar=1,fps=30,fade=t=in:st=0:d=0.5[v1];"
          f"[0:a]aresample=44100[a0];anullsrc=r=44100:cl=stereo,atrim=0:{end_s}[a1];"
          f"[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]")
    run(['-i', video_in, '-loop', '1', '-t', f'{b + 1}', '-i', os.path.join(CARDS, 'title.png'),
         '-loop', '1', '-t', str(end_s), '-i', end_png, '-filter_complex', fc, '-map', '[v]', '-map', '[a]',
         '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', '30',
         '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out])

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--teaser', default='2,4,5,8', help='film scenes (1-9) to use in the teaser')
    a = ap.parse_args()
    meta = json.load(open(os.path.join(EX, 'raw', 'clips.json')))
    starts = {c['n']: c['t'] for c in meta['clips']}
    total = meta['seconds']

    full = os.path.join(EX, 'open-aura-film-vertical.mp4')
    finish(RAW, os.path.join(CARDS, 'end-sign-off.png'), full, end_s=3)

    # teaser: each chosen scene from shortly before its narration starts to just before the next scene's
    segs = []
    for n in [int(x) for x in a.teaser.split(',')]:
        s = starts[n] + (0 if n == 1 else 0.05)   # start on the scene's own caption
        e = starts.get(n + 1, total) - 0.15
        segs.append((s, e))
    parts = []
    for k, (s, e) in enumerate(segs):
        p = os.path.join(EX, 'raw', f'seg{k}.mp4')
        d = e - s
        run(['-ss', f'{s:.3f}', '-i', RAW, '-t', f'{d:.3f}', '-vf', f'fade=t=in:st=0:d=0.25,fade=t=out:st={d - 0.25:.3f}:d=0.25',
             '-af', f'afade=t=in:st=0:d=0.15,afade=t=out:st={d - 0.25:.3f}:d=0.25', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p',
             '-r', '30', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '192k', p])
        parts.append(p)
    lst = os.path.join(EX, 'raw', 'teaser.txt')
    open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
    body = os.path.join(EX, 'raw', 'teaser-body.mp4')
    run(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', body])
    finish(body, os.path.join(CARDS, 'end-teaser.png'), os.path.join(EX, 'open-aura-teaser-vertical.mp4'))
    for f in ['open-aura-film-vertical.mp4', 'open-aura-teaser-vertical.mp4']:
        d = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(EX, f)]).decode().strip()
        print(f, round(float(d), 1), 's')

if __name__ == '__main__':
    main()
