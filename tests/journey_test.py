import asyncio, json, sys
from playwright.async_api import async_playwright
SH='shots'
errs=[]
async def setup(pg, rows, extra=''):
    await pg.evaluate("""async ([rows, extra]) => { const L = await import('./js/learn.js');
      const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); const p = st.profiles[0];
      p.units = {}; p.chars = p.chars || {};
      for (const u of L.UNITS) { if (u.row >= rows) break; p.units[u.id] = 3;
        u.chars.forEach((h) => { p.trophies = p.trophies || {}; p.trophies[h] = 3; p.chars[h] = { hear: 1, read: 1, write: 1, intro: Date.now() - 20*864e5, last: Date.now() - 864e5, seen: 30, step: 8, prog: 0, cnt: {} }; }); }
      p.rowTrophies = {}; L.ROW_CHARS.forEach((r, ri) => { if (L.rowComplete(p, ri)) p.rowTrophies[r.id] = true; });
      eval(extra);
      localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }""", [rows, extra])
    await pg.reload(); await pg.wait_for_timeout(900)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(15000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f'{SH}/j-home.png')
        # brand new: Tokyo only
        await pg.click('.home-tile >> text=Journey'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f'{SH}/j-new.png')
        print('new player open scenes', await pg.evaluate("(async()=>{const J=await import('./js/journey.js');const S=await import('./js/store.js');return J.openScenes(S.profiles()[0]).map(x=>x.id)})()"))
        print('play disabled', await pg.locator('.jr-play').is_disabled())
        await pg.click('.back'); await pg.wait_for_timeout(500)
        # 4 rows done, seen 2: travels 2 -> 4
        await setup(pg, 4, "p.journeySeen = 2;")
        await pg.click('.home-tile >> text=Journey'); await pg.wait_for_timeout(2400)
        await pg.screenshot(path=f'{SH}/j-travel-mid.png')
        await pg.click('.jr-card >> text=Next', timeout=30000); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f'{SH}/j-after.png')
        print('seen', await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0].journeySeen"))
        print('open scenes', await pg.evaluate("(async()=>{const J=await import('./js/journey.js');const S=await import('./js/store.js');return J.openScenes(S.profiles()[0]).map(x=>x.id)})()"))
        # tap stops on the map
        svg = await pg.locator('.jr-svg').bounding_box()
        pos = await pg.evaluate("(async()=>{const J=await import('./js/journey.js');return J.STOPS.slice(0,-1).map(s=>J.stopXY(s))})()")
        for i in [3,4,5,8]:
            x,y = pos[i]; await pg.mouse.click(svg['x']+x*svg['width']/720, svg['y']+y*svg['height']/640); await pg.wait_for_timeout(500)
            t = await pg.locator('.jr-card .jr-en').text_content()
            print('tap', i, '->', t, '| play' if await pg.locator('.jr-play').count() else '| no play')
            await pg.screenshot(path=f'{SH}/j-stop{i}.png')
        # play the Kyoto painting
        x,y = pos[3]; await pg.mouse.click(svg['x']+x*svg['width']/720, svg['y']+y*svg['height']/640); await pg.wait_for_timeout(400)
        await pg.click('.jr-play'); await pg.wait_for_timeout(2500)
        src = await pg.evaluate("(document.querySelector('.view img, .view [style*=paintings]')||{}).outerHTML||''")
        print('hidden scene', 'festival' in src, src[:120])
        await pg.screenshot(path=f'{SH}/j-play.png')
        # dojo hidden picks only open scenes
        cnt = {}
        for k in range(12):
            sc = await pg.evaluate("""(async()=>{const J=await import('./js/journey.js');const S=await import('./js/store.js');const L=await import('./js/learn.js');
              const p=S.profiles()[0]; const open=J.openScenes(p).map(x=>x.id); return open; })()""")
        print('dojo pool', sc)
        # all 10 rows: home
        await setup(pg, 10, "p.journeySeen = 9;")
        await pg.click('.home-tile >> text=Journey'); await pg.wait_for_timeout(3600)
        await pg.screenshot(path=f'{SH}/j-home-trip.png')
        await pg.click('.jr-card >> text=Next', timeout=30000); await pg.wait_for_timeout(1000)
        await pg.screenshot(path=f'{SH}/j-all.png')
        await b.close()
    print('ERRORS', errs)
if __name__ == "__main__": asyncio.run(main())
