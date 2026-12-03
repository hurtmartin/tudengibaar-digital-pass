# Tudengibaar digital pass

The phone-first web app for **Tudengibaar: Börsibaar X Kosmos**. Guests open it on their own phones during the party for three activities:

| Activity | Route | What it is |
|---|---|---|
| Music bingo | `/bingo` | A 4×4 card of songs. Mark songs as they play; a diagonal, the four corners or a full card is bingo. |
| Outfit contest | `/contest` | Sign up your costume in a Google Form until it closes; a jury picks the top 3, and admins type them in on `/admin` and publish them as a podium. |
| Planet chase | `/chase` | 8 planets, one after another. Find each planet's riddle at the venue and type in the answer to unlock the next. |

The home page (`/`) links to all three, each with an icon (placeholders in `react/src/components/home/icons.jsx`). The timed events (bingo, Longeropong) show their start time and floor, e.g. `22:15 · 1. korrus`. They don't end by the clock: an admin ends each one on the admin page, and the cards follow, in the night's order:

| Card | Shows |
|---|---|
| Not started, or the event before it still runs | start time and floor, no chip |
| The event before it ended, its start time not reached yet | **Varsti** chip |
| Running: the event before it ended and its start time passed (bingo: just its start time) | **Nüüd** chip, until an admin ends it |
| Ended by an admin | dark green, ✓ Läbi |

A full bingo card shows *Kaart täis* right away, in the open look (Nüüd chip and all); once an admin ends bingo it turns dark green, ✓ Läbi, like any ended event. Home asks the server every 30 s; without an answer the cards show only their times.

A faint line sets the timed events apart from the two you take part in any time: the outfit contest, then the planet chase. The contest card is not in the night's chain; it follows the sign-up form's closing time and the admins' publish:

| When | Card shows |
|---|---|
| Before the form closes (00:40, by the clock) | `00:40 · Registreeri oma kostüüm`, no chip |
| Form closed, results not published | `01:00 · Tulemused tulekul`, no chip |
| Published, first 15 minutes (a republish restarts it) | *Tulemused on väljas* + **Nüüd** |
| After that | dark green, ✓ *Läbi · tulemused väljas* |

The 01:00 is the expected announcement time; the podium only appears when an admin publishes. The chase button's *n/8 leitud* fills green from left to right like a progress bar as planets are found, and turns dark green once all are found.

After bingo, a smaller **Longeropong** card (not a link) works the same way and has an ⓘ with team check-in (placeholder text) and the rules, both in `i18n/et.js` / `en.js`.

A **DJ mini player** sits on the left edge, near the bottom, on every page: who is playing and until when, or the live event and the next DJ between sets, or a "party over" note after the last set. Tapping ♪ or swiping it left tucks it into the left edge, leaving a small ♪ tab there that brings it back (remembered per phone); tapping the DJ's name opens their name and social links. A back-to-back set (`VILLU B2B PÄRG`) lists both DJs side by side under one line, each with their own links. A standalone *B2B* or *X* in a name is drawn smaller (also in *Börsibaar X Kosmos* at the top of home). After the last set, *Kuidas lahkuda* opens the leaving instructions, then *Jälgi meid* (ITÜK and INSÜK: Instagram and Linktree) and a thank-you to the sponsors. Before the party day it shows a grey "party hasn't started yet". The lineup is static in `react/src/data/djs.js`. Bingo shows in the player while its home card says Nüüd; the first set after bingo (DJ 1) starts only once an admin ended bingo, and not before its own time. Later sets follow the clock. The outfit contest never shows in the player (DJ 2 starts at 01:00, when the results come out). The player asks the server (`/api/events`) when a page opens and every 60 s; without an answer everything follows the clock.

Estonian is the default language; English is one tap away (ET/EN in the corner).

## How it is built

```
react/    Frontend: React 19, Vite, Tailwind CSS 4, react-router 7
server/   Backend: event ends and the contest's top 3. Node 22+, Hono, SQLite (better-sqlite3)
```

- **Bingo and the planet chase run entirely on the phone.** Progress is saved in the browser (`localStorage`), so they work even if the Wi-Fi drops. Planet answers are stored only as SHA-256 hashes, so they can't be read straight from the page source (a short answer can still be found by hashing guesses; fine for a game without prizes).
- **The outfit contest's sign-up is a Google Form** (link in `events.js`); its closing time is followed by the clock, so the page works offline until then. Only the published top 3 come from the server.
- **There is no voting.** The old voting code (votes, contestants, tie-breaks, burst checks, the voter cookie) was removed from the server along with its routes, so guests can't write anything; their only contest request is a read.
- **Which events have ended also comes from the server** (ended by hand on the admin page). Without it, home and the DJ player fall back to the times.

## Requirements

- **Node.js 22 or newer** (the server's SQLite driver needs it).
- npm.

## Running locally

**1. Install** (once):

```sh
cd react && npm install
cd ../server && npm install
```

**2. Set an admin password** for local testing. In `server/`:

```sh
npm run admin-password
```

It prints a random password and its SHA-256 hash. Copy `server/.env.example` to `server/.env` and paste the **hash**:

```
ADMIN_PASSWORD_SHA256=<the hash>
```

Keep the **password** for logging in. The server refuses to start without a valid hash.

**3. Start both** (two terminals):

```sh
cd server && npm run dev    # API on http://localhost:8787, restarts on file changes
cd react && npm run dev     # app on http://localhost:5173
```

Open http://localhost:5173. Vite forwards every `/api` request to the server, so there is nothing else to configure. Vite also prints a QR code and a network address for opening the app on a phone on the same Wi-Fi.

**Testing on a phone:** that network address is plain `http://`, and browsers only allow Web Crypto on HTTPS or `localhost`. Over it, planet answers can't be checked (the sheet says so). Test the chase on `localhost` (e.g. the browser's phone view) or over HTTPS. Production is HTTPS, so it works there.

The contest database is created at `server/data/tudengibaar.db`. To start over with an empty contest, stop the server and delete that file together with `tudengibaar.db-wal` and `tudengibaar.db-shm`. On Windows the delete fails while anything has the file open, including an IDE's database viewer (e.g. IntelliJ's Database panel): disconnect it first. A fresh file is also needed after a schema change to an existing table (such as a length limit), because a table is only created when it doesn't exist yet. A brand-new table (like `winners` was) is added to an existing file on the next start.

[DEMO.md](DEMO.md) has the full demo recipe: short test event times starting on the next full minute, the test codes and an admin walkthrough.

## Tests and checks

```sh
cd react && npm test        # bingo lines, song pool, planet chase rules, answer normalising, event times, contest phase
cd react && npm run lint
cd server && npm test       # database, validation, contest and admin API (winners, publishing, the old routes are gone)
```

## Configuration (server)

Set these in `server/.env` for local development, or as environment variables on the host.

| Variable | Required | Default | Meaning |
|---|---|---|---|
| `ADMIN_PASSWORD_SHA256` | yes | – | SHA-256 hash of the admin password (from `npm run admin-password`) |
| `DB_PATH` | in production | `data/tudengibaar.db` | SQLite file. In production keep it **outside** the public web folder. |
| `PORT` | no | `8787` | Port when run directly (hosting panels usually set it themselves) |
| `BASE_PATH` | no | `/` | Subpath if the app is not at the domain root, e.g. `/tudengibaar/` |
| `NODE_ENV` | in production | – | `production` makes cookies HTTPS-only and requires `DB_PATH` |

`BASE_PATH` must also be set when building the frontend (`BASE_PATH=/tudengibaar/ npm run build` in `react/`), so links, routes and API calls use the same prefix.

## Running in production

1. Build the frontend: in `react/`, run `npm run build` (output in `react/build/`).
2. Copy the contents of `react/build/` into `server/public/`. When that folder exists, the server serves the app too, including deep links like `/bingo`.
3. In `server/`, run `npm install --omit=dev`, set the environment variables above (`NODE_ENV=production`, `ADMIN_PASSWORD_SHA256`, `DB_PATH`), and start with `npm start`.
4. Serve it over **HTTPS**. In production the admin login cookie only works over HTTPS.

**Hosting: Hostinger.** Run the server as a Node.js app there with the variables above. The server takes each guest's IP from the **last** `X-Forwarded-For` entry, which is what Hostinger's proxy adds; it's only used for the admin login rate limit. If Cloudflare is ever put in front of Hostinger, every guest would show Cloudflare's address instead, so the limits would lump everyone together.

**Before going live:**
- `events.js` and `djs.js`: the real times are in (bingo 22:15, Longeropong and DJ 1 23:00, form closes 00:40, DJ 2 01:00–03:00). After a demo, check they're back: one test in `nowPlaying.test.js` checks them and fails otherwise.
- `organisers.md`: replace `<lehe aadress>` with the real address.
- `NODE_ENV=production`, `DB_PATH` outside the public folder, HTTPS only.

Detailed hosting steps (backups) are still to be written.

## Security in short

- **Admin:** one random 16-character password (`npm run admin-password`), stored on the server only as a hash; 5 login tries per minute per IP. A login is a random session token in an httpOnly, `SameSite=Strict` cookie (HTTPS-only in production), valid 12 h; logging out ends it on the server too. Every admin API route checks it.
- **Contest:** no guest writes anything and no guest gets a cookie; only logged-in admins save the top 3 and publish.
- **Database:** every query is a prepared statement; the tables check lengths and states themselves.
- **Request size:** every `/api` request body is capped at 1 KB (`MAX_BODY_BYTES` in `server/src/app.js`); bigger ones get 413 before being read. The largest real one, a winner save, is about 400 bytes.
- **Bingo prizes rely on the staff.** The card lives only on the phone: a guest who clears the browser's data gets a new card and can win again. Staff should remember who already got a prize.
- **Planet answers** can be guessed from their hashes (see above); there is no prize to win there.

## Admin page (`/admin`)

Not linked from the app; open the address directly and log in with the admin password (the eye button shows what you typed). A login lasts 12 hours. The page refreshes every 5 seconds. If the server can't be reached when the page opens, it says so with **Proovi uuesti** instead of showing the login form; only a real "not logged in" answer shows the login. It works on a laptop and a phone.

The page is one list: the night's events, then *See seade*, then **Logi välja**. If refreshing has failed for 15 s, a red bar pins to the top: *Pole uuendatud n s*, the reason, and **Proovi uuesti**. Otherwise nothing sits above the events.

**Muusikabingo** and **Longeropong**: *Pole lõppenud* or *Lõppenud*. **Lõpeta** (two taps) ends the event: within 30 s home marks it ✓ Läbi and the next event takes over, and the DJ player moves on. **Ava uuesti** (one tap) undoes it. Buttons marked *two taps* ask "Kindel? Vajuta uuesti" with a bar that empties over 4 s, so tap again before it runs out.

**Kostüümivõistlus**: the state (*Avalikustamata* or *Avalikustatud*) and the jury's top 3.
- One row per place: the name (up to 30 characters), a short description of the outfit (up to 50, with a counter), and **Salvesta**, which lights up once something changed. A saved place can be overwritten any time, also while published; phones follow within about 10 s.
- **×** next to a saved place empties it (one tap, no undo). It shows only while the results are hidden, because the podium on the phones needs all three.
- **Avalikusta tulemused** (two taps) shows the podium on every phone within about 10 seconds. It's greyed out with *Täida kõik 3 kohta* until all three places are saved. Once published it becomes **Peida tulemused** (two taps), which hides the podium again.
- Nothing needs a tap when the sign-up form closes: the phones switch to *Registreerimine on suletud* by the clock.

**See seade** (this device) resets the guest progress *of the browser the admin page is open in*: the bingo card and the planet chase. The language stays. It shows what's there (marked squares, planets found), resets at once, and **Võta tagasi** puts it back for 6 s. Bingo and the chase never reach the server, so there is no way to reset another phone from here: to help a guest, log in to `/admin` on their phone, reset, and log out again.

**Log out** is at the bottom.

### Contest night checklist

1. When bingo is over: **Lõpeta** on Muusikabingo. Longeropong and DJ 1 take over.
2. When Longeropong is over: **Lõpeta** on Longeropong.
3. 00:40: the sign-up form closes (close it in Google Forms too); phones switch to the jury card by themselves.
4. When the jury has decided: type in the 3 names and descriptions, **Salvesta** each.
5. **Avalikusta tulemused** (two taps): the podium appears on every phone.

## Guest features in short

**Music bingo.** Each phone draws its own card: 16 songs at random from the pool, kept for that browser. Tap a song to mark it (the square fills green, the name stays readable); tap again to undo. Long names show shortened on the square: holding a square for half a second shows the full title and artist in a popup (without marking it), and the line above the card names each song in full for 2 s after it's marked. The card fills the screen but never shrinks below 70 px squares; on a short screen the page is taller than the screen, and on opening it glides down to the card (like the chase; a touch stops it). A diagonal or all four corners shows a bingo toast (rows and columns don't count). Every win plays the moment it happens, even while earlier ones still run: the saucer flies in from off the screen along the diagonal, and toasts stack, all clearing together a few seconds after the last win (or at once on a tap: each toast has a small ×). A full card shows a full-screen celebration instead.

While a win isn't claimed yet, a banner above the card says where to go (*BINGO ✓ DJ lava, 1. korrus*). Staff at the DJ stage confirm the prize by **holding the banner for 3 s** (it reads *Auhind kätte saadud?* meanwhile); the win is then spent and the banner fades out. Unmarking a square doesn't spend a win: re-completing the line brings the banner back. *Kuidas mängida?* tells guests that prizes are limited to the first 2–3 per bingo type. A square that is the last one missing for a new bingo gets a pulsing dashed outline. Guests can't clear their card: the songs never change, so there is nothing to start over. The home button says *Kaart täis* after a full card, and counts as done (dark green, ✓ Läbi) once an admin ends bingo.

**Outfit contest.** Until the form closes (00:40), a card says *Osale kostüümivõistlusel!* with the closing time, a **Registreeri ↗** button that opens the Google Form in a new tab, and an ⓘ (*Kuidas osaleda?*). After that the card says *Registreerimine on suletud* and that the jury picks the winners, results at 01:00 on the 3rd floor. Under the card, a podium of question marks waits. When the admins publish, the card gives way to **Võitjad** with a prize ⓘ, and the three green pillars (2nd, 1st, 3rd) fill from the bottom up: each winner's name above the pillar and the outfit's description on it. Long names and descriptions wrap onto more lines. The space above the podium is 12% of the screen height, at most 100 px.

**Info boxes.** *Kuidas mängida?* (bingo, chase) and the ⓘ buttons (contest, Longeropong) open a short bulleted box under the button; the rest of the page dims. The ✕, a tap on the dimmed page, Esc or the phone's Back closes it.

**Planet chase.** Planets are numbered; only the next one (glowing) can be opened, locked ones show a lock. On opening, the page glides slowly down to the next planet (a touch, scroll or key stops it), and tapping a locked one scrolls there too. The answer sheet of planet 1 shows its riddle (labelled *Küsimus*); from planet 2 on it shows only a hint (*Vihje*) to where in the venue the planet and its riddle are. Letter case, extra spaces and accents don't matter: õ ä ö š ž count as o a o s z, and ü, y and u are the same letter. A correct answer turns the next stretch of the winding route from grey to green; all 8 shows a full-screen celebration. The phone's Back closes the answer sheet and the info boxes instead of leaving the page.

## Editing content

| What | Where |
|---|---|
| Bingo song pool (each phone draws 16 at random). Optional `shortTitle` / `shortArtist` are what the square shows when the full name doesn't fit; holding a square shows the full `title` and `artist`. | `react/src/data/bingo-songs.json` |
| Event times and floors (bingo, Longeropong; the contest's results time, sign-up form link `formUrl` and closing time `formCloses` / `formClosesAt`) | `react/src/data/events.js` |
| DJ lineup: set times, names, social links. A back-to-back set lists each DJ in `artists` (name + `socials`) instead of `socials` | `react/src/data/djs.js` |
| Planet positions, images and answer hashes. Each planet must sit lower than the one before it, or the winding route loops back. | `react/src/data/planets.js` |
| All texts, Estonian and English (incl. `planetHints`: planet 1's riddle, then the hints for planets 2–8; the contest's texts are drafts, check them before the event) | `react/src/i18n/et.js` and `en.js` (a test checks both have the same keys) |
| Look-and-feel knobs: starfield, toast and undo times, confirm windows, progress fill, route wobble, chase glide, how long fresh results keep the Nüüd chip, the winners' name and description limits (same as the server's `validate.js` and `schema.sql`). CSS animation lengths are in `react/src/index.css` (`@theme`); `ROUTE_DRAW_MS` must match `--animate-draw` there. | `react/src/constants.js` |
| Footer logos, and the organisers' social links in the DJ player's *Kuidas lahkuda* sheet. Sponsors sit in one row when there's room, else two by two in list order (Anora, A. Le Coq / Nobe, Red Bull), in the footer and the sheet alike | `react/src/data/organisers.js` |
| Home button icons (placeholders until custom button art) | `react/src/components/home/icons.jsx` |

**Planet answers.** Store only the hash. In `react/`:

```sh
npm run hash -- "the answer"
```

Paste the printed `hash` into that planet's list in `ANSWER_HASHES` (`planets.js`). Each planet takes a list, so an answer can be accepted in both languages (English first, then Estonian; one hash where both are spelled the same, e.g. Jupiter). The hash is made from the forgiving form of the answer (see `react/src/lib/normalize.js`), so make it with this script, never by hand. **Before the event:** the real answers are in, and planet 1's riddle is in both languages, but every planet still uses the placeholder image and planets 2–8 show placeholder hints ("See on vihje 2."). Replace those.

## Project layout

```
react/src/
  pages/          one file per route (Home, Bingo, Contest, Chase, Admin, NotFound)
  components/     shared by several pages (Layout, Header, Footer, Starfield, InfoTip, Celebration, …)
    home/ bingo/ chase/ contest/ admin/   used only by that page
  hooks/          state: useBingo, useChase, useContest, useLang, usePolling; useBackToClose (phone Back closes an overlay)
  lib/            api client, storage, hashing, bingo/chase rules
  data/           bingo song pool, planets, event times, DJs, organisers and sponsors
  constants.js    look-and-feel knobs
react/test/       frontend tests (vitest), one file per module
server/src/
  index.js        reads env, opens the DB, starts the server
  app.js          routes, static files, error mapping
  db/             db.js (SQLite access and transactions), schema.sql
  rules/          pure logic, no HTTP or SQL:
                    contestState.js contest states and the allowed moves (closed ⇄ published)
                    events.js       events an admin can end by hand (bingo, Longeropong)
  http/           routes/ (contest.js public contest state and winners, admin.js login + admin API), middleware/ (admin session check),
                  validate.js, rateLimit.js, clientIp.js
server/data/      the local SQLite database (not in git)
server/scripts/   admin-password.js
server/test/      server tests (vitest)
```

## License

MIT, see [LICENSE](LICENSE).
