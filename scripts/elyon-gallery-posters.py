#!/usr/bin/env python3
"""Base posters for the Elyon Dubai case-study gallery (src/content/elyonGallery.js).

    python3 scripts/elyon-gallery-posters.py <folder holding the source MP4s, named <id>.mp4 (e.g. street-1.mp4)>
    python3 scripts/optimize-images.py            # then makes the -w270 / -w405 / -w540 variants and the version manifest

The owner's ELYON.zip (30 Nov 2026) is the source of truth and is NEVER committed (raw ZIPs and source MP4s stay out of the public repository). Each poster is ONE frame of its own video, grabbed at the
second listed below (picked from an eight-frame contact sheet per video: a sharp frame with the face, the bottle or the on-screen text in view, no transition), centre-cropped to 9:16 and written at
540 x 960 to public/showcase/elyon-gallery/<id>.webp. Needs Pillow and ffmpeg."""
import os, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'showcase', 'elyon-gallery')
SECONDS = {
    'lifestyle-1': 5.6, 'lifestyle-2': 6.5, 'lifestyle-3': 10.0, 'lifestyle-4': 8.0,
    'street-1': 3.6, 'street-2': 1.4, 'street-3': 8.3, 'street-4': 3.5,
    'comparison-1': 15.0, 'comparison-2': 25.5, 'comparison-3': 22.8, 'comparison-4': 21.3,
    'discount-1': 8.8, 'discount-2': 32.0, 'discount-3': 22.0, 'discount-4': 1.4,
}
W, H = 540, 960

def main(src):
    os.makedirs(OUT, exist_ok=True)
    for key, t in SECONDS.items():
        tmp = os.path.join(tempfile.gettempdir(), f'elyon-poster-{key}.png')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(t), '-i', os.path.join(src, f'{key}.mp4'), '-frames:v', '1', tmp], check=True)
        im = Image.open(tmp).convert('RGB')
        want = W / H
        if im.width / im.height > want:
            nw = round(im.height * want); x = (im.width - nw) // 2; im = im.crop((x, 0, x + nw, im.height))
        else:
            nh = round(im.width / want); y = (im.height - nh) // 2; im = im.crop((0, y, im.width, y + nh))
        im.resize((W, H), Image.LANCZOS).save(os.path.join(OUT, f'{key}.webp'), 'WEBP', quality=80, method=6)
        os.remove(tmp)
        print('wrote', key)

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
