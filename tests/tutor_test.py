import asyncio, os
os.environ.setdefault('MISS','0')
from playwright.async_api import async_playwright
from trip_test import setup, plan, state
from backup_test import to_parent
import run
SH='shots'; errs=run.errors
NU = "(async()=>{const L=await import('./js/learn.js');const S=await import('./js/store.js');const p=S.profiles()[0];const n=L.nextUnit(p);return JSON.stringify({unit:n.unit&&n.unit.id,hold:!!n.hold,catchup:!!n.catchup,status:L.tutorStatus(p)})})()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(20000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        # 1 not set, partway (あい うえ gold, お at L2)
        await setup(pg, 2, "p.units['o']=2; p.chars['お']={intro:Date.now()-5*864e5,step:4,hear:.7,read:.7,write:.6,cnt:{}}; p.journeySeen=0; p.arrived={};")
        print('1 not set', await pg.evaluate(NU), '|', await plan(pg))
        # 2 catch-up: tutor at さ row
        await setup(pg, 2, "p.units['o']=2; p.chars['お']={intro:Date.now()-5*864e5,step:4,hear:.7,read:.7,write:.6,cnt:{}}; p.tutorRow=2; p.journeySeen=0;")
        print('2 tutor さ', await pg.evaluate(NU), '|', await plan(pg))
        await pg.screenshot(path=f'{SH}/tu-home-catchup.png')
        # 3 hold: tutor at あ row, あ row gold
        await setup(pg, 3, "p.tutorRow=0; p.journeySeen=1; p.arrived={fuji:1}; p.books={fuji:{reads:1}};")
        print('3 tutor あ, あ done', await pg.evaluate(NU), '|', await plan(pg))
        await pg.screenshot(path=f'{SH}/tu-home-hold.png')
        seen=set(); await run.adventure(pg, seen, 'hold')
        st = await state(pg)
        print('3 after hold adventure: introduced', ''.join(h for h,c in st['chars'].items() if c.get('intro')), 'units', st['units'])
        # 4 grown-ups
        await to_parent(pg)
        await pg.locator('details.pp summary').first.click(); await pg.wait_for_timeout(400)
        sec = pg.locator('.tutor-pace').first; await sec.scroll_into_view_if_needed()
        await pg.screenshot(path=f'{SH}/tu-parent.png')
        await sec.locator('select').select_option('1'); await pg.wait_for_timeout(300)
        print('4 after moving marker to か:', await sec.locator('.tutor-status').text_content())
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
