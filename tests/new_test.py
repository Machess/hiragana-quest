import asyncio, sys
from playwright.async_api import async_playwright
from trip_test import setup, J, plan, state
from backup_test import to_parent
SH='shots'; errs=[]
async def main(which):
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(20000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(1000)
        if 'A' in which:
            await setup(pg, 12, "p.journeySeen = 4; p.books = { fuji: { reads: 2 }, shirakawa: { reads: 1 } };")
            await pg.screenshot(path=f'{SH}/n-home.png')
            print('tiles', await pg.evaluate("[...document.querySelectorAll('.home-tile')].map(t=>t.textContent)"))
            await pg.click('.home-tile >> text=Collections'); await pg.wait_for_timeout(700)
            for t in ['Trophies','Stamps','Rally','Gallery','Books']:
                await pg.click(f'.coll-tabs >> text={t}'); await pg.wait_for_timeout(600)
                await pg.screenshot(path=f'{SH}/n-coll-{t}.png')
            await pg.click('.bk-cover:not(.locked)'); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'{SH}/n-book1.png')
            for k in range(4):
                await pg.click('.bk-kana >> nth=0'); await pg.wait_for_timeout(300)
                await pg.click('.bk-check'); await pg.wait_for_timeout(600)
                if k == 0: await pg.screenshot(path=f'{SH}/n-book1-read.png')
                await pg.wait_for_function("() => [...document.querySelectorAll('.bk-btns .btn.big')].some(b => !b.disabled)")
                await pg.click('.bk-btns .btn.big')
                await pg.wait_for_timeout(400)
            await pg.wait_for_timeout(1000); await pg.screenshot(path=f'{SH}/n-book-end.png')
            await pg.wait_for_function("() => !document.querySelector('.bk-end .btn.big').disabled"); await pg.click('.bk-end .btn.big'); await pg.wait_for_timeout(600)
            print('after book screen', await pg.evaluate("document.querySelector('.screen').className"), (await state(pg)).get('books'))
            await pg.click('.back'); await pg.wait_for_timeout(500)
            # journey postcard book button
            await pg.click('.home-tile >> text=Journey'); await pg.wait_for_timeout(1000)
            print('journey', await pg.evaluate("document.querySelector('.screen').className"), 'book btn', await pg.locator('.jr-book').count())
            await pg.screenshot(path=f'{SH}/n-journey.png')
            await pg.click('.back'); await pg.wait_for_timeout(500)
        if 'C' in which:   # daily limits
            await setup(pg, 3, "p.limit='adv1'; p.stamps=[{date:Date.now(),h:'あ',city:'tokyo'}];")
            await pg.wait_for_timeout(600)
            print('C1 screen', await pg.evaluate("document.querySelector('.screen').className"))
            await pg.screenshot(path=f'{SH}/n-sleep.png')
            hb = pg.locator('.gn-grown button'); box = await hb.bounding_box()
            await pg.mouse.move(box['x']+20, box['y']+10); await pg.mouse.down(); await pg.wait_for_timeout(2400); await pg.mouse.up(); await pg.wait_for_timeout(900)
            print('C2 after extra', await pg.evaluate("document.querySelector('.screen').className"), await pg.locator('.limit-note').text_content())
            await pg.screenshot(path=f'{SH}/n-home-last.png')
            await setup(pg, 3, "p.limit='min30'; const k=new Date(); const d=k.getFullYear()+'-'+String(k.getMonth()+1).padStart(2,'0')+'-'+String(k.getDate()).padStart(2,'0'); p.days={}; p.days[d]={app:29*60+55};")
            print('C3 note', await pg.locator('.limit-note').text_content() if await pg.locator('.limit-note').count() else None)
            await pg.wait_for_timeout(11500)
            print('C4 screen', await pg.evaluate("document.querySelector('.screen').className"))
            await pg.screenshot(path=f'{SH}/n-goodnight.png')
            await to_parent(pg)
            sec = pg.locator('.card-sec:has-text("Daily play")'); await sec.scroll_into_view_if_needed()
            await pg.screenshot(path=f'{SH}/n-parent-limit.png')
            print('C5', await sec.inner_text())
        await b.close()
    print('ERRORS', errs)
asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else 'AC'))
