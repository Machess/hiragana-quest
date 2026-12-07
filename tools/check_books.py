# Checks that every picture-book page uses only hiragana learned before that city.
import json, re
data = open('/home/claude/hiragana-quest/js/data.js').read()
KANA = json.loads(re.search(r'export const KANA = (\[.*?\]);', data).group(1))
ROWS = json.loads(re.search(r'export const ROWS = (\[.*?\]);', data).group(1))
rows, i = {}, 0
for r in ROWS:
    rows[r['id']] = [k['h'] for k in KANA[i:i + r['size']]]; i += r['size']
basic = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa']
trip1 = ['fuji', 'shirakawa', 'kyoto', 'nara', 'himeji', 'miyajima', 'nagasaki', 'okinawa', 'hokkaido']
allowed = {}
for n, b in enumerate(trip1):
    allowed[b] = sum((rows[r] for r in basic[:n + 1]), [])
allowed['tokyo'] = sum((rows[r] for r in basic), [])
t2 = [('nagoya', []), ('osaka', ['ga', 'za']), ('kobe', ['da', 'ba']), ('okayama', ['pa', 'xtsu']),
      ('hiroshima', ['kya', 'sha', 'cha', 'nya']), ('hakata', ['hya', 'mya', 'rya', 'gya'])]
acc = list(allowed['tokyo'])
for b, add in t2:
    for r in add: acc += rows[r]
    allowed[b] = list(acc)
books = open('/home/claude/hiragana-quest/js/books.js').read()
bad = 0
for bid, body in re.findall(r"  (\w+): \{ title: '[^']+', pages: \[(.*?)\] \}", books, re.S):
    ok = set(allowed[bid])
    for t in re.findall(r"t: '([^']+)'", body):
        s = re.sub(r'[ 、！。？]', '', t)
        units = re.findall(r'.[ゃゅょ]?', s)
        miss = [u for u in units if u not in ok]
        if miss: bad += 1; print('BAD', bid, t, miss)
print('checked', len(re.findall(r"t: '", books)), 'pages,', bad, 'problems')
