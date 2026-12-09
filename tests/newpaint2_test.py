import asyncio
from playwright.async_api import async_playwright
from trip_test import setup
SH='shots'; errs=[]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(15000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        await setup(pg, 40, "p.journeySeen = 17;")
        pos = await pg.evaluate("(async()=>{const J=await import('./js/journey.js');return J.STATIONS.map(s=>J.stopXY(s))})()")
        for i in range(1,7):
            await pg.click('.home-tile >> text=Journey'); await pg.wait_for_timeout(1000)
            svg = await pg.locator('.jr-svg').bounding_box()
            x,y = pos[i]; await pg.mouse.click(svg['x']+x*svg['width']/720, svg['y']+y*svg['height']/640); await pg.wait_for_timeout(600)
            if i == 6: await pg.screenshot(path=f'{SH}/np2-card.png')
            await pg.click('.jr-play'); await pg.wait_for_timeout(2500)
            src = await pg.evaluate("(document.querySelector('.view img.painting')||{}).src||''")
            print(i, src.split('/')[-1], await pg.locator('.find-chip, .hh-chip, .view [class*=find] button').count())
            await pg.screenshot(path=f'{SH}/np2-play{i}.png')
            await pg.reload(); await pg.wait_for_timeout(900)
            if not await pg.locator('.screen.home').count(): await pg.click('text=Sora'); await pg.wait_for_timeout(900)
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
