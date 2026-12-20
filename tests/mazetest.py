"""Rolls the ball through the real maze with a finger drag, cell by cell, to the correct exit (practice page)."""
import sys, collections
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766'
N = 7
ok_runs = 0
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    pg = ctx.new_page(); pg.goto(f'{BASE}/practice.html'); pg.wait_for_timeout(700)
    cdp = ctx.new_cdp_session(pg)
    def touch(kind, x=0, y=0):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [] if kind == 'touchEnd' else [{'x': x, 'y': y}]})
    for run in range(3):
        pg.locator('#list button', has_text='Marble maze').tap() if run == 0 else pg.locator('button', has_text='Play again').tap()
        pg.wait_for_timeout(600)
        walls = pg.evaluate('window.__practice.mounted()._walls')
        answer = pg.evaluate("document.querySelector('.manual') ? '' : ''")
        pg.locator('button', has_text="Show the helper's clue").tap(); pg.wait_for_timeout(200)
        exits = pg.locator('.stage .card b').all_inner_texts()
        # The answer is the exit whose label matches the trivia answer: read it via the plan in the page
        labels = exits
        cs = 1 / N
        def blocked(r, c, r2, c2):
            mx, my = ((c + c2) / 2 + 0.5) * cs, ((r + r2) / 2 + 0.5) * cs
            for x, y, w, h in walls:
                if x - 1e-6 <= mx <= x + w + 1e-6 and y - 1e-6 <= my <= y + h + 1e-6: return True
            return False
        corners = [(0, 0), (0, N - 1), (N - 1, 0), (N - 1, N - 1)]
        prev = {(3, 3): None}; q = collections.deque([(3, 3)])
        while q:
            r, c = q.popleft()
            for r2, c2 in [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)]:
                if 0 <= r2 < N and 0 <= c2 < N and (r2, c2) not in prev and not blocked(r, c, r2, c2):
                    prev[(r2, c2)] = (r, c); q.append((r2, c2))
        reach = [k in prev for k in corners]
        # find which corner is correct by asking the page which exit label equals the plan answer
        ans = pg.evaluate("(() => { const m = document.querySelector('.manual'); return m ? m.innerText : ''; })()")
        # try the correct one: the lock's p.a is not exposed, so test every corner path and stop at success
        arena = pg.locator('.stage div[style*="aspect-ratio:1"]').first.bounding_box()
        solved = False
        for ci, corner in enumerate(corners):
            # Route that never passes through another corner (each corner is an exit hole).
            others = set(corners) - {corner}
            prev = {(3, 3): None}; q = collections.deque([(3, 3)])
            while q:
                r, c = q.popleft()
                for r2, c2 in [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)]:
                    if 0 <= r2 < N and 0 <= c2 < N and (r2, c2) not in prev and (r2, c2) not in others and not blocked(r, c, r2, c2):
                        prev[(r2, c2)] = (r, c); q.append((r2, c2))
            if corner not in prev: print('  corner only reachable through another corner', corner); continue
            path = []; k = corner
            while k: path.append(k); k = prev[k]
            path.reverse()
            pts = [(arena['x'] + (c + 0.5) * cs * arena['width'], arena['y'] + (r + 0.5) * cs * arena['height']) for r, c in path]
            touch('touchStart', *pts[0])
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                for s in range(1, 7):
                    touch('touchMove', x0 + (x1 - x0) * s / 6, y0 + (y1 - y0) * s / 6); pg.wait_for_timeout(28)
                pg.wait_for_timeout(120)
            pg.wait_for_timeout(900); touch('touchEnd'); pg.wait_for_timeout(700)
            if 'Solved!' in pg.inner_text('body'): solved = True; print(f'run {run}: solved via {labels[ci]} after trying {ci + 1} corner(s); all corners reachable: {all(reach)}'); break
            pg.wait_for_timeout(3400)  # wrong-exit freeze + reset
        if solved: ok_runs += 1
        else: print(f'run {run}: NOT solved; reachable={reach}')
    print('MAZE RUNS SOLVED:', ok_runs, '/ 3')
    pg.screenshot(path='/tmp/maze-solved.png')
    b.close()
