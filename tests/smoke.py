# Short smoke test for CI: the app starts, a new player can be made, and the main screens open
# without a script error. Needs the repo root served on port 8765.
import asyncio, sys
from playwright.async_api import async_playwright

URL = 'http://localhost:8765/?live'

async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await (await b.new_context(viewport={'width': 1280, 'height': 800})).new_page()
        pg.set_default_timeout(15000)
        pg.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
        await pg.goto(URL); await pg.wait_for_timeout(1200)
        await pg.click('text=New player'); await pg.fill('.name-input', 'Kai'); await pg.click('text=Start!')
        await pg.locator('.screen.home').wait_for()
        for tile in ['My Hiragana', 'Collections', 'Room', 'Journey']:
            await pg.click(f'.home-tile >> text={tile}'); await pg.wait_for_timeout(800)
            await pg.locator('.back').first.click(); await pg.locator('.screen.home').wait_for()
        await pg.click('.adventure'); await pg.locator('.view').first.wait_for()
        print('opened: home, My Hiragana, Collections, Room, Journey, an Adventure')
        await b.close()
    if errors:
        print('ERRORS'); print('\n'.join(errors)); sys.exit(1)
    print('Smoke test passed.')

asyncio.run(main())
