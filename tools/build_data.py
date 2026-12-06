# Builds js/data.js: the kana list, rows, stroke data and Mochi's line ids.
# Strokes: KanjiVG (CC BY-SA 3.0). Combined sounds (きゃ) are drawn as the big character,
# a little smaller, with its small ゃ ゅ ょ beside it, in one 109×109 box.
import json, re, glob
from svgpathtools import parse_path
D = '/home/claude/dl'
OUT = '/home/claude/hiragana-quest/js/data.js'
content = json.load(open('/home/claude/tools/content.json'))
old = open(OUT).read()
OLD_STROKES = json.loads(re.search(r'export const STROKES = (.*?);\n', old, re.S).group(1))

def kvg(ch):
    for d in ('kvg', 'kvg2'):
        for f in glob.glob(f'{D}/{d}/{ord(ch):05x}.svg'):
            return re.findall(r'<path[^>]*\sd="([^"]+)"', open(f).read())
    raise SystemExit(f'no strokes for {ch}')

def bbox(ds):
    xs, ys = [], []
    for d in ds:
        x0, x1, y0, y1 = parse_path(d).bbox(); xs += [x0, x1]; ys += [y0, y1]
    return min(xs), max(xs), min(ys), max(ys)

def place(ds, box, target):
    """Scale and move strokes so their bounding box fits target (x0, x1, y_bottom), keeping shape."""
    x0, x1, y0, y1 = box
    tx0, tx1, tyb, scale = target
    out = []
    for d in ds:
        pth = parse_path(d).scaled(scale)
        pth = pth.translated(complex(tx0 - x0 * scale, tyb - y1 * scale))
        out.append(pth.d())
    return out

def combined(h):
    big, small = h[0], h[1]
    B, S = kvg(big), kvg(small)
    bb, sb = bbox(B), bbox(S)
    # big character up to ~68 units, and the pair never wider than 97 units
    s_big = min(68 / max(bb[1] - bb[0], bb[3] - bb[2]), 93 / ((bb[1] - bb[0]) + (sb[1] - sb[0])))
    big_w = (bb[1] - bb[0]) * s_big
    big_x0 = 6
    big_bottom = 54.5 + (bb[3] - bb[2]) * s_big / 2       # vertically centred
    out = place(B, bb, (big_x0, None, big_bottom, s_big))
    s_small = s_big * 1.0                                  # KanjiVG already draws ゃ small
    out += place(S, sb, (big_x0 + big_w + 4, None, big_bottom, s_small))
    # centre the pair horizontally
    allb = bbox(out)
    dx = 54.5 - (allb[0] + allb[1]) / 2
    return [parse_path(d).translated(complex(dx, 0)).d() for d in out]

strokes = {}
for k in content['kana']:
    h = k['h']
    if h in OLD_STROKES: strokes[h] = OLD_STROKES[h]
    elif len(h) == 1: strokes[h] = kvg(h)
    else: strokes[h] = combined(h)

def short(d):   # fewer decimals keep the file small
    return re.sub(r'(\d+\.\d{2})\d+', r'\1', d)
strokes = {h: [short(d) if h not in OLD_STROKES else d for d in v] for h, v in strokes.items()}

kana = [{x: k[x] for x in ('h', 'r', 'word', 'emoji', 'meaning', 'idx')} for k in content['kana']]
head = old[:old.index('export const KANA')]
voice = re.search(r'export const VOICE = .*?;\n', old, re.S).group(0)
js = (head + 'export const KANA = ' + json.dumps(kana, ensure_ascii=False) + ';\n'
      + 'export const ROWS = ' + json.dumps(content['rows'], ensure_ascii=False) + ';\n'
      + 'export const STROKES = ' + json.dumps(strokes, ensure_ascii=False) + ';\n' + voice)
open(OUT, 'w').write(js)
print(len(kana), 'kana,', len(strokes), 'stroke sets,', len(js) // 1024, 'KB')
