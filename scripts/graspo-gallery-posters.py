#!/usr/bin/env python3
"""Base posters for the Graspo case-study gallery (src/content/graspoGallery.js).

    python3 scripts/graspo-gallery-posters.py <path to the unzipped "Graspo" media folder>
    python3 scripts/optimize-images.py            # then makes the -w270 / -w405 / -w540 variants and the version manifest

The owner's media folder is the source of truth and is NEVER committed (raw ZIPs and source MP4s stay out of the public repository): every leaf folder pairs one MP4 with its JPG poster, e.g.
    Million+ videos/7,554,467 views/…jpg      Quality & expertise/1/…jpg      The team/Paul (Head Of Sales) interview/1/…jpg      Sharjah book fair interview/3/…jpg
This script reads only the JPG of each leaf, crops it to 9:16 (centre) and writes public/showcase/graspo-gallery/<key>.webp at 540 x 960. The keys and the Cloudflare Stream ids that belong to each folder are in
src/content/graspoGallery.js (docs/graspo-gallery.md has the table). Needs Pillow."""
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'showcase', 'graspo-gallery')
LEAVES = {
    'million-1': 'Million+ videos/7,554,467 views', 'million-2': 'Million+ videos/1,968,076 views',
    'million-3': 'Million+ videos/1,203,387 views', 'million-4': 'Million+ videos/264,338 views',
    'quality-1': 'Quality & expertise/1', 'quality-2': 'Quality & expertise/2', 'quality-3': 'Quality & expertise/3', 'quality-4': 'Quality & expertise/4',
    'team-1': 'The team/Paul (Head Of Sales) interview/1', 'team-2': 'The team/Paul (Head Of Sales) interview/2',
    'team-3': 'The team/Paul (Head Of Sales) interview/3', 'team-4': 'The team/Paul (Head Of Sales) interview/4',
    'team-5': 'The team/Stepan (CEO) interview/5', 'team-6': 'The team/Stepan (CEO) interview/6',
    'sharjah-1': 'Sharjah book fair interview/1', 'sharjah-2': 'Sharjah book fair interview/2',
    'sharjah-3': 'Sharjah book fair interview/3', 'sharjah-4': 'Sharjah book fair interview/4',
}
W, H = 540, 960

def main(src):
    os.makedirs(OUT, exist_ok=True)
    for key, leaf in LEAVES.items():
        d = os.path.join(src, leaf)
        jpgs = [f for f in os.listdir(d) if f.lower().endswith('.jpg')]
        assert len(jpgs) == 1, f'{leaf}: expected one JPG, found {jpgs}'
        im = Image.open(os.path.join(d, jpgs[0])).convert('RGB')
        want = W / H
        if im.width / im.height > want:  # wider than 9:16: trim the sides
            nw = round(im.height * want); x = (im.width - nw) // 2; im = im.crop((x, 0, x + nw, im.height))
        else:  # taller: trim top and bottom
            nh = round(im.width / want); y = (im.height - nh) // 2; im = im.crop((0, y, im.width, y + nh))
        im.resize((W, H), Image.LANCZOS).save(os.path.join(OUT, f'{key}.webp'), 'WEBP', quality=80, method=6)
        print('wrote', key)

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
