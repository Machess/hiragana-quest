import asyncio
from playwright.async_api import async_playwright
async def main():
    errs=[]
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page(); pg.set_default_timeout(15000)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Kai'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        await pg.evaluate("""() => { const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); const p = st.profiles[0]; p.coins = 8;
          'あいうえおかきくけこ'.split('').forEach((h) => p.chars[h] = { step: 4, prog: 0, cnt: {}, intro: 1, last: 0, hear: .5, read: .5, write: .5 });
          localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }""")
        await pg.reload(); await pg.wait_for_timeout(900)
        await pg.click('text=Dojo'); await pg.click('text=Clear')
        for h in 'あいうえおかきくけこ': await pg.locator(f'.chart-cell[data-h="{h}"]').click()
        await pg.locator('.dojo-tile', has_text='Hidden Hiragana').click(); await pg.wait_for_timeout(1500)
        await pg.click('.hint-lantern'); await pg.wait_for_timeout(400); await pg.screenshot(path='/home/claude/test/shots/hint-menu.png')
        await pg.click('.hint-opt >> nth=0'); await pg.wait_for_timeout(900); await pg.screenshot(path='/home/claude/test/shots/hint-area.png')
        await pg.click('.hint-lantern'); await pg.wait_for_timeout(300)
        await pg.click('.hint-opt >> nth=1'); await pg.wait_for_timeout(700); await pg.screenshot(path='/home/claude/test/shots/hint-exact.png')
        c = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0].coins"); print('coins after hints', c, 'pill', await pg.inner_text('.game-top .koban-pill, .game-top [class*=koban]'))
        await pg.click('.hint-lantern'); await pg.wait_for_timeout(300)
        print('options enabled:', await pg.evaluate("[...document.querySelectorAll('.hint-opt')].map(b => !b.disabled)"))
        await pg.click('.hide-layer', position={'x':5,'y':5}, force=True)
        await pg.locator('.hide-spot.reveal').click(force=True); await pg.wait_for_timeout(600)
        print('revealed found:', await pg.locator('.hide-spot.found').count())
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
