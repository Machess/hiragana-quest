# Every Dojo game with marks / combined-sound targets, screenshotted, plus the little っ game.
import asyncio, sys
sys.path.insert(0, '/home/claude/test')
from playwright.async_api import async_playwright
from run import play_view
import os
GAMES = os.environ.get('GAMES', 'Write it|Listen & Pick|Goldfish|Sound Detective|Spot the Different|Picture Write|Dictation|Read & Match|Sushi Train|Stepping Stones|Memory|Hidden Hiragana|Little っ|Mixed').split('|')
errors = []
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width': 1280, 'height': 800})).new_page(); pg.set_default_timeout(15000)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input', 'Mio'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        await pg.evaluate("""async () => { const L = await import('./js/learn.js'); const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); const p = st.profiles[0];
          p.units = {}; for (const u of L.UNITS) { p.units[u.id] = 3; u.chars.forEach((h) => { p.chars[h] = { hear: .6, read: .6, write: .6, intro: 1, last: Date.now() - 864e5, seen: 9, step: 6, prog: 0, cnt: {} }; }); }
          localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }""")
        await pg.reload(); await pg.wait_for_timeout(900)
        sets = {'yoon': ['きゃ', 'きゅ', 'しょ', 'ちゃ', 'じゅ', 'ぎょ'], 'marks': ['が', 'ぱ', 'ぶ', 'っ', 'ぢ']}
        for setname, chars in [(k, v) for k, v in sets.items() if k == sys.argv[1]]:
            for g in GAMES:
                await pg.click('text=Dojo'); await pg.wait_for_timeout(300)
                await pg.click('text=Clear')
                tab = {'yoon': 'きゃ', 'marks': 'が ぱ っ'}[setname]
                await pg.locator('.chart-tab', has_text=tab).click(); await pg.wait_for_timeout(200)
                for h in chars: await pg.locator(f'.chart-cell[data-h="{h}"]').click()
                if g == 'Write it' and setname == 'yoon': await pg.screenshot(path='/home/claude/test/shots/mg-dojo-yoon.png')
                tile = pg.locator('.dojo-tile', has_text=g)
                if await tile.is_disabled(): print(setname, g, 'off'); await pg.click('.back'); continue
                await tile.click()
                shot_taken = False; seen = set()
                for i in range(500):
                    await pg.wait_for_timeout(150)
                    if await pg.locator('.screen.dojo-end').count(): break
                    for nm in ('summary', 'ceremony'):
                        if await pg.locator(f'.screen.{nm}').count():
                            await pg.wait_for_timeout(1500)
                            try: await pg.click('text=Next', timeout=20000)
                            except Exception:
                                await pg.screenshot(path='/home/claude/test/shots/mg-next-stuck.png')
                                print('NEXT STUCK', await pg.evaluate("[...document.querySelectorAll('button')].map(b => b.textContent + (b.disabled ? '(off)' : '')).join(' | ')")); raise
                    if await pg.locator('.view').count():
                        if not shot_taken:
                            await pg.wait_for_timeout(1200); shot_taken = True
                            await pg.screenshot(path=f'/home/claude/test/shots/mg-{setname}-{g.replace(" ", "_")}.png')
                        if await pg.locator('.view.tsu-game').count():
                            t = await pg.evaluate("(document.querySelector('.view')||{dataset:{}}).dataset.target")
                            if t:
                                w = t.split('#')[0]
                                await pg.wait_for_timeout(600)
                                if await pg.locator(f'.tsu-card[data-w="{w}"]:not([disabled])').count():
                                    await pg.locator(f'.tsu-card[data-w="{w}"]').click()
                                    await pg.wait_for_function("(t) => (document.querySelector('.view')||{dataset:{}}).dataset.target !== t || document.querySelector('.screen.dojo-end')", arg=t, timeout=30000)
                            continue
                        try: await play_view(pg, seen)
                        except Exception as e:
                            if 'Timeout' not in str(e) and 'null' not in str(e): raise
                ok = await pg.locator('.screen.dojo-end').count()
                print(setname, g, 'finished' if ok else 'STUCK')
                if not ok: await pg.screenshot(path=f'/home/claude/test/shots/mg-stuck-{setname}-{g.replace(" ", "_")}.png'); await pg.goto('http://localhost:8765/'); await pg.wait_for_timeout(800); continue
                await pg.click('text=Back'); await pg.wait_for_timeout(300); await pg.click('.back'); await pg.wait_for_timeout(300)
        await b.close()
    print('ERRORS', errors)
asyncio.run(main())
