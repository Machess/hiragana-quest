# Hiding spots for the Hidden Hiragana paintings.
# Keeps the hand-placed spots (signs, lanterns …) and adds spots found automatically in calm
# areas of each painting (sky, water, walls, snow). Every "blend" spot gets an ink colour taken
# from the painting around it, darker on light areas and lighter on dark ones, so the hiragana
# looks painted in but is always readable.
import re, json, colorsys
import numpy as np
from PIL import Image

SRC = '/home/claude/hiragana-quest/js/games/scenes.js'
IMG = {'fuji': 1, 'festival': 2, 'river': 3, 'snow': 4, 'castle': 5, 'nara': 'nara', 'miyajima': 'miyajima', 'nagasaki': 'nagasaki', 'okinawa': 'okinawa', 'hokkaido': 'hokkaido', 'nagoya': 'nagoya', 'osaka': 'osaka', 'kobe': 'kobe', 'okayama': 'okayama', 'hiroshima': 'hiroshima', 'hakata': 'hakata'}
# Areas where nothing is hidden (the Peace Memorial dome in Hiroshima).
AVOID = {'hiroshima': [(1290, 260, 1500, 480)]}
srcpng = lambda v: f"/home/claude/paint/scene{v}.png" if isinstance(v, int) else f"/home/claude/paint/{v}.png"
TOP = 165            # keep clear of the top bar (1600×1000 picture coordinates)
GAP = 96            # minimum distance between spots
WANT = 52            # spots per painting (all 46 hiragana + decoys)

src = open(SRC).read()
head = src[:src.index('export const SCENES')]
scenes = []
for m in re.finditer(r"\{ id: '(\w+)', name: '([^']+)', img: '([^']+)', spots: \[(.*?)\] \}", src, re.S):
    sid, name, img, body = m.groups()
    spots = []
    for line in body.strip().split('\n'):
        sm = re.search(r"\{ x: (\d+), y: (\d+), s: (\d+), kind: '(\w+)', ink: '(#\w+)'(?:, r: (-?\d+))?(?:, o: ([\d.]+))? \}", line)
        if not sm: continue
        x, y, s, kind, ink, r, o = sm.groups()
        d = dict(x=int(x), y=int(y), s=int(s), kind=kind, ink=ink)
        if r: d['r'] = int(r)
        if o and kind == 'sign': d['o'] = float(o)
        spots.append(d)
    scenes.append(dict(id=sid, name=name, img=img, spots=spots))

def ink_for(px, x, y, r=30):
    patch = px[max(0, y - r):y + r, max(0, x - r):x + r].reshape(-1, 3) / 255
    rr, gg, bb = np.median(patch, axis=0)
    h, l, s = colorsys.rgb_to_hls(rr, gg, bb)
    l2 = l * 0.36 if l > 0.5 else min(0.95, l + 0.5)
    s2 = min(1, s * 1.1 + 0.08)
    c = colorsys.hls_to_rgb(h, l2, s2)
    return '#%02x%02x%02x' % tuple(int(v * 255) for v in c)

for sc in scenes:
    px = np.asarray(Image.open(srcpng(IMG[sc['id']])).convert('RGB')).astype(np.float32)
    from PIL import ImageFilter
    lum = np.asarray(Image.open(srcpng(IMG[sc['id']])).convert('L').filter(ImageFilter.GaussianBlur(4))).astype(np.float32)   # blur away the paper grain
    hand = sc['spots']
    for sp in hand:                                   # recolour the hand-made blend spots too
        if sp['kind'] == 'blend':
            sp['ink'] = ink_for(px, sp['x'], sp['y']); sp['s'] = max(sp['s'], 48)
    # Candidates: calm squares (little detail), scored by how calm they are.
    cands = []
    for y in range(TOP + 30, 1000 - 40, 18):
        for x in range(40, 1600 - 40, 18):
            win = lum[y - 28:y + 28, x - 28:x + 28]
            cands.append((float(win.std()), x, y))
    cands.sort()
    placed = [(sp['x'], sp['y']) for sp in hand]
    extra = []
    for sd, x, y in cands:
        if len(hand) + len(extra) >= WANT: break
        if sd > 40: break
        if any((x - a) ** 2 + (y - b) ** 2 < GAP ** 2 for a, b in placed): continue
        if any(x0 - 40 < x < x1 + 40 and y0 - 40 < y < y1 + 40 for x0, y0, x1, y1 in AVOID.get(sc['id'], [])): continue
        placed.append((x, y))
        extra.append(dict(x=x, y=y, s=48, kind='blend', ink=ink_for(px, x, y), r=int(np.random.default_rng(x * 7 + y).integers(-10, 11))))
    sc['spots'] = hand + extra
    print(sc['id'], 'hand', len(hand), 'auto', len(extra), 'total', len(sc['spots']))

def fmt(sp):
    parts = [f"x: {sp['x']}", f"y: {sp['y']}", f"s: {sp['s']}", f"kind: '{sp['kind']}'", f"ink: '{sp['ink']}'"]
    if sp.get('r'): parts.append(f"r: {sp['r']}")
    if sp.get('o'): parts.append(f"o: {sp['o']}")
    return '    { ' + ', '.join(parts) + ' },'
out = head + 'export const SCENES = [\n' + '\n'.join(
    f"  {{ id: '{sc['id']}', name: '{sc['name']}', img: '{sc['img']}', spots: [\n" + '\n'.join(fmt(sp) for sp in sc['spots']) + '\n  ] },' for sc in scenes) + '\n];\n'
open(SRC, 'w').write(out)
