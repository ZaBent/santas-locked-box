"""Simulated 4-player game in local test mode. Usage: python3 -I tests/playtest.py [players] [outdir]"""
import sys, os, time
from playwright.sync_api import sync_playwright
N = int(sys.argv[1]) if len(sys.argv) > 1 else 4
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/shots'
os.makedirs(OUT, exist_ok=True)
BASE = 'http://localhost:8765'
G = f'game=pt{int(time.time())}&family=demo&local=1'
NAMES = ['Dave', 'Aunt Jen', 'Grandma', 'Cousin Tyler', 'Sarah', 'Mike', 'Oma', 'PapPap', 'Kate']
errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context()
    host = ctx.new_page(); host.set_viewport_size({'width': 1200, 'height': 900})
    host.on('pageerror', lambda e: errors.append('host: ' + str(e)))
    host.goto(f'{BASE}/host.html?{G}')
    players = []
    for i in range(N):
        pg = ctx.new_page(); pg.set_viewport_size({'width': 390, 'height': 844})
        pg.on('pageerror', lambda e, i=i: errors.append(f'p{i}: {e}'))
        pg.on('console', lambda m, i=i: m.type == 'error' and errors.append(f'p{i} console: {m.text}'))
        pg.goto(f'{BASE}/index.html?{G}')
        pg.wait_for_selector('#name')
        if i == 0: pg.wait_for_timeout(600); pg.screenshot(path=f'{OUT}/01-join.png')
        pg.fill('#name', NAMES[i]); pg.click('button[type=submit]')
        players.append(pg)
    players[0].wait_for_timeout(700)
    players[0].screenshot(path=f'{OUT}/02-lobby.png')
    host.click('#draw'); host.wait_for_timeout(700)
    players[0].screenshot(path=f'{OUT}/03-team.png')
    host.click('#start'); host.wait_for_timeout(500)
    shot = 4
    seen = set()
    for rnd in range(40):
        progressed = False
        for i, pg in enumerate(players):
            if pg.locator('#key').count():
                continue
            # visit every face tab
            tabs = pg.locator('.tab')
            labels = [tabs.nth(k).inner_text() for k in range(tabs.count())] or ['only']
            for lab in labels:
                if pg.locator('#key').count(): break
                if lab != 'only':
                    if not pg.locator('.tab', has_text=lab.split('\n')[0]).count(): continue
                    if 'Manual' in lab:
                        pg.locator('.tab', has_text='Manual').click(); pg.wait_for_timeout(150)
                        key = f'manual-{i}'
                        if key not in seen:
                            seen.add(key); pg.screenshot(path=f'{OUT}/{shot:02d}-p{i}-manual.png', full_page=True); shot += 1
                        continue
                    pg.locator('.tab', has_text=lab.split('\n')[0]).first.click(); pg.wait_for_timeout(150)
                if pg.locator('.pane:visible #next').count():
                    pg.locator('.pane:visible #next').click(); pg.wait_for_timeout(150); progressed = True
                h2 = pg.locator('.pane:visible h2').first.inner_text() if pg.locator('.pane:visible h2').count() else ''
                if pg.locator('.pane:visible .stage').count() and h2 and h2 not in ('Still locked',) and 'fully open' not in h2:
                    key = f'{i}-{h2}'
                    if key not in seen:
                        seen.add(key); pg.wait_for_timeout(700)
                        pg.screenshot(path=f'{OUT}/{shot:02d}-p{i}-{h2.replace(" ", "_")}.png', full_page=True); shot += 1
                    pg.evaluate('window.__slb.testSolve()'); pg.wait_for_timeout(900)
                    if pg.locator('.pane:visible #next').count():
                        key2 = f'solved-{i}-{h2}'
                        if 'solved-shot' not in seen:
                            seen.add('solved-shot'); pg.screenshot(path=f'{OUT}/{shot:02d}-solved.png'); shot += 1
                        pg.locator('.pane:visible #next').click(); pg.wait_for_timeout(150)
                    progressed = True
        if all(pg.locator('#key').count() for pg in players):
            break
    players[0].wait_for_timeout(700); players[0].screenshot(path=f'{OUT}/{shot:02d}-core.png'); shot += 1
    for pg in players:
        box = pg.locator('#key').bounding_box()
        pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        pg.mouse.down()
    players[0].wait_for_timeout(3000)
    for pg in players: pg.mouse.up()
    players[0].wait_for_timeout(600)
    players[0].screenshot(path=f'{OUT}/{shot:02d}-finale.png'); shot += 1
    host.click('#ans'); host.wait_for_timeout(200)
    host.screenshot(path=f'{OUT}/{shot:02d}-host.png', full_page=True)
    done = all('The box is open' in pg.inner_text('body') for pg in players)
    print('FINISHED:', done)
    print('LOCK MOUNTS per player:', [pg.evaluate('window.__slb.mounts||0') for pg in players])
    print('ERRORS:', errors[:20])
    b.close()
