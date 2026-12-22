import sys, asyncio
from playwright.async_api import async_playwright
async def main(url, out, w=2560, h=2200):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width':w,'height':h})
        msgs=[]
        pg.on('console', lambda m: msgs.append(m.text))
        pg.on('pageerror', lambda e: msgs.append('ERR '+str(e)))
        await pg.goto(url)
        await pg.wait_for_function("document.title==='done'", timeout=30000)
        await pg.screenshot(path=out)
        print('\n'.join(msgs[:20]))
        await b.close()
asyncio.run(main(sys.argv[1], sys.argv[2]))
