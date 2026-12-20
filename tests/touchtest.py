"""Plays every puzzle with real touch input on an emulated phone (one player holds all four sides).
Usage: python3 -I tests/touchtest.py FAMILY [BASE_URL]"""
import sys, time, re
from playwright.sync_api import sync_playwright

FAM = sys.argv[1] if len(sys.argv) > 1 else 'test'
BASE = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8766'
G = f'game=touch{int(time.time())}&family={FAM}&local=1'
results = {}

def center(loc):
    b = loc.bounding_box(); return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2

with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
    host = ctx.new_page(); host.goto(f'{BASE}/host.html?{G}')
    pg = ctx.new_page(); pg.goto(f'{BASE}/index.html?{G}')
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    cdp = ctx.new_cdp_session(pg)
    def touch(kind, x=0, y=0):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]})
    def drag(points, hold_ms=0, step_ms=16):
        touch('touchStart', *points[0])
        for a, b in zip(points, points[1:]):
            for k in range(1, 9):
                touch('touchMove', a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8); pg.wait_for_timeout(step_ms)
        if hold_ms: pg.wait_for_timeout(hold_ms)
        touch('touchEnd')
    pg.fill('#name', 'Solo'); pg.locator('button[type=submit]').tap(); pg.wait_for_timeout(400)
    host.click('#draw'); host.wait_for_timeout(300); host.click('#start'); host.wait_for_timeout(300)
    host.click('#ans'); host.wait_for_timeout(300)
    ans = {}
    lines = host.inner_text('.team .ans').split('\n')
    for i in range(0, len(lines) - 1, 2):
        ans[lines[i].replace('✓ ', '').split(': ', 1)[-1].strip()] = lines[i + 1].strip()
    pg.wait_for_timeout(500)
    pg.screenshot(path=f'/tmp/touch-{FAM}-intro.png', full_page=True)
    results['intro shown'] = pg.locator('#go').count() == 1
    pg.wait_for_timeout(800); pg.locator('#go').tap(); pg.wait_for_timeout(500)
    V = '.pane:visible '
    def tab(name):
        pg.locator('.tab', has_text=name).first.tap(); pg.wait_for_timeout(300)
    def cont():
        pg.wait_for_timeout(1000)
        if pg.locator(V + '#next').count(): pg.locator(V + '#next').tap(); pg.wait_for_timeout(400); return True
        return False

    # Front panel: star, tap word studs in order
    tab('The Front')
    for w in [x.strip() for x in ans['Golden charms'].split('→')]:
        pg.locator(V + f'button[aria-label="Charm {w}"]').tap(); pg.wait_for_timeout(150)
    results['star word taps'] = cont()
    # Right panel: ornament hold
    tab('The Right')
    drag([center(pg.locator(V + f'button[aria-label="Ornament {ans["Ornament hunt"]}"]'))], hold_ms=2400)
    results['ornament hold'] = cont()
    # Back panel: light-up sequence, watch then tap following the manual's rule (from the host key)
    tab('The Back')
    rule = ans['Light-up sequence'].lower().split()
    rounds = pg.evaluate('window.__lightsRounds')
    pg.locator(V + 'button', has_text='Play the lights').first.tap()
    for rnd, seqr in enumerate(rounds):
        pg.wait_for_timeout(500 + len(seqr) * 650 + 400)
        for c in seqr:
            c = c.lower()
            if rule[0] == 'skip' and c == rule[1]: continue
            if rule[0] == 'tap' and c == rule[3]: c = rule[1]
            pg.locator(V + f'button[aria-label="{c.capitalize()} light"]').tap(); pg.wait_for_timeout(150)
        if rnd < 2: pg.wait_for_timeout(1300)
    results['light sequence'] = cont()
    # Left panel: snow globe rub + tap the word
    tab('The Left')
    gx, gy = center(pg.locator(V + '#globe'))
    for _ in range(4):
        drag([(gx - 90, gy), (gx + 90, gy)] * 6, step_ms=8); pg.wait_for_timeout(2600)
        if pg.evaluate("getComputedStyle(document.querySelector('.pane:not([style*=\"none\"]) #nums button')).pointerEvents") == 'auto': break
    pg.locator(V + '#nums button', has_text=ans['Snow globe']).first.tap()
    results['globe rub + word'] = cont()
    pg.screenshot(path=f'/tmp/touch-{FAM}-after-panels.png')
    # Right drawer: 2048 swipes move tiles, then finish by hook
    tab('The Right')
    board = pg.locator(V + '.stage > div').nth(0); bx, by = center(board)
    q = "[...document.querySelectorAll('.pane .stage [role=img]')].filter(e=>e.offsetParent).map(e=>e.style.left+e.style.top).join()"
    before = pg.evaluate(q); moved = False
    for dx, dy in [(-120, 0), (0, 120), (120, 0), (0, -120)]:
        drag([(bx, by), (bx + dx, by + dy)]); pg.wait_for_timeout(300)
        after = pg.evaluate(q); moved = moved or after != before; before = after
    results['2048 swipes'] = moved
    pg.evaluate('window.__slb.testSolve()'); pg.wait_for_timeout(1200); cont()
    # Back drawer: maze (real steering is in tests/mazetest.py)
    tab('The Back'); pg.evaluate('window.__slb.testSolve()'); pg.wait_for_timeout(900); results['maze (hook)'] = cont()
    # Left drawer: picture slider taps
    tab('The Left')
    ok = 0
    for _ in range(10):
        n0 = int(pg.locator(V + '#mv').inner_text())
        cand = pg.evaluate("""(() => { const bs=[...document.querySelectorAll('.pane button[aria-label="Photo piece"]')].filter(b=>b.offsetParent);
          const pos=bs.map(b=>[Math.round(parseFloat(b.style.left)/33.33), Math.round(parseFloat(b.style.top)/33.33)]);
          const occ=new Set(pos.map(p=>p.join())); let gap; for(let x=0;x<3;x++)for(let y=0;y<3;y++) if(!occ.has(x+','+y)) gap=[x,y];
          const adj=pos.map((p,i)=>[i,Math.abs(p[0]-gap[0])+Math.abs(p[1]-gap[1])===1]).filter(a=>a[1]).map(a=>a[0]);
          return adj[Math.floor(Math.random()*adj.length)]; })()""")
        pg.locator(V + 'button[aria-label="Photo piece"]').nth(cand).tap(); pg.wait_for_timeout(180)
        ok += int(pg.locator(V + '#mv').inner_text()) == n0 + 1
    results['picture slider taps'] = ok == 10
    pg.evaluate('window.__slb.testSolve()'); pg.wait_for_timeout(2200); cont()
    # Front drawer: tangled lights, plug in the strand all clues point to
    tab('The Front')
    num = ans['Tangled lights'].split(' ')[1]
    pg.screenshot(path=f'/tmp/touch-{FAM}-wires.png', full_page=True)
    pg.locator(V + f'button[aria-label="Plug in strand {num}"]').tap(); pg.wait_for_timeout(600); cont(); pg.wait_for_timeout(600)
    results['plug in -> lid'] = pg.locator('button[aria-label="Dial 1 up"]:visible').count() > 0
    # Lid finale: family dial
    pg.wait_for_timeout(800)
    lid = ans['The Lid'].split(' ')[0]
    for k, d in enumerate(lid):
        for _ in range(int(d)): pg.locator(f'button[aria-label="Dial {k + 1} up"]').tap()
    pg.screenshot(path=f'/tmp/touch-{FAM}-lid.png')
    pg.locator('#try').tap(); pg.wait_for_timeout(1500)
    results['lid dial -> finale'] = 'The box is open' in pg.inner_text('body')
    pg.screenshot(path=f'/tmp/touch-{FAM}-finale.png')
    print(FAM, results)
    print('PAGE ERRORS:', errs)
    br.close()
