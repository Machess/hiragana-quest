import asyncio
from playwright.async_api import async_playwright
URL='http://localhost:8765/'
errors=[]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await (await b.new_context(viewport={'width':1280,'height':800})).new_page()
        pg.set_default_timeout(15000)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(600)
        await pg.click('text=New player'); await pg.fill('.name-input','Sora'); await pg.click('text=Start!'); await pg.wait_for_timeout(800)
        await pg.evaluate("() => { const st = JSON.parse(localStorage.getItem('hiraganaQuest.v1')); const p = st.profiles[0]; p.coins = 1300; p.owned = ['h-straw','c-sakura']; p.look = { hat: 'h-straw', color: 'c-sakura' }; localStorage.setItem('hiraganaQuest.v1', JSON.stringify(st)); }")
        await pg.reload(); await pg.wait_for_timeout(900)
        await pg.click('.home-tile >> text=Room'); await pg.wait_for_timeout(900)  # the wardrobe lives in Mochi's Room
        await pg.click('text=Dressing Room'); await pg.wait_for_timeout(600)
        await pg.click('.dr-tab >> text=Costumes'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/costume-shelf.png')
        for k in ['k-samurai', 'k-chef', 'k-ninja']:
            await pg.locator(f'.dr-card[data-id="{k}"]').dispatch_event('pointerdown'); await pg.wait_for_timeout(300)
            await pg.locator(f'.dr-card[data-id="{k}"]').dispatch_event('pointerup'); await pg.wait_for_timeout(300)
            await pg.locator('.dr-actions .buy').click(); await pg.wait_for_timeout(300)
            await pg.click('.modal >> text=Buy!'); await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'shots/costume-{k}.png')
        look = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0].look")
        coins = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0].coins")
        print('look after buying', look, 'coins', coins)
        await pg.click('.back'); await pg.wait_for_timeout(250); await pg.screenshot(path='shots/costume-home-enter.png')
        await pg.wait_for_timeout(1600); await pg.screenshot(path='shots/costume-home.png')
        await pg.click('text=Dressing Room'); await pg.wait_for_timeout(500)
        await pg.click('text=Plain Mochi'); await pg.wait_for_timeout(800)
        look = await pg.evaluate("JSON.parse(localStorage.getItem('hiraganaQuest.v1')).profiles[0]")
        print('after plain:', look['look'], 'owned', look['owned'])
        await pg.screenshot(path='shots/costume-plain.png')
        await b.close()
    print('ERRORS', errors)
asyncio.run(main())
