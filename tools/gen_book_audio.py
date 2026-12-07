# Mochi reads each picture-book page (audio/books/<book>-<page>.mp3).
import re, sys, os
sys.argv = ['x']
src = open('/home/claude/tools/gen_audio.py').read().split("for c in data['kana']:")[0]
exec(src)
js = open('/home/claude/hiragana-quest/js/books.js').read()
os.makedirs(f"{OUT}/books", exist_ok=True)
n = 0
for bid, body in re.findall(r"  (\w+): \{ title: '[^']+', pages: \[(.*?)\] \}", js, re.S):
    for i, t in enumerate(re.findall(r"t: '([^']+)'", body)):
        out = f"{OUT}/books/{bid}-{i}.mp3"
        if os.path.exists(out): continue
        wav, k = synth(t.replace(' ', '　'), MOCHI, speed=0.9, inton=1.25)
        save(wav, out); n += 1
print('made', n)
