import asyncio, json, os
os.environ.setdefault('MISS', '0.25')
from playwright.async_api import async_playwright
import run
from backup_test import to_parent
SH='shots'; errs=run.errors
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(15000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/?live'); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        await pg.evaluate("""async () => { const L = await import('./js/learn.js');
          const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); const p = st.profiles[0];
          p.units = {}; p.chars = {};
          for (const u of L.UNITS) { if (u.row >= 4) break; p.units[u.id] = 3;
            u.chars.forEach((h, k) => { p.trophies = p.trophies || {}; p.trophies[h] = 3; p.chars[h] = { hear: .5 + k * .1, read: .7, write: .6, intro: Date.now() - 20*864e5, last: Date.now() - 2*864e5, seen: 30, step: 8, prog: 0, cnt: {} }; }); }
          p.rowTrophies = {}; L.ROW_CHARS.forEach((r, ri) => { if (L.rowComplete(p, ri)) p.rowTrophies[r.id] = true; });
          p.mixups = { 'さ|ち': { n: 3, last: Date.now() }, 'き|さ': { n: 2, last: Date.now() } };
          p.days = {}; for (let d = 1; d < 14; d += 2) { const t = new Date(Date.now() - d * 864e5); const k = t.toISOString().slice(0, 10); p.days[k] = { s: 300 + d * 60, games: 4, right: 30, slips: 3 }; }
          p.stamps = [{ date: Date.now() - 2 * 864e5, ch: 'あ' }];
          localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }""")
        await pg.reload(); await pg.wait_for_timeout(1000)
        await pg.screenshot(path=f'{SH}/p-home-review.png')
        print('preview:', await pg.locator('.review-note').text_content() if await pg.locator('.review-note').count() else None)
        seen=set()
        if not os.environ.get('SKIP_ADV'): await run.adventure(pg, seen, 'rv')
        st = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0]")
        print('reviewDay', st.get('reviewDay'), 'journeySeen', st.get('journeySeen'))
        print('iv', {h:(c.get('iv'), bool(c.get('rvAt'))) for h,c in st['chars'].items() if c.get('rvAt')})
        print('mixups', st.get('mixups'))
        print('today', st['days'].get(max(st['days'])))
        await pg.wait_for_timeout(500)
        print('preview after:', await pg.locator('.review-note').count())
        # second adventure same day: no review
        await to_parent(pg)
        await pg.locator('.pp-progress').first.click(); await pg.wait_for_timeout(800)
        await pg.screenshot(path=f'{SH}/p-progress.png', full_page=True)
        await pg.click('text=Practise these'); await pg.wait_for_timeout(1000)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0]")
        print('dojoSel', st.get('dojoSel'), 'screen', await pg.evaluate("document.querySelector('.screen').className"))
        await pg.screenshot(path=f'{SH}/p-dojo.png')
        await b.close()
    print('ERRORS', errs)
asyncio.run(main())
