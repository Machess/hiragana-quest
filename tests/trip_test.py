import asyncio, json, os, sys
os.environ.setdefault('MISS', '0')
from playwright.async_api import async_playwright
import run
SH='shots'; errs=run.errors
SETUP = """async ([done, extra]) => { const L = await import('./js/learn.js');
  const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); const p = st.profiles[0];
  p.units = {}; p.chars = {}; p.trophies = {};
  L.UNITS.slice(0, done).forEach((u) => { p.units[u.id] = 3;
    u.chars.forEach((h) => { p.trophies[h] = 3; p.chars[h] = { hear: .9, read: .9, write: .9, intro: Date.now() - 30*864e5, last: Date.now() - 864e5, rvAt: Date.now(), iv: 9, seen: 30, step: 8, prog: 0, cnt: {} }; }); });
  p.rowTrophies = {}; L.ROW_CHARS.forEach((r, ri) => { if (L.rowComplete(p, ri)) p.rowTrophies[r.id] = true; });
  delete p.journeySeen; delete p.arrived;
  eval(extra);
  localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }"""
async def state(pg): return await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0]")
async def setup(pg, done, extra=''):
    await pg.evaluate(SETUP, [done, extra]); await pg.reload(); await pg.wait_for_timeout(1000)
async def J(pg, expr): return await pg.evaluate(f"(async()=>{{const J=await import('./js/journey.js');const S=await import('./js/store.js');const p=S.profiles()[0];return {expr}}})()")
async def plan(pg): return await pg.evaluate("(async()=>{const X=await import('./js/session.js');const S=await import('./js/store.js');const pl=X.planAdventure(S.profiles()[0]);return pl.steps.map(s=>s.type+(s.h?':'+s.h:'')).join(' ')+(pl.arrival?' [ARRIVAL '+pl.arrival.stop.id+']':'')})()")
async def main(which):
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(20000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(1000)
        if 'A' in which:   # brand new player
            await pg.screenshot(path=f'{SH}/t-home-new.png')
            print('A city', await J(pg, "J.currentCity(p).stop.id"), '| plan:', await plan(pg))
        if 'B' in which:   # just finished the さ row: travel, then arrival day in Kyoto
            await setup(pg, 9, "p.journeySeen = 2;")
            print('B pos', await J(pg, "J.position(p)"), 'arrival', await J(pg, "!!J.arrivalDue(p)"))
            await pg.screenshot(path=f'{SH}/t-home-arrive.png')
            print('B plan:', await plan(pg))
            await pg.click('.adv-city'); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'{SH}/t-ticket.png')
            await pg.click('text=All aboard!'); await pg.wait_for_timeout(3500)
            await pg.screenshot(path=f'{SH}/t-travel.png')
            await pg.click('.jr-card >> text=Next', timeout=30000); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'{SH}/t-journey-kyoto.png')
            await pg.click('.back'); await pg.wait_for_timeout(800)
            seen=set(); await run.adventure(pg, seen, 'arr')
            st = await state(pg)
            print('B arrived', st.get('arrived'), 'last stamp', st['stamps'][-1], 'introduced ta?', 'た' in st['chars'])
            print('B next plan:', await plan(pg))
            await pg.screenshot(path=f'{SH}/t-home-after-arrive.png')
        if 'C' in which:   # partway into the た row: no arrival day
            await setup(pg, 9, "p.units['ta0']=1; ['た','ち'].forEach(h=>p.chars[h]={intro:Date.now(),step:2,hear:.3,read:.3,write:.3,cnt:{}}); p.journeySeen=3;")
            print('C arrival', await J(pg, "!!J.arrivalDue(p)"), '| plan:', await plan(pg))
        if 'D' in which:   # just finished わ: home + bullet train to Nagoya, arrival there
            await setup(pg, 28, "p.journeySeen = 9;")
            print('D pos', await J(pg, "J.position(p)"), 'arrival', await J(pg, "JSON.stringify(J.arrivalDue(p)&&J.arrivalDue(p).prev)"))
            print('D plan:', await plan(pg))
            await pg.click('.home-tile >> text=Journey'); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'{SH}/t-ticket-home.png')
            await pg.click('text=All aboard!'); await pg.wait_for_timeout(1000)
            await pg.click('.jr-card >> text=Next', timeout=30000); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'{SH}/t-ticket-bullet.png')
            await pg.click('text=All aboard!'); await pg.wait_for_timeout(3600)
            await pg.screenshot(path=f'{SH}/t-trip2-travel.png')
            await pg.click('.jr-card >> text=Next', timeout=30000); await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'{SH}/t-trip2.png')
            await pg.click('.jr-tab >> text=Trip 1'); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f'{SH}/t-trip1-done.png')
            await pg.click('.back'); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f'{SH}/t-home-nagoya.png')
        if 'E' in which:   # on the marks path already (が ざ だ done), first time seeing the Journey
            await setup(pg, 32, "")
            print('E pos', await J(pg, "J.position(p)"), 'arrival', await J(pg, "!!J.arrivalDue(p)"), '| plan:', await plan(pg))
            await pg.click('.home-tile >> text=Journey'); await pg.wait_for_timeout(1500)
            print('E screen', await pg.evaluate("document.querySelector('.screen').className"))
            await pg.click('text=All aboard!'); await pg.wait_for_timeout(3600)
            await pg.click('.jr-card >> text=Next', timeout=30000); await pg.wait_for_timeout(1000)
            await pg.screenshot(path=f'{SH}/t-trip2-osaka.png')
            print('E seen', (await state(pg)).get('journeySeen'))
        if 'F' in which:   # stamp rally
            await setup(pg, 32, "p.journeySeen=12; p.stamps=[{date:Date.now()-3e8,h:'あ'},{date:Date.now()-2e8,h:'か',city:'fuji'},{date:Date.now()-1e8,h:'が',city:'nagoya'},{date:Date.now(),h:'だ',city:'osaka'},{date:Date.now(),h:'だ',city:'nara'},{date:Date.now(),h:'だ',city:'hokkaido'}];")
            await pg.click('.home-tile >> text=Collections'); await pg.wait_for_timeout(500); await pg.click('text=🔴 Stamps'); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f'{SH}/t-stampcard.png')
            await pg.click('text=🗾 Rally'); await pg.wait_for_timeout(800)
            await pg.screenshot(path=f'{SH}/t-rally.png')
        await b.close()
    print('ERRORS', errs[:10])
if __name__ == "__main__": asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "ACDEF"))
