# Server of the Challenge mode

A Cloudflare Worker with one Durable Object (SQLite) per challenge. It runs on the free plan and keeps no accounts. The app itself stays on GitHub Pages.

## Rules

- **Old apps must always work** (Jo, 2026-12-29). Players with different versions play the same challenge. So: fields and calls are only added, never renamed, removed or given another meaning. The server ignores fields it does not know, the app does the same. If something really has to change, it becomes `/v2/` beside `/v1/`.
- **The puzzle is data.** The app of the host sends the finished puzzle, the server hands it out unread. `fmt` is the version of its format. An app that doesn't know the game, the variant or `fmt` says already in the invitation that it needs an update.
- **A link never holds anything about a person or an account:** only the address of the server and a random code. No accounts and no network addresses of players are stored, and logging is off. For the reminder the server keeps the push address of the phone, until the start at most (flexible: until its end; or until the later time somebody asked to be reminded at): when the host calls the challenge off, the others hear of it at once. For "all have finished" it is kept until the challenge is over, then deleted.
- At most 25 players, the host included (`MAXP`; Jo, 2026-12-29), then `full`.
- Nobody gets the puzzle earlier than 15 seconds before the start.
- **Live** (without `until`): one start for all. **Flexible** (with `until`; Jo, 2026-12-29): everybody begins between `start` and `until` when they like, the first `…/puzzle` starts the own time. Whoever does not begin in time has no result (`none`). Whoever has begun may finish up to 3 hours after `until`.
- Everything about a challenge is deleted 30 days after its start or `until`.
- Connected devices (`/v1/g/…`) are the exception: their data stays until the last device disconnects or none was used for a year.

## Player ID (Jo, 2026-12-29)

- Every app makes one random secret `id` and never shows it. `new`, `join` and `get` take it along (optional, old apps send none). Others only see `pid`, 16 characters of its SHA-256 hash, and only in `players` for those who take part themselves. With a `pid` one can invite, but not read or answer anything.
- The same `id` never takes part twice in one challenge. The displayed name is only for showing and may change at any time.
- Each player has an own object of the same class (named `p:` + `pid`). It holds the open invitations, the blocked `pid`s, the key of the profile picture and the push address, nothing else.

## Calls

All answers are JSON, the body of a POST too. `token` is given to a player when inviting or accepting, the app keeps it.

| Call | Body | Answer |
| --- | --- | --- |
| `GET /v1/time` | | `now`, to set the countdown |
| `POST /v1/new` | `name`, `av` (optional: key of the profile picture, up to 12 letters a to z, "" = none), `start` (ms), `until` (ms, only flexible: 5 minutes to 31 days after `start`), `game`, `mode`, `size`, `level`, `lang`, `label` {`game`, `mode`, `size`, `level`} as shown, `fmt` (2 when the rules differ from the usual ones, so that older apps ask for the update), `tips` (tips allowed), `nock` (Prüfen not allowed), `tries` (Wordle and Kalkule: the fewest tries win, the time decides between equal ones; with `fmt` 3, because older apps do not send their tries), `puzzle`, `pic` (JPEG 1200 x 630, base64, at most 160 KB, otherwise left out) | the challenge, `code`, `link`, `token` |
| `GET /v1/c/CODE` | | the challenge |
| `GET /c/CODE.jpg` | | the picture for the preview in a chat, only if the challenge has one (`pic`); kept in memory for ten minutes after inviting, so that it comes fast; `HEAD` works too, also for the page |
| `POST /v1/c/CODE/get` | `token`, optional `av` (new picture) | the challenge, `me` = own id |
| `…/join` | `name`, optional `av` | the challenge, `token` |
| `…/leave` | `token` | declined after accepting: before the start, or later as long as the puzzle was not fetched |
| `…/cancel` | `token` of the host | cancelled: before the start; a flexible one also later, until another player has begun |
| `…/again` | `token`, `code` of a new challenge | the rematch: one per challenge, the first one counts. The answer has `re` = `{c: code, by: player}` of the one that counts; also in every view for players. Replaced only when that one was called off or is over |
| `POST /v1/me` | `id` (secret player ID, 40 characters, made by the app), optional `av` (own picture, for friends), `sub`, `title`, `body`, `lang` (push address and words for invitations), `block` (list of `pid`: their invitations are refused), `drop` (codes of invitations dealt with) | `me` = own `pid`, `push`, `invites` [{`code`, `from`, `name`, `at`}] |
| `POST /v1/faces` | `ids` (list of `pid`, at most 40) | `faces` {`pid`: key of the picture or ""} |
| `POST /v1/c/CODE/invite` | `token` of the host, `to` (list of `pid`) | the challenge, `invited` |
| `GET /v1/key` | | `key`, the public key for `pushManager.subscribe()` |
| `…/push` | `token`, `sub` (PushSubscription as JSON, without it: no reminder), `lead` (minutes, 1 to 60), `title`, `body`, `offTitle`, `offBody` (words in case the challenge is called off, optional), `endTitle`, `endBody`, `upTitle` (words for "all have finished", `upTitle` when the time is up and somebody never began, optional; with them alone, without `title`, a reminder stays as it is), `at` (ms, a certain time instead: "remind me again") | `push`: when the reminder is sent, 0 = never. Flexible: at the start |
| `…/puzzle` | `token` | `puzzle`; before `puzzleAt` 425. Flexible: starts the own time, `begin` in `players` |
| `…/done` | `token`, `t` (ms since the common start or the own `begin`, extra time included), `pen` (ms, the extra time for tips in it), `n` (tries, only used with `tries`), `lost` if not solved, `w` (guesses, only used with `tries`: up to 24 of the form `STERN:aapaa`) | the ranking |
| `…/giveup` | `token`, `w` | the ranking |

The challenge: `now`, `start`, `until` (flexible), `end`, `tips`, `nock`, `tries` (only when set), `puzzleAt`, `state` (`wait`, `run`, `over`, `off`), `host`, `game` ..., `count`, `inv` (how many were invited, the host counts too; missing while nobody is), `players` in the order of the ranking with `name`, `av` (only if the app of this player sent one; an unknown key shows the first letter), `st` (`in`, `done`, `lost`, `up`, `open` = not finished in time, `none` = not begun in time), `begin` (flexible), `t`, `n` (with `tries`), `w` (guesses, with `tries`; only for a `token` that has finished or given up, or when all is over), `rank`.

Errors: `{error}` with `unknown`, `token`, `name`, `badname` (list in `src/names.js`), `start`, `until`, `puzzle`, `early`, `started`, `over`, `off`, `full`, `out`, `host`, `busy`, `push`, `large`, `json`, `method`, `server`.

`GET /c/CODE` is the page behind the link. It opens the app with `#challenge=CODE`; its texts are in `src/page.js` in all six languages.

## Connected devices (2026-12-30)
- A group belongs to one person and has up to eight devices. All calls are `POST /v1/g/<name>`: `new` (first device), `look` (preview with a code), `join`, `sync`, `code` (six characters, ten minutes, once), `rec` (recovery code), `name`, `off`.
- Each device has its own token and writes only its own parcel; the server does not read the parcels. Wrong codes are limited per address.
- Tests: `test/devices.js`.

## "Server" in the settings (test phase, Jo, 2026-12-31)

- `GET /v1/stat` (sums of 30 days), `/v1/stat/hours` (720 hours) and `/v1/stat/<day>` (five-minute steps `q` calls, `c` challenges, `m` messages; at most 34 days back). Code: `src/stat.js`. A day is a UTC day, like the limits of Cloudflare. Anybody may ask: there are only sums, never codes, names or addresses.
- `cf`: the numbers of Cloudflare itself, exact and also for days before 2026-12-31. They need the secret `CF_TOKEN` (API token with only "Account Analytics: Read"; Worker > Settings > "Runtime variables and secrets" > "Add variable", not the "Variables and secrets" of "Builds", which the running Worker does not see; a deploy keeps it). `CF_ACCOUNT` only if the token can't list its account.
- `own`: counted by this Worker in **Workers Analytics Engine** (binding `AE`, dataset `logitopia_challenge`; since 2027-01-01, Jo: next to no extra calls, also with thousands of players). Each request writes one data point along the way, which is no call of an object; reading happens only when somebody opens the page, with the same `CF_TOKEN`. Free: 100,000 points and 10,000 questions a day; kept three months by Cloudflare. If the account never used it, it must be switched on once in the dashboard (Analytics Engine), or the deploy may fail (remembered, not confirmed).
  - `r:<kind>`: calls of players one by one; `r:in` (between objects) and `r:wake` (alarms) only every 20th with the weight 20. `new`, `live`, `flex`, `join`, `begin`, `play` (at least two have begun), `done`, `lost`, `up`, `off`, `ask` (players invited by ID), `g:<game>`, messages `m:inv`, `m:start`, `m:end`, `m:off`, `m:x` (not delivered).
  - Days until 2027-01-01 come from the object `stat` (only every 20th call was counted) and are added. `fine`: the first day of the new count; by player everything after it is exact.
- `POST /v1/stat/users` {`id`, optional `day` or `u`}: the sums by player with the displayed name (Jo, 2026-12-31), or with `u` (first 8 characters of the ID) one player over time: `days` and `l` = [five-minute step since `from`, `q`/`c`/`m`, number]. Only for players whose public ID stands in the secret `OWNER` (one or several, with commas); everybody else gets `owner`. The server checks the secret `id`, not the app. Not assigned to anybody: connected devices, invitation links, alarms, calls between objects, very old apps without an ID.
- Leaves again before go-live: the row and the page in the app (`gemeinsam/challenge/auslastung.*`), then this, with the binding `AE` and the object `stat`.

## Work on it

- `npm install`, `npm test` (plays whole challenges with short times, about 20 seconds).
- Cloudflare deploys the folder `server` from `main` (Workers Builds, root directory `server`, command `npx wrangler deploy`). A merge to `main` is live.

## Daily limit reached

When Cloudflare refuses a call because a limit of the free plan is used up, the answer is `503 {error: "limit", reset}`, `reset` = the next 00:00 UTC, and the page of an invitation says so. The app shows it with the local time (`ERR("limit")` in `gemeinsam/challenge/challenge.js`). A result stays on the phone and is sent again. Cloudflare names no fixed words for this error: the server knows several (`fetch` in `src/index.js`); if another one turns up, add it there. The tests make it with the variable `FAIL`.
