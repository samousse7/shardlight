import sys, asyncio, json
from playwright.async_api import async_playwright
# usage: play.py script.json  -> list of steps: ["wait",s] ["tap",x,y] ["shot",name] ["eval",js] ["key",k]
async def main(steps, w=1280, h=720):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':w,'height':h})
        errs=[]
        pg.on('console', lambda m: errs.append(m.type+': '+m.text) if m.type in ('error','warning') and 'Failed to load resource' not in m.text else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        await pg.goto('http://localhost:8765/index.html')
        await pg.wait_for_function("window.GAME!==undefined", timeout=20000)
        await pg.add_script_tag(path='/home/claude/shardlight/tests/helpers.js')
        for st in steps:
            k=st[0]
            if k=='wait': await pg.wait_for_timeout(int(st[1]*1000))
            elif k=='tap': await pg.mouse.click(st[1], st[2])
            elif k=='shot': await pg.screenshot(path=f'/tmp/{st[1]}.png')
            elif k=='eval':
                r = await pg.evaluate(st[1]); 
                if r is not None: print('EVAL', st[1][:60], '=>', json.dumps(r)[:600])
            elif k=='key': await pg.keyboard.press(st[1])
            elif k=='until':
                ok=False
                for _ in range(int(st[2]*10)):
                    if await pg.evaluate(st[1]): ok=True; break
                    await pg.wait_for_timeout(100)
                print('UNTIL', st[1][:70], 'OK' if ok else 'TIMEOUT')
            elif k=='keydown': await pg.keyboard.down(st[1])
            elif k=='keyup': await pg.keyboard.up(st[1])
        print('\n'.join(errs[:30]) or 'no errors')
        await b.close()
asyncio.run(main(json.load(open(sys.argv[1])), *(map(int,sys.argv[2:4]) if len(sys.argv)>3 else [])))
