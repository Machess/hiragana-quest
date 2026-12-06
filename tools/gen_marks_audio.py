# Sounds for the extra marks path: the new kana (つむぎ, same chain as the 46), their picture
# words and the new vocab words (めたん, same chain as the other words), the little-っ word
# pairs, and Mochi's new lines. Only new files are made or processed.
import json, subprocess, os, re, sys
sys.argv = ['x']
D = '/home/claude/dl'; OUT = '/home/claude/hiragana-quest/audio'
content = json.load(open('/home/claude/tools/content.json'))
NEW = content['kana'][46:]

# 1) kana sounds, through the same generator as the 46 (clear consonants, held vowels)
src = open('/home/claude/tools/gen_kana_voice.py').read()
src = src.replace("BOOST = {'k': 6.0, 't': 6.0, 'h': 6.0, 'f': 6.0, 'r': 4.0, 'w': 3.0}",
  "BOOST = {'k': 6.0, 't': 6.0, 'h': 6.0, 'f': 6.0, 'r': 4.0, 'w': 3.0, 'g': 4.0, 'd': 4.0, 'b': 4.0, 'p': 6.0, 'ky': 6.0, 'gy': 4.0, 'hy': 6.0, 'py': 6.0, 'by': 4.0, 'ry': 4.0}")
src = src.replace("MIN_CONS = {'k': 0.06, 't': 0.05, 'r': 0.055, 'w': 0.07}", "MIN_CONS = {'k': 0.06, 't': 0.05, 'r': 0.055, 'w': 0.07, 'ky': 0.06, 'ry': 0.055, 'p': 0.05, 'py': 0.05}")
main_at = src.index("if __name__ == '__main__':")
exec(src[:main_at])
OUT = '/home/claude/hiragana-quest/audio'
for k in NEW:
    if k['h'] == 'っ': continue
    x, info = synth(k['k'])
    clean(x, f"{OUT}/kana/{k['r']}.mp3")
    print('kana', k['h'], info)
# っ: Mochi's voice says "ちいさい つ" (little tsu)
q = syn.create_audio_query('ちいさいつ', STYLE); q.speed_scale = 0.95; q.pre_phoneme_length = 0.1; q.post_phoneme_length = 0.12
x = to_np(syn.synthesis(q, STYLE)); clean(x, f"{OUT}/kana/xtsu.mp3"); print('kana っ')

# 2) words (teacher voice, like the existing word clips)
gsrc = open('/home/claude/tools/gen_audio.py').read().split("for c in data['kana']:")[0]
exec(gsrc)
CHAIN = 'highpass=f=110,equalizer=f=2800:t=q:w=1.2:g=3,acompressor=threshold=-28dB:ratio=4:attack=2:release=80:makeup=2'
def level(f):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', CHAIN + ',volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    peak = float(re.search(r'max_volume: (-?[\d.]+)', o).group(1))
    tmp = f + '.tmp.mp3'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-af', f'{CHAIN},volume={-1.0 - peak:.2f}dB,alimiter=limit=0.89:level=false', '-ac', '1', '-ar', '24000', '-b:a', '64k', tmp], check=True)
    os.replace(tmp, f)
    o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = float(re.search(r'mean_volume: (-?[\d.]+)', o).group(1))
    if m < -15.0:
        g = min(-14.5 - m, 6)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-af', f'volume={g:.2f}dB,alimiter=limit=0.89:attack=1:release=40:level=false', '-ac', '1', '-ar', '24000', '-b:a', '64k', tmp], check=True)
        os.replace(tmp, f)
def word(text, path):
    wav, k = synth(text, TEACH, speed=0.9); save(wav, path); level(path); return k
for k in NEW:
    if k['word']: print('word', k['word'], word(k['wordText'], f"{OUT}/words/{k['r']}.mp3"))
old_ids = set(os.path.splitext(f)[0] for f in os.listdir(f'{OUT}/vocab'))
for w in json.load(open('/home/claude/tools/vocab.json')):
    if w['id'] not in old_ids: print('vocab', w['w'], word(w['tts'], f"{OUT}/vocab/{w['id']}.mp3"))
os.makedirs(f'{OUT}/tsu', exist_ok=True)
for wid, t in json.load(open('/home/claude/tools/tsu_pairs.json')).items():
    print('tsu', wid, word(t, f"{OUT}/tsu/{wid}.mp3"))
