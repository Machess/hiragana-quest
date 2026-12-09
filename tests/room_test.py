import asyncio, json
from playwright.async_api import async_playwright
SH='shots'; errs=[]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(15000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        await pg.evaluate("() => { const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); const p = st.profiles[0]; p.coins = 2000; p.chars = { 'ね': { intro: 1, step: 7, hear: .9, read: .9, write: .9 }, 'あ': { intro: 1, step: 3 } }; localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }")
        await pg.reload(); await pg.wait_for_timeout(900)
        await pg.click('.home-tile >> text=Room'); await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'{SH}/r-empty.png')
        ids = await pg.evaluate("[...document.querySelectorAll('.rm-card')].map(c=>c.dataset.id)")
        # preview one, then buy everything
        await pg.click('.rm-card[data-id="r-kotatsu"]'); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{SH}/r-preview.png')
        for i in ids:
            await pg.click(f'.rm-card[data-id="{i}"]'); await pg.wait_for_timeout(150)
            if await pg.locator('.rm-bar .buy').count():
                await pg.click('.rm-bar .buy'); await pg.wait_for_timeout(150); await pg.click('.modal >> text=Buy!'); await pg.wait_for_timeout(250)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0]")
        print('owned', len(st['room']['owned']), 'placed', st['room']['placed'], 'coins', st['coins'])
        # put back a favourite set
        for i in ['r-moon','r-scroll','r-furin','r-bonsai','r-futon','r-kotatsu','r-maneki','r-kingyo','r-zabuton']:
            await pg.click(f'.rm-card[data-id="{i}"]'); await pg.wait_for_timeout(120)
            btn = pg.locator('.rm-bar >> text=Put it in the room')
            if await btn.count(): await btn.click(); await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(1200); await pg.screenshot(path=f'{SH}/r-full.png')
        for i in ['r-sakura','r-sensu','r-lantern','r-bamboo','r-chabudai','r-daruma']:
            await pg.click(f'.rm-card[data-id="{i}"]'); await pg.wait_for_timeout(120)
            btn = pg.locator('.rm-bar >> text=Put it in the room')
            if await btn.count(): await btn.click(); await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(800); await pg.screenshot(path=f'{SH}/r-full2.png')
        for i in ['r-fuji','r-kite','r-kokeshi']:
            await pg.click(f'.rm-card[data-id="{i}"]'); await pg.wait_for_timeout(120)
            btn = pg.locator('.rm-bar >> text=Put it in the room')
            if await btn.count(): await btn.click(); await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(800); await pg.screenshot(path=f'{SH}/r-full3.png')
        # tap a thing in the room
        await pg.locator('.rm-thing').first.dispatch_event('pointerdown'); await pg.locator('.rm-thing').first.dispatch_event('pointerup'); await pg.wait_for_timeout(400)
        print('bar after room tap:', await pg.locator('.rm-bar .rm-en').text_content())
        # put away
        await pg.click('.rm-bar >> text=Put it away'); await pg.wait_for_timeout(300)
        # dressing room and back
        await pg.click('text=Dressing Room'); await pg.wait_for_timeout(600)
        await pg.click('.back'); await pg.wait_for_timeout(600)
        print('back in room', await pg.locator('.screen.room').count())
        await pg.click('.back'); await pg.wait_for_timeout(600)
        print('home', await pg.locator('.screen.home').count())
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
