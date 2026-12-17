# Santa's Locked Box — setup guide

Everything is built. You need to do three things: put it online, turn on syncing, and fill in the family answers. Plan on about 45 minutes total.

## 1. Put it online (GitHub Pages, free, ~15 min)

1. Sign in at github.com (or create an account).
2. Click **New repository**. Name it `santas-locked-box`, set it to **Public**, and click **Create repository**.
3. On the new repo page, click **uploading an existing file**. Drag in **everything inside this folder** (index.html, host.html, css, js, content, tests, SETUP.md). Click **Commit changes**.
4. Go to **Settings → Pages**. Under "Branch", pick **main** and **/ (root)**, then **Save**.
5. After a minute, your site is at `https://YOUR-USERNAME.github.io/santas-locked-box/`.

**Try it right away, before Firebase:** open these in one browser on your laptop, each in its own tab:
- HQ: `.../host.html?family=demo&local=1`
- Players: `.../index.html?family=demo&local=1` (open 4 tabs, join with 4 names)

Local mode only syncs tabs inside one browser. It's for testing, not for the party.

## 2. Turn on syncing (Firebase, free, ~15 min)

1. Go to console.firebase.google.com and sign in with a Google account.
2. **Create a project** (name: `santas-locked-box`). You can turn Google Analytics off.
3. In the left menu: **Build → Realtime Database → Create database**. Pick the US location, then **Start in test mode**.
4. Open the **Rules** tab, replace everything with this, and click **Publish**:
   ```json
   { "rules": { "games": { ".read": true, ".write": true } } }
   ```
   (Test mode expires after 30 days; these rules don't. Only game data lives here: first names and puzzle progress.)
5. Click the gear icon → **Project settings** → scroll to "Your apps" → click the **</>** (web) icon → register an app (any nickname, no hosting).
6. Firebase shows a `firebaseConfig` block. Copy its values into `js/config.js` — `apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`. If `databaseURL` isn't shown, copy it from the top of the Realtime Database page (it looks like `https://santas-locked-box-default-rtdb.firebaseio.com`).
7. Upload the changed `js/config.js` to GitHub (open the file in the repo → pencil icon → paste → Commit).

Now the game syncs across everyone's phones, on Wi-Fi or cell data.

## 3. Fill in the family answers (~15 min)

Edit `content/mittelman.json` (in GitHub: open it → pencil icon). Replace every `TODO`:

- `"years"` — 4-digit numbers for the dial lock. Replace `[MOM]` and `[DAD]` with the names people actually use.
- `"smallNumbers"` — numbers 0–99 for the hidden knot.
- `"choices"` — PapPap's first car, plus 3 believable wrong answers. It becomes one team's marble-maze exits.
- `"photos"` — optional. Upload a photo into `content/photos/` named `mittelman-1.jpg` (square-ish works best), then fill in who it is and 3 wrong names. With no photo, the game uses a built-in Christmas picture.
- `"lockboxCode"` — the code shown when a team opens the box. Use your lockbox's code, or keep `1225`.
- `"finalMessage"` — what winners see.

**More questions = more variety.** Each lock needs one question per team so teams can't overhear each other. With 4 teams, aim for 4 years and 4 small numbers. If you have fewer, teams share questions (fine if they're in separate rooms).

HQ shows a warning while any `TODO` is left.

For your own family, copy `mittelman.json` to `content/yourname.json`, edit it, and use `family=yourname` in the links below.

## On game day

1. On a laptop hooked to the TV, open: `https://YOUR-USERNAME.github.io/santas-locked-box/host.html?family=mittelman&game=mittelman`
2. Everyone scans the QR code on the TV and types their name.
3. Click **Draw teams**. Phones show each person's team and face of the box. Have everyone tap **Calibrate** (this turns on tilt and shake on iPhones).
4. Click **Start the game**.
5. **Show answers** on HQ lets you give hints if a team is stuck.
6. When a team finishes, HQ shows their place and time.

Use a new `game=` name for each gathering (e.g. `game=mittelman2`), or press **Reset game** to start fresh.

## Good to know

- A phone that locks or refreshes rejoins automatically, back where it was (a puzzle in progress restarts).
- If someone's phone dies, have them rejoin on another phone with the **same name**.
- Every solved lock shows a **gift tag** word. If a teammate's next lock won't open because of a connection hiccup, typing that word opens it.
- Sound can be muted from the speaker button on each phone.
- Teams are 4 players; groups that don't divide evenly get teams of 3, where one person runs two faces with a tab switch.

## For later (Claude Code)

`tests/playtest.py` plays a whole game with simulated players and saves screenshots. The design for the full version (ornament lights, music box, gift-tag cipher, family timeline) is in the canvas. Each new lock is one file in `js/locks/` plus an entry in `DEFAULT_LAYOUT` in `js/content.js`.
