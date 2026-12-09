import asyncio, os
os.environ.setdefault('MISS','0')
from playwright.async_api import async_playwright
from trip_test import setup, plan, state
import run
SH='shots'; errs=run.errors
NU = "(async()=>{const L=await import('./js/learn.js');const S=await import('./js/store.js');const p=S.profiles()[0];const n=L.nextUnit(p);return JSON.stringify({unit:n.unit&&n.unit.id,hold:!!n.hold,catchup:!!n.catchup,rowDay:n.rowDay&&n.rowDay.row,stages:L.ROW_CHARS.slice(0,5).map((r,i)=>L.rowStage(p,i)).join('')})})()"
# the kids' situation: あい うえ gold, お L2, かき L2, さし L2, たち L1, tutor at た
KIDS = """p.units={a0:3,a1:3,a2:2,ka0:2,sa0:2,ta0:1}; const ch=(h,st)=>p.chars[h]={intro:Date.now()-10*864e5,last:Date.now()-864e5,step:st,hear:.7,read:.7,write:.6,seen:20,cnt:{}};
  ['あ','い','う','え'].forEach(h=>ch(h,8)); ['お','か','き','さ','し'].forEach(h=>ch(h,5)); ['た','ち'].forEach(h=>ch(h,3));
  p.tutorRow=3; p.journeySeen=0; p.trophies={}; p.rowTrophies={}; delete p.rowStages; delete p.rowStagesSeeded;"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(20000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        await pg.evaluate("""async (extra) => { const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); const p = st.profiles[0]; p.chars={}; eval(extra); localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }""", KIDS)
        await pg.reload(); await pg.wait_for_timeout(1000)
        print('kids now', await pg.evaluate(NU), '|', await plan(pg))
        await pg.screenshot(path=f'{SH}/rw-home.png')
        seen=set(); await run.adventure(pg, seen, 'rowday')
        st = await state(pg)
        print('after row day: units', st['units'], 'journeySeen', st.get('journeySeen'), 'rowStages', st.get('rowStages'))
        print('next', await pg.evaluate(NU), '|', await plan(pg))
        await pg.screenshot(path=f'{SH}/rw-home-after.png')
        await pg.click('.home-tile >> text=Collections'); await pg.wait_for_timeout(800)
        await pg.screenshot(path=f'{SH}/rw-trophies.png')
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
