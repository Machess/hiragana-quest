# Mochi says the name of each thing for Mochi's room (audio/room/<id>.mp3).
import re, sys, os
sys.argv = ['x']
src = open('/home/claude/tools/gen_audio.py').read().split("for c in data['kana']:")[0]
exec(src)
js = open('/home/claude/hiragana-quest/js/room.js').read()
os.makedirs(f"{OUT}/room", exist_ok=True)
for iid, name in re.findall(r"\{ id: '(r-[a-z]+)', slot: '\w+', name: '([^']+)'", js):
    wav, k = synth(name.replace(' ', ''), MOCHI, speed=0.95, inton=1.2)
    save(wav, f"{OUT}/room/{iid}.mp3"); print(iid, name, k)
