import asyncio, sys
sys.path.insert(0, '/home/claude/test')
from playwright.async_api import async_playwright
URL = 'http://localhost:8765/'
errors = []
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width': 1280, 'height': 800})).new_page()
        pg.set_default_timeout(15000)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input', 'Ren'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        await pg.evaluate("""() => { const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1'));
          const p = st.profiles[0]; 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'.split('').forEach((h) => p.chars[h] = { step: 4, prog: 0, cnt: {}, intro: 1, last: Date.now() - 864e5, hear: .5, read: .5, write: .5 });
          localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }""")
        await pg.reload(); await pg.wait_for_timeout(900)
        ALL = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'
        for rnd, sel in enumerate([ALL, 'ぬめね', 'あいうえおかき', 'は', 'たな', 'さしす']):
            await pg.click('text=Dojo'); await pg.wait_for_timeout(300); await pg.click('text=Clear')
            for h in sel: await pg.locator(f'.chart-cell[data-h="{h}"]').click()
            await pg.locator('.dojo-tile', has_text='Hidden Hiragana').click()
            await pg.locator('.view.hidden-game').wait_for(state='attached'); await pg.wait_for_timeout(1200)
            if rnd == 0: print(await pg.evaluate("(() => { const r = (q) => { const e = document.querySelector(q); if (!e) return q + ' none'; const b = e.getBoundingClientRect(); return q + ' ' + Math.round(b.width) + 'x' + Math.round(b.height) + ' ' + getComputedStyle(e).display; }; return [r('.game-screen'), r('.stage'), r('.view.hidden-game'), r('.painting')].join(' | '); })()"))
            scene = await pg.evaluate("document.querySelector('.view.hidden-game').dataset.scene")
            info = await pg.evaluate("[...document.querySelectorAll('.hide-spot')].map(b => b.dataset.h + (b.dataset.t === '1' ? '' : '*')).join('')")
            tg = await pg.evaluate("new Set([...document.querySelectorAll('.hide-spot[data-t=\"1\"]')].map(b => b.dataset.h)).size")
            print(rnd, scene, 'chosen', len(sel), '-> different targets', tg, '| spots', len(info.replace('*','')), info)
            await pg.screenshot(path=f'/home/claude/test/shots/hidden-r{rnd}.png')
            dec = pg.locator('.hide-spot[data-t="0"]')
            if await dec.count(): await dec.first.click(force=True); await pg.wait_for_timeout(700)
            if rnd == 0:
                await pg.click('.hint-lantern'); await pg.wait_for_timeout(700); await pg.screenshot(path='/home/claude/test/shots/hidden-hint.png')
            n = await pg.locator('.hide-spot[data-t="1"]').count()
            for i in range(n):
                await pg.locator('.hide-spot[data-t="1"]').nth(i).click(force=True); await pg.wait_for_timeout(500)
            await pg.wait_for_timeout(1500); await pg.screenshot(path=f'/home/claude/test/shots/hidden-done-{rnd}.png')
            await pg.locator('.screen.dojo-end').wait_for(timeout=30000)
            await pg.click('text=Back'); await pg.wait_for_timeout(300); await pg.click('.back'); await pg.wait_for_timeout(300)
        g = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0].gallery")
        print('gallery', g)
        await pg.click('text=Trophies'); await pg.wait_for_timeout(300); await pg.click('text=Gallery'); await pg.wait_for_timeout(800)
        await pg.screenshot(path='/home/claude/test/shots/gallery.png')
        await b.close()
    print('ERRORS', errors)
asyncio.run(main())
