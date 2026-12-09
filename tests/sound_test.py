import asyncio
from playwright.async_api import async_playwright
from backup_test import to_parent
from trip_test import setup
SH='shots'; errs=[]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        # stretch quality / timing check
        r = await pg.evaluate("""async () => { const A = await import('./js/audio.js'); const S = await import('./js/store.js');
          A.unlockAudio(); const url = 'audio/voice/fukushuu.mp3'; const buf = await A.load(url);
          const out = {};
          for (const v of ['normal','slow','slower']) { S.setSetting('speechRate', v); const t0 = performance.now(); await A.play(url, { interrupt: true }); out[v] = Math.round(performance.now() - t0); }
          S.setSetting('speechRate', 'normal'); out.clip = Math.round(buf.duration * 1000); return out; }""")
        print('durations', r)
        await to_parent(pg); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{SH}/s-settings.png')
        await pg.click('text=A bit slower'); await pg.wait_for_timeout(300)
        print('setting', await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).settings"))
        # tabs everywhere
        await pg.click('.back'); await pg.wait_for_timeout(400)
        await pg.click('text=Sora'); await pg.wait_for_timeout(800)
        await setup(pg, 33, "p.journeySeen = 13; p.coins = 50;")
        for tile, name in [('Collections','coll'), ('Journey','journey'), ('My Hiragana','chart'), ('Dojo','dojo')]:
            await pg.click(f'.home-tile >> text={tile}'); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'{SH}/s-tabs-{name}.png'); await pg.click('.back'); await pg.wait_for_timeout(500)
        await pg.click('.home-tile >> text=Room'); await pg.wait_for_timeout(700); await pg.click('text=Dressing Room'); await pg.wait_for_timeout(800)
        await pg.screenshot(path=f'{SH}/s-tabs-dress.png')
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
