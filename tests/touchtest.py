"""Plays every lock with real touch input on an emulated phone (one player holds all four faces).
Usage: python3 -I tests/touchtest.py FAMILY [BASE_URL]"""
import sys, time, re
from playwright.sync_api import sync_playwright

FAM = sys.argv[1] if len(sys.argv) > 1 else 'demo'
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
    def touch(kind, x, y):
        pts = [] if kind == 'touchEnd' else [{'x': x, 'y': y}]
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': pts})
    def drag(points, hold_ms=0, step_ms=16):
        touch('touchStart', *points[0])
        for a, b in zip(points, points[1:]):
            for k in range(1, 9):
                touch('touchMove', a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8); pg.wait_for_timeout(step_ms)
        if hold_ms: pg.wait_for_timeout(hold_ms)
        touch('touchEnd', 0, 0)
    pg.fill('#name', 'Solo'); pg.locator('button[type=submit]').tap(); pg.wait_for_timeout(400)
    host.click('#draw'); host.wait_for_timeout(300); host.click('#start'); host.wait_for_timeout(300)
    host.click('#ans'); host.wait_for_timeout(300)
    ans = {}
    lines = host.inner_text('.team').split('\n')
    for i, l in enumerate(lines):
        if i + 1 < len(lines): ans[l.replace('✓ ', '').strip()] = lines[i + 1].strip()
    pg.wait_for_timeout(500)
    def tab(name):
        pg.locator('.tab', has_text=name).tap(); pg.wait_for_timeout(300)
    def solved():
        return pg.locator('.pane:visible #next').count() > 0
    def cont():
        pg.wait_for_timeout(1000)
        if solved(): pg.locator('.pane:visible #next').tap(); pg.wait_for_timeout(400); return True
        return False
    V = '.pane:visible '

    # A1 star: one continuous swipe through the studs
    tab('The Lid')
    path = [int(x) for x in re.findall(r'\d+', ans['Trace the star'])]
    pts = [center(pg.locator(V + f'button[data-n="{n}"]')) for n in path]
    print('STAR', ans.get('Trace the star'), path)
    for x, y in pts: pg.touchscreen.tap(x, y); pg.wait_for_timeout(150)
    pg.screenshot(path='/tmp/star-after.png')
    results['star taps'] = cont()

    # B1 ornament: press and hold 2.3s
    tab('The Front')
    drag([center(pg.locator(V + f'button[aria-label="Ornament {ans["Ornament hunt"]}"]'))], hold_ms=2400)
    results['ornament hold'] = cont()

    # C1 maze: drag the bell to the right exit
    tab('The Drawer')
    arena = pg.locator(V + '.stage div[style*="aspect-ratio:1"]').first
    b = arena.bounding_box()
    exits = pg.evaluate("[...document.querySelectorAll('.pane .stage div')].filter(d=>d.offsetParent).map(d=>d.innerText).filter(t=>t&&t.length<40&&!t.includes('\\n'))")
    i = exits.index(ans['Marble maze'])
    cx, cy = [(0.1, 0.1), (0.9, 0.1), (0.1, 0.9), (0.9, 0.9)][i]
    drag([(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2), (b['x'] + b['width'] * cx, b['y'] + b['height'] * cy)], hold_ms=2500)
    pg.wait_for_timeout(800); results['maze drag'] = cont()

    # D1 snow globe: rub back and forth, then tap the right number
    tab('The Base')
    g = pg.locator(V + '#globe'); gx, gy = center(g)
    drag([(gx - 90, gy), (gx + 90, gy)] * 6, step_ms=8)
    pg.wait_for_timeout(2600)
    pg.locator(V + '#nums button', has_text=re.compile('^' + ans['Snow globe'] + '$')).tap()
    results['globe rub + tap'] = cont()

    print('so far', results); pg.screenshot(path='/tmp/predial.png')
    # B3 secret drawer: swipe the right way (tilt is off in tests), then tap the key
    tab('The Front')
    pg.screenshot(path='/tmp/drawer-before.png')
    d = ans['Secret drawer']
    vec = {'left': (-150, 0), 'right': (150, 0), 'up': (0, -150), 'down': (0, 150)}[d.split('swipe ')[1].rstrip(')')]
    box = pg.locator(V + '.stage div[style*="aspect-ratio:1"]').first; bx2, by2 = center(box)
    wrong = (-vec[0], -vec[1])
    drag([(bx2, by2), (bx2 + wrong[0], by2 + wrong[1])]); pg.wait_for_timeout(400)
    results['drawer stays shut on wrong swipe'] = pg.locator(V + '#drawerkey').evaluate('k => getComputedStyle(k).opacity') == '0'
    drag([(bx2, by2), (bx2 + vec[0], by2 + vec[1])]); pg.wait_for_timeout(1200)
    pg.screenshot(path='/tmp/drawer-open.png')
    pg.locator(V + '#drawerkey').tap(); results['drawer swipe + key'] = cont()
    # A2 dial: tap arrows
    tab('The Lid')
    digits = ans['Family dial']
    for k, d in enumerate(digits):
        for _ in range(int(d)): pg.locator(V + f'button[aria-label="Dial {k + 1} up"]').tap()
    pg.locator(V + '#try').tap(); results['dial taps'] = cont()

    # A3 timeline (if present)
    if 'Family timeline' in ans:
        want = [x.strip() for x in ans['Family timeline'].split(',')]
        for target_i, name in enumerate(want):
            for _ in range(10):
                rows = pg.locator(V + '.card > div').all_inner_texts()
                names = [r.split('\n')[1].strip() if '\n' in r else r for r in rows]
                cur = next(k for k, r in enumerate(rows) if name in r)
                if cur == target_i: break
                pg.locator(V + f'button[aria-label="Move {name} up"]').tap()
        pg.locator(V + 'button', has_text='Check the order').tap(); results['timeline arrows'] = cont()

    # B2 wires: tap the right scissors
    tab('The Front')
    color = ans['Tangled lights'].split(' ')[0].lower()
    pg.locator(V + f'button[aria-label="Cut the {color} strand"]').tap(); pg.wait_for_timeout(600); results['wire cut'] = cont()

    # C2 2048: real swipes move tiles; then finish via test hook
    tab('The Drawer')
    board = pg.locator(V + '.stage > div').nth(0); bx, by = center(board)
    before = pg.evaluate("[...document.querySelectorAll('.pane .stage [role=img]')].filter(e=>e.offsetParent).map(e=>e.style.left+e.style.top).join()")
    moved = False
    for dx, dy in [(-120, 0), (0, 120), (120, 0), (0, -120)]:
        drag([(bx, by), (bx + dx, by + dy)])
        pg.wait_for_timeout(300)
        after = pg.evaluate("[...document.querySelectorAll('.pane .stage [role=img]')].filter(e=>e.offsetParent).map(e=>e.style.left+e.style.top).join()")
        if after != before: moved = True
        before = after
    results['2048 swipes move tiles'] = moved
    pg.screenshot(path='/tmp/board2048.png')
    pg.evaluate('window.__slb.testSolve()'); pg.wait_for_timeout(1200); cont()

    # D2 slider: tap every tile next to the gap, including whatever sits in the bottom-right corner
    tab('The Base')
    taps_ok = 0
    for _ in range(12):
        n0 = int(pg.locator(V + '#mv').inner_text())
        tiles = pg.locator(V + 'button[aria-label="Photo piece"]')
        # tap the first tile adjacent to the gap
        cand = pg.evaluate("""(() => { const bs=[...document.querySelectorAll('.pane button[aria-label="Photo piece"]')].filter(b=>b.offsetParent);
          const pos=bs.map(b=>[Math.round(parseFloat(b.style.left)/33.33), Math.round(parseFloat(b.style.top)/33.33)]);
          const occ=new Set(pos.map(p=>p.join()));
          let gap; for(let x=0;x<3;x++)for(let y=0;y<3;y++) if(!occ.has(x+','+y)) gap=[x,y];
          const adj=pos.map((p,i)=>[i,Math.abs(p[0]-gap[0])+Math.abs(p[1]-gap[1])===1]).filter(a=>a[1]).map(a=>a[0]);
          return adj[Math.floor(Math.random()*adj.length)]; })()""")
        tiles.nth(cand).tap(); pg.wait_for_timeout(200)
        if int(pg.locator(V + '#mv').inner_text()) == n0 + 1: taps_ok += 1
    results['slider taps (12/12)'] = taps_ok == 12
    pg.evaluate('window.__slb.testSolve()'); pg.wait_for_timeout(2200); cont()

    # Core: one finger holds the key
    pg.wait_for_timeout(500)
    k = pg.locator('#key'); kx, ky = center(k)
    drag([(kx, ky)], hold_ms=2800); pg.wait_for_timeout(800)
    results['core hold -> finale'] = 'The box is open' in pg.inner_text('body')
    pg.screenshot(path=f'/tmp/touch-{FAM}-finale.png')
    print(FAM, results)
    print('PAGE ERRORS:', errs)
    br.close()
