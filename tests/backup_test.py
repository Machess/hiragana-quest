import asyncio, json
from playwright.async_api import async_playwright
async def to_parent(pg):
    await pg.goto('http://localhost:8765/'); await pg.wait_for_timeout(700)
    if await pg.locator('.screen.sleep').count(): await pg.click('text=Change player'); await pg.wait_for_timeout(300)  # daily limit reached
    if await pg.locator('.back').count(): await pg.locator('.back').first.click(); await pg.wait_for_timeout(300)
    btn = pg.locator('.parent-corner .hold-btn').first; bb = await btn.bounding_box()
    await pg.mouse.move(bb['x']+20, bb['y']+10); await pg.mouse.down(); await pg.wait_for_timeout(2600); await pg.mouse.up(); await pg.wait_for_timeout(500)
async def main():
    errs=[]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width':1280,'height':800}, accept_downloads=True)
        pg = await ctx.new_page(); pg.set_default_timeout(15000); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://localhost:8765/'); await pg.wait_for_timeout(500)
        await pg.evaluate("""() => localStorage.setItem('hiraganaQuest.v1', JSON.stringify({ profiles: [
          { id: 'pA', name: 'Aiko', avatar: '🐼', color: '#2a9d8f', chars: { 'あ': { intro: 1, step: 3 } }, trophies: {}, rowTrophies: {}, stamps: [{date: 1}], coins: 120 },
          { id: 'pB', name: 'Ben', avatar: '🦊', color: '#e76f51', chars: {}, trophies: {}, rowTrophies: {}, stamps: [], coins: 5 } ], settings: { volume: 0.7 }, lastProfileId: null }))""")
        await to_parent(pg)
        await pg.screenshot(path='shots/backup-section.png', full_page=True)
        async with pg.expect_download() as dl:
            await pg.click('text=Back up now')
        d = await dl.value; path = '/tmp/hq-backup.json'; await d.save_as(path)
        data = json.load(open(path)); print('file', d.suggested_filename, 'players', [x['name'] for x in data['state']['profiles']])
        print('status:', await pg.inner_text('.card-sec:has-text("Backup") .small >> nth=-1'))
        # damage: Aiko loses koban, Ben deleted, Cara added
        await pg.evaluate("""() => { const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); st.profiles = [ { ...st.profiles[0], coins: 0, chars: {} },
           { id: 'pC', name: 'Cara', avatar: '🐰', chars: {}, trophies: {}, rowTrophies: {}, stamps: [], coins: 9 } ]; localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }""")
        await to_parent(pg)
        await pg.set_input_files('input[type=file]', path); await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/backup-restore.png')
        hb = pg.locator('.modal .hold-btn'); bb = await hb.bounding_box()
        await pg.mouse.move(bb['x']+20, bb['y']+10); await pg.mouse.down(); await pg.wait_for_timeout(1800); await pg.mouse.up(); await pg.wait_for_timeout(1500)
        st = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1'))")
        print('after restore:', [(x['name'], x.get('coins'), len(x['chars'])) for x in st['profiles']], 'lastBackup set', bool(st.get('lastBackup')))
        # a wrong file
        await to_parent(pg)
        open('/tmp/bad.json','w').write('{"hello": 1}')
        await pg.set_input_files('input[type=file]', '/tmp/bad.json'); await pg.wait_for_timeout(400)
        print('bad file:', await pg.inner_text('.card-sec:has-text("Backup") .row-btns .small'))
        await b.close()
    print('ERRORS', errs)
if __name__ == "__main__": asyncio.run(main())
