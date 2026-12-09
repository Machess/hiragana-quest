import asyncio
from playwright.async_api import async_playwright
from trip_test import setup, plan
SH='shots'; errs=[]
async def dojo(pg, game, chars):
    await pg.evaluate("""async ([game, chars]) => { window.__dojo && window.__dojo(game, chars); }""", [game, chars])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(20000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        # a beginner who has met only あ い
        await setup(pg, 0, "p.units={a0:3,a1:1}; ['あ','い','う','え'].forEach((h,i)=>p.chars[h]={intro:Date.now()-864e5,step:3,hear:.3,read:.3,write:.3,cnt:{}});")
        for game in ['listen', 'karuta', 'readmatch']:
            await pg.click('.home-tile >> text=Dojo'); await pg.wait_for_timeout(700)
            name = {'listen':'Listen & Pic','detective':'Sound Detect','goldfish':'Goldfish','karuta':'Karuta','river':'Stepping Sto','readmatch':'Read & Match'}[game]
            tile = pg.locator(f'button:has-text("{name}")')
            if not await tile.count():
                print('no tile for', game, await pg.evaluate("[...document.querySelectorAll('.dojo-games button, .dojo-grid button')].slice(0,20).map(b=>b.dataset.type||b.dataset.game||b.textContent.trim().slice(0,14))")); await pg.click('.back'); continue
            if await tile.first.is_disabled():
                print(game, 'tile disabled'); await pg.click('.back'); continue
            await tile.first.click(); await pg.wait_for_timeout(600)
            go = pg.locator('text=Play against Mochi')
            if await go.count(): await go.first.click(); await pg.wait_for_timeout(300)
            go = pg.locator('text=Start'); 
            if await go.count(): await go.first.click()
            await pg.wait_for_timeout(2600)
            cnt = await pg.evaluate("""() => ({ choice: document.querySelectorAll('.choice').length, det: document.querySelectorAll('.det-option').length,
              fish: document.querySelectorAll('.fish').length, fishLabels: [...document.querySelectorAll('.fish-label')].map(x=>x.textContent).join(''),
              karuta: document.querySelectorAll('.k-side.p0 .k-card').length, stones: document.querySelectorAll('.stone-btn').length,
              rm: document.querySelectorAll('.rm-pic, .rm-option, .rm-options > *').length, labels: [...document.querySelectorAll('.choice .kana, .k-side.p0 .k-card')].map(x=>x.textContent).join('') })""")
            print(game, cnt)
            await pg.screenshot(path=f'{SH}/ch-{game}.png')
            await pg.reload(); await pg.wait_for_timeout(900)
            if not await pg.locator('.screen.home').count(): await pg.click('text=Sora'); await pg.wait_for_timeout(900)
        # practice day plan
        await setup(pg, 3, "p.tutorRow=0; p.journeySeen=1; p.arrived={fuji:1};")
        print('practice plan:', await plan(pg))
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
