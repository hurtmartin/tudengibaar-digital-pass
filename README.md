# Tudengibaar digital pass

The phone-first web app for **Tudengibaar: Börsibaar X Kosmos**. Guests open it on their own phones during the party for three activities:

| Activity | Route | What it is |
|---|---|---|
| Music bingo | `/bingo` | A 4×4 card of songs. Mark songs as they play; a diagonal, the four corners or a full card is bingo. |
| Outfit contest | `/contest` | Vote for your favourite costume by contestant number. Admins run the vote from `/admin` and publish the results as a podium. |
| Planet chase | `/chase` | 8 planets, one after another. Find each planet's riddle at the venue and type in the answer to unlock the next. |

The home page (`/`) links to all three, each with an icon (placeholders in `react/src/components/home/icons.jsx`). The timed events (bingo, Longeropong, the contest) show their start time and floor, e.g. `22:15 · 1. korrus`. They don't end by the clock: an admin ends each one on the admin page (**Sündmused** tab), and the cards follow, in the night's order:

| Card | Shows |
|---|---|
| Not started, or the event before it still runs | start time and floor, no chip |
| The event before it ended, its start time not reached yet | **Varsti** chip |
| Running: the event before it ended and its start time passed (bingo: just its start time) | **Nüüd** chip, until an admin ends it |
| Ended by an admin | dark green, ✓ Läbi |

The contest follows the voting instead: **Varsti** once Longeropong is ended, **Nüüd** while voting is open (a guest who voted sees *Hääl lisatud*), **Tulemused tulekul** + Varsti once it's locked, and **Tulemused on väljas** + Nüüd for 15 minutes after publishing (a republish restarts it). Only after that does it turn dark green. A full bingo card shows *Kaart täis* right away, in the open look (Nüüd chip and all, like *Hääl lisatud*); once an admin ends bingo it turns dark green, ✓ Läbi, like any ended event. Home asks the server every 30 s; without an answer the cards show only their times. The chase button's *n/8 leitud* fills green from left to right like a progress bar as planets are found, and turns dark green once all are found. A faint line sets the chase apart from the timed events.

Between bingo and the contest, a smaller **Longeropong** card (not a link) works the same way and has an ⓘ with team check-in (placeholder text) and the rules, both in `i18n/et.js` / `en.js`.

A **DJ mini player** sits on the left edge, near the bottom, on every page: who is playing and until when, or the live event and the next DJ between sets, or a "party over" note after the last set. Tapping ♪ or swiping it left tucks it into the left edge, leaving a small ♪ tab there that brings it back (remembered per phone); tapping the DJ's name opens their name and social links. After the last set, *Kuidas lahkuda* opens the leaving instructions, then *Jälgi meid* (ITÜK and INSÜK: Instagram and Linktree) and a thank-you to the sponsors. Before the party day it shows a grey "party hasn't started yet". The lineup is static in `react/src/data/djs.js` (real set times, placeholder names). Bingo shows in the player while its home card says Nüüd; the first set after bingo (DJ 1) starts only once an admin ended bingo, and not before its own time. Later sets follow the clock. The player asks the server (`/api/events`) when a page opens and every 60 s; without an answer everything follows the clock.

Estonian is the default language; English is one tap away (ET/EN in the corner).

## How it is built

```
react/    Frontend: React 19, Vite, Tailwind CSS 4, react-router 7
server/   Backend for the outfit contest: Node 22+, Hono, SQLite (better-sqlite3)
```

- **Bingo and the planet chase run entirely on the phone.** Progress is saved in the browser (`localStorage`), so they work even if the Wi-Fi drops. Planet answers are stored only as SHA-256 hashes, so they can't be read straight from the page source (a short answer can still be found by hashing guesses; fine for a game without prizes).
- **The outfit contest needs the server**, because votes have to be counted in one place. Each phone gets an anonymous `voter_id` cookie; one vote per phone, and it can be changed until voting is locked. Only ids the server issued count, and only once they are 5 s old (`VOTER_MIN_AGE_MS`), so a script can't vote with a made-up or brand-new id each time; a phone voting within 5 s of its first visit waits and retries by itself.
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

The contest database is created at `server/data/tudengibaar.db`. To start over with an empty contest, stop the server and delete that file together with `tudengibaar.db-wal` and `tudengibaar.db-shm`. On Windows the delete fails while anything has the file open, including an IDE's database viewer (e.g. IntelliJ's Database panel): disconnect it first. A fresh file is also needed after a schema change (such as the description limit, or the published state and tie-break table), because the schema is only applied when the file is created.

**Demo data:** `node scripts/seed-demo.js` in `server/` adds 20 contestants and 100 votes (one gets 40, one 20, one 10, the rest share 30). [DEMO.md](DEMO.md) has the full demo recipe: short test event times starting on the next full minute, the test codes and an admin walkthrough.

## Tests and checks

```sh
cd react && npm test        # bingo lines, song pool, planet chase rules, answer normalising, event times
cd react && npm run lint
cd server && npm test       # database, validation, contest and admin API, ranking and tie-breaks, rate limits, cheat detection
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

**Hosting: Hostinger.** Run the server as a Node.js app there with the variables above. The server takes each guest's IP from the **last** `X-Forwarded-For` entry, which is what Hostinger's proxy adds; it's only used for the rate limits and the *Kahtlased hääled* check. If Cloudflare is ever put in front of Hostinger, every guest would show Cloudflare's address instead, so the burst check would lump everyone together.

**Before going live:**
- `events.js` and `djs.js`: put back the real start times (the test times are in place).
- `organisers.md`: replace `<lehe aadress>` with the real address.
- `NODE_ENV=production`, `DB_PATH` outside the public folder, HTTPS only.

Detailed hosting steps (backups) are still to be written.

## Security in short

- **Admin:** one random 16-character password (`npm run admin-password`), stored on the server only as a hash; 5 login tries per minute per IP. A login is a random session token in an httpOnly, `SameSite=Strict` cookie (HTTPS-only in production), valid 12 h; logging out ends it on the server too. Every admin API route checks it.
- **Votes:** one per voter id. Only ids the server issued count, and only once they are 5 s old, so a script can't just send a new id with every vote. A script can still collect ids and wait, so **check *Kahtlased hääled* before publishing.**
- **Database:** every query is a prepared statement; the tables check numbers, lengths and states themselves.
- **Bingo prizes rely on the staff.** The card lives only on the phone: a guest who clears the browser's data gets a new card and can win again. Staff should remember who already got a prize.
- **Planet answers** can be guessed from their hashes (see above); there is no prize to win there.

## Admin page (`/admin`)

Not linked from the app; open the address directly and log in with the admin password (the eye button shows what you typed). A login lasts 12 hours. The page refreshes every 5 seconds. If the server can't be reached when the page opens, it says so with **Proovi uuesti** instead of showing the login form; only a real "not logged in" answer shows the login. It's laid out for a laptop (two columns from 1024 px) and works on a phone.

**Status bar** (stays at the top while you scroll). Shows the voting state, the total votes and when the numbers were last refreshed. If refreshing has failed for 15 s it turns red: *Pole uuendatud n s*, the reason, and **Proovi uuesti**. The state shows as a word plus an icon: **Suletud** (not open yet, grey ring), **Avatud** (open, pulsing dot), **Lukus** (locked, padlock) or **Avalikustatud** (results published, trophy on green). Its buttons are on the Sündmused tab.

Below it are three tabs. The page starts on **Osalejad** while there are no contestants, otherwise on **Hääletus**. Switching tabs keeps what you typed.

**Sündmused tab.** The night's events in order, each with its start time and floor:
- **Muusikabingo** and **Longeropong**: *Pole lõppenud* or *Lõppenud*. **Lõpeta** (two taps) ends the event: within 30 s home marks it ✓ Läbi and the next event takes over, and the DJ player moves on. **Ava uuesti** (one tap) undoes it.
- **Võistlus**: the voting state and its buttons. Locking ends the contest on the home cards. Buttons marked *two taps* ask "Kindel? Vajuta uuesti" with a bar that empties over 4 s, so tap again before it runs out:

| State | Button | Effect |
|---|---|---|
| Suletud | Ava hääletus | Opens voting. Phones see the vote form within about 10 seconds. |
| Avatud | Lukusta hääletus (two taps) | Voting stops; votes are final. Phones show a placeholder podium of question marks. |
| Lukus | Ava uuesti | Re-opens voting, in case it was locked by mistake. Clears any tie-break. |
| Lukus | Avalikusta tulemused (two taps) | Publishes the results: phones show the podium and ranked list within about 10 seconds. If a podium place is still a tie, the second-tap text warns "Top 3 viik lahendamata!" (you can still publish; the tied numbers then share a pillar). |
| Avalikustatud | Peida tulemused (two taps) | Hides the results again (back to Lukus). To re-open voting after publishing, hide first. |

**Hääletus tab.**
- *Viigid poodiumil* (only while Lukus or Avalikustatud, and only when there is one): contestants tied on equal votes for a place in the top 3, including a tie for 3rd that spills into 4th. Settle it on stage (e.g. rock-paper-scissors), then tap the tied contestants in finishing order, best first; each tap is saved at once and the badge shows the place they get. Untapped ones share the next place. **Alusta otsast** clears all tie-breaks. Any change to the votes (re-opening, deleting a burst, deleting a contestant with votes) clears them too.
- *Tulemused*: read-only. Place, number, description with a bar, votes, and share of all votes (the share is hidden on a phone). Places are the ones guests will see: ties share a place (1, 1, 3) unless a tie-break split them, and contestants with no votes have no place (–). First place is tinted and marked **Juhib**; if several share first, each is marked **Viik**.
- *Kahtlased hääled*: the server flags *bursts*: 10 or more votes for one contestant from one network, each within a minute of the last, which is what a voting script looks like. Each entry shows the vote count, how long the burst took, when it started, the network, and how many votes that network gave *other* contestants at the same time. While there are any, the tab shows a red count, so you see them from the other tab too.

  The party Wi-Fi puts everyone behind one network, so a real crowd can look similar. **Nothing is deleted automatically.** A burst where the others got votes too is probably real people; a one-sided burst is probably a script. To remove one, tap **Kustuta need N häält** and tap again before the bar runs out (4 s). Only the votes of that burst are deleted; other votes from the same Wi-Fi stay. This works after voting is locked too, which is the usual time to clean up.

**Osalejad tab.**
- The list of contestants by number, with their votes. **✎** opens a popup to fix the description (the number stays, so votes are kept). **×** on a contestant with no votes deletes at once, and **Võta tagasi** in the bar at the bottom brings them back (same number and description) for 6 s. On a contestant with votes, **×** asks for a second tap and then deletes the contestant together with their votes, with no undo; those guests can vote again.
- *Lisa osaleja*: a number (1–99) and a short description (up to 67 characters). After adding, it confirms "Lisatud #7 – …" and puts the cursor back in the number box for the next one.
- *Lisa mitu korraga*: one contestant per line, `number, description`, e.g.

  ```
  7, punane tulnukas
  12, hõbedane robot
  ```

  Valid lines are added. Lines with problems (missing comma, bad number, duplicate) stay in the box with the reason shown, so you can fix them and send again.

**See seade** (this device), below the tabs, resets the guest progress *of the browser the admin page is open in*: the bingo card, the planet chase and this browser's contest vote. The language stays. It shows what's there (marked squares, planets found, vote), resets at once, and **Võta tagasi** puts everything back for 6 s, re-casting the vote. Removing or restoring a vote only works while voting is open; otherwise the vote is kept and the card says so. Bingo and the chase never reach the server, so there is no way to reset another phone from here: to help a guest, log in to `/admin` on their phone, reset, and log out again.

**Log out** is at the bottom.

### Contest night checklist

1. Before the party: add all contestants (Osalejad tab); leave voting **Suletud**.
2. When bingo is over: **Lõpeta** on Muusikabingo (Sündmused tab). Longeropong and DJ 1 take over.
3. When Longeropong is over: **Lõpeta** on Longeropong.
4. When the contest starts: **Ava hääletus**.
5. When voting ends: **Lukusta hääletus** (two taps).
6. Check *Kahtlased hääled* and delete obvious script bursts.
7. Read the winner from *Tulemused* (marked **Juhib**, or **Viik** on a tie). Prep the prizes.
8. If *Viigid poodiumil* shows up, settle the tie on stage and tap the order in.
9. **Avalikusta tulemused** (two taps): the podium appears on every phone.

## Guest features in short

**Music bingo.** Each phone draws its own card: 16 songs at random from the pool, kept for that browser. Tap a song to mark it (the square fills green, the name stays readable); tap again to undo. Long names show shortened on the square: holding a square for half a second shows the full title and artist in a popup (without marking it), and the line above the card names each song in full for 2 s after it's marked. The card fills the screen but never shrinks below 70 px squares; on a short screen the page is taller than the screen, and on opening it glides down to the card (like the chase; a touch stops it). A diagonal or all four corners shows a bingo toast (rows and columns don't count). Every win plays the moment it happens, even while earlier ones still run: the saucer flies in from off the screen along the diagonal, and toasts stack, all clearing together a few seconds after the last win (or at once on a tap: each toast has a small ×). A full card shows a full-screen celebration instead.

While a win isn't claimed yet, a banner above the card says where to go (*BINGO ✓ DJ lava, 1. korrus*). Staff at the DJ stage confirm the prize by **holding the banner for 3 s** (it reads *Auhind kätte saadud?* meanwhile); the win is then spent and the banner fades out. Unmarking a square doesn't spend a win: re-completing the line brings the banner back. *Kuidas mängida?* tells guests that prizes are limited to the first 2–3 per bingo type. A square that is the last one missing for a new bingo gets a pulsing dashed outline. Guests can't clear their card: the songs never change, so there is nothing to start over. The home button says *Kaart täis* after a full card, and counts as done (dark green, ✓ Läbi) once an admin ends bingo.

**Outfit contest.** Type a number or pick a contestant from the list (10 per page, the list filters as you type), then tap **Kinnita** in the bar at the bottom. After voting, *Muuda häält* lets you pick someone else; your old vote stays until you confirm the new one. While the contest is closed or locked, the page says so and shows your vote. Once locked, a placeholder podium and list of question marks wait under the vote. An ⓘ next to *Hääletamine on suletud* explains the prizes: while locked, that the votes are being counted and the top 3 get a prize; once published, that the referee calls the winners out one by one. When the admins publish, the three green pillars (2nd, 1st, 3rd) fill from the bottom up, with each winner's number above the pillar and the votes on it (a place nobody holds, e.g. 3rd after a tie for 2nd, stays an empty outline); a **Sinu hääl** tag marks your pick if it placed. Under it, everyone with votes is listed by place in a small scroll box (fades and arrows show there's more); your pick is full green, and the box scrolls to it each time the page opens. Hovering or tapping a number on the podium or in the list shows the contestant's description.

**Info boxes.** *Kuidas mängida?* (bingo, chase) and the ⓘ buttons (contest) open a short bulleted box under the button; the rest of the page dims. The ✕, a tap on the dimmed page, Esc or the phone's Back closes it.

**Planet chase.** Planets are numbered; only the next one (glowing) can be opened, locked ones show a lock. On opening, the page glides slowly down to the next planet (a touch, scroll or key stops it), and tapping a locked one scrolls there too. The answer sheet of planet 1 shows its riddle (labelled *Küsimus*); from planet 2 on it shows only a hint (*Vihje*) to where in the venue the planet and its riddle are. Letter case, extra spaces and accents don't matter: õ ä ö š ž count as o a o s z, and ü, y and u are the same letter. A correct answer turns the next stretch of the winding route from grey to green; all 8 shows a full-screen celebration. The phone's Back closes the answer sheet and the info boxes instead of leaving the page.

## Editing content

| What | Where |
|---|---|
| Bingo song pool (each phone draws 16 at random). Optional `shortTitle` / `shortArtist` are what the square shows when the full name doesn't fit; holding a square shows the full `title` and `artist`. | `react/src/data/bingo-songs.json` |
| Event times and floors (start and end of bingo, Longeropong and the contest; `floor` shows on the home cards and the contest page) | `react/src/data/events.js` |
| DJ lineup: set times, names, social links (names and links are placeholders) | `react/src/data/djs.js` |
| Planet positions, images and answer hashes. Each planet must sit lower than the one before it, or the winding route loops back. | `react/src/data/planets.js` |
| All texts, Estonian and English (incl. `planetHints`: planet 1's riddle, then the hints for planets 2–8) | `react/src/i18n/et.js` and `en.js` (a test checks both have the same keys) |
| Look-and-feel knobs: starfield, toast and undo times, confirm windows, progress fill, route wobble, chase glide, contest page size, how long fresh results keep the Nüüd chip. CSS animation lengths are in `react/src/index.css` (`@theme`); `ROUTE_DRAW_MS` must match `--animate-draw` there. | `react/src/constants.js` |
| Footer logos, and the organisers' social links in the DJ player's *Kuidas lahkuda* sheet | `react/src/data/organisers.js` |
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
  hooks/          state: useBingo, useChase, useContest, useLang, usePolling; useBackToClose (phone Back closes an overlay), usePopup (one hover/tap popup at a time)
  lib/            api client, storage, hashing, bingo/chase rules
  data/           bingo song pool, planets, event times
  constants.js    look-and-feel knobs
react/test/       frontend tests (vitest), one file per module
server/src/
  index.js        reads env, opens the DB, starts the server
  app.js          routes, static files, error mapping
  db/             db.js (SQLite access and transactions), schema.sql
  rules/          pure logic, no HTTP or SQL:
                    contestState.js voting states and the allowed moves (closed → open → locked ⇄ published)
                    events.js       events an admin can end by hand (bingo, Longeropong)
                    rank.js         places, tie groups and tie-breaks for the results
                    bursts.js       suspicious-vote detection
  http/           routes/ (contest.js public voting, admin.js login + admin API), middleware/,
                  validate.js, rateLimit.js, clientIp.js
server/data/      the local SQLite database (not in git)
server/scripts/   admin-password.js, seed-demo.js (demo contestants and votes)
server/test/      server tests (vitest)
```

## License

MIT, see [LICENSE](LICENSE).
