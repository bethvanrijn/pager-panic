# Pager Panic

An arcade shooting emergency for one on-call developer and up to 95 coworkers. The city's scheduling AI has canceled tomorrow. Take Nell from the rooftop clock exchange through the orbital GPU bridge, down to the seabed and up to the dawn transmitter. The first bus is counting on her.

**[Play in your browser](https://pager-panic.bethbot.dev) · [Watch the opening film](https://pager-panic.bethbot.dev/media/intro.mp4) · [Read the illustrated retrospective](https://bethbot.dev/workshop/pager-panic)**

![Pager Panic arcade cabinet](docs/playtest/cabinet.webp)

The first visit opens the 14-second film in portrait or landscape. **Skip intro** takes you to the title. After you finish or skip it, later visits on this device open on the title screen. **Watch intro** replays it anytime.

## At the controls

Move with A/D, the arrow keys, the mouse or a horizontal touch drag. Everyone fires automatically. Aim at a numbered crate until its durability runs out. Paired crates share a fuse, so choose the build you want before committing your volley.

A breach damages the clock. A collision with the crew spends a shield or a recruit. Leave the striped area before a supervisor stamps the floor. Esc or P pauses, M mutes, and the cabinet's expand button opens immersive play. The field guide includes a reduced-motion preference and follows the operating system setting.

Five shifts span twenty legs. Ten ordinary enemy types, independent uplink dishes, nine mass assaults, nineteen upgrades and five supervisors share the bridge. Fax Interceptors lead your last move. Steer Nell’s cyan diamond between pink rounds. Break the dishes to strip a supervisor’s shield, then hit its gold weak point. The Tape Worm replays a volley from its recorded position. The Snooze Director sweeps three marked lanes in order. Defeat it to carry the same crew into increasingly dense overtime rotations. Unlocked shifts can also be started directly. Players who earned the original campaign victory can start Cold Storage from Shift select. The cabinet keeps five local scores, chapter access, achievements and settings in the browser.

After each of the first four campaign supervisors, a seven-second dispatch follows Nell’s lead into the next arena. Watch it through or choose **Skip scene**. Each unlocked destination offers **Replay dispatch** in Shift select.

Watch the packing labels. When Nell pockets something, tap its line on the cabinet rail to read it. **Field guide → Pocket** keeps the things you have found on this device.

**Survival** is available on the title screen from the first visit. Start with a five-person crew, face a harder wave every 20 seconds and carry your build through repeated supervisor fights. The watch ends when the clock goes offline or you leave. Records tracks your longest survival time, wave and score separately from the campaign.

## High scores

[Campaign](https://pager-panic.bethbot.dev/#scores) · [Shifts](https://pager-panic.bethbot.dev/#scores/shift-1) · [Survival points](https://pager-panic.bethbot.dev/#scores/survival) · [Survival time](https://pager-panic.bethbot.dev/#scores/survival-time)

Open **Records** or tap the trophy. Each board has two pages of ten entries. Your own rank stays visible outside the top 20. Open **High scores** from pause or the result screen, enter three letters and press **Post score**. You can edit the initials and post the same run again. Returning to the cabinet keeps the run available until a new run or page reload.

A Shift 1 start posts a campaign total and the points earned separately in each shift visited. Direct starts in later shifts only qualify for individual shift boards. Overtime stays local. Survival ranks points and duration separately, using the other measure to break ties. Survival never awards clues. Campaign finds stay in Nell’s pocket at the cabinet.

Posting is optional and separate from play statistics. A browser generates a private random key on its first submission. Public boards show initials, scores and ranks, plus Survival time and wave. One browser keeps one best per board. Clearing storage loses access to those entries. Previous local records stay local.

The score service replays fixed-step steering changes against the game simulation and calculates all scores itself. It stores a hash of the separate key and the best results, discarding the moves. This checks that a run is possible. It cannot establish who played it or rule out automation. Verification supports up to one hour of active play and 100,000 steering changes per submission. Longer runs continue locally.

## Run the cabinet

Use Node 24 LTS or later with npm.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Vite binds development and preview to `127.0.0.1` by default. Keep both local. For remote playtests, share a deployed build of `dist/`. Preview applies the production security headers, including the same-origin content policy and framing restrictions.

Vercel functions handle optional play statistics and world scores. The game runs independently of these services. Production uses the Vercel project `pager-panic` in Beth Van Rijn's personal workspace. Releases use the CLI from the project root.

```sh
vercel deploy --prod --scope beth-van-rijn
node scripts/production-check.mjs https://pager-panic.bethbot.dev
node scripts/boards-check.mjs https://pager-panic.bethbot.dev
node scripts/hd-check.mjs https://pager-panic.bethbot.dev
node scripts/survival-check.mjs https://pager-panic.bethbot.dev
node scripts/pocket-check.mjs https://pager-panic.bethbot.dev
```

## Private shift report

[Open the shift report](https://pager-panic-beth-van-rijn.vercel.app/stats) with the team’s Vercel sign-in. Choose 7, 30 or 90 UTC days and open a shift to see deaths and exits by leg and boss. The campaign includes starts from Shift 1. Later direct starts, Overtime and Survival have separate counts. Active play time excludes films, reading and pauses. Idle runs count as exits after 30 minutes and can resume.

Each discovery counts once per browser and clue. Viewing requires at least a second with an expanded page on screen in a focused tab. The most visible expanded page earns time. A likely read requires both ends of the text to appear and enough time in one opening for five words per second. This estimate can miss fast readers or include an unattended page. Existing saves can generate views without new discoveries.

**Field guide → Controls → Share play statistics** clears the random browser ID when turned off. Global Privacy Control and Do Not Track also suppress collection. A fresh browser or reset storage can count as another visitor. The collector stores browser and attempt IDs, progress, coarse durations, timestamps and clue IDs. It does not store IPs, names, clue text or session recordings. A visit prunes data older than the 90-day reporting window. Scores, achievements and unlocked shifts stay local.

Only the production project needs `DATABASE_URL`, linked to the dedicated Neon database. Initialize a fresh database with `npm run analytics:init` in that environment. Keep Vercel Authentication enabled for the team alias. The report handler refuses both public game domains, serves aggregates only and disables caching. Confirm that logged-out requests to the team link require authentication after any domain or protection change.

## Playtest

Start the development server and run the browser suite in a second terminal. Set `CHROMIUM_PATH` if Chromium is installed somewhere other than `/usr/bin/chromium`.

```sh
npm run dev -- --port 4287 --strictPort
npm run playtest
node scripts/analytics-check.mjs
PHONE=1 node scripts/analytics-check.mjs
npm test
npm audit --include=dev
npm run balance
```

After `npm run build`, run `npm run preview` and use `node scripts/post-check.mjs` in a second terminal. This check plays a real round, rejects malformed board data and verifies the replay against a simulated leaderboard on the local preview server. It never posts a public score.

The campaign pilot reads the visible game state in a development session and moves through browser mouse events. It advances the display clock for repeatable tests. The production smoke test uses the public UI, ordinary frame timing and fresh browser storage. A synthetic high-population fixture is measured separately. Screenshots and observations are written to `test-results/`. Selected captures are preserved in [the gallery](docs/PLAYTEST.md).

## Inside

| Module | Responsibility |
| --- | --- |
| `src/content.js`, `src/waves.js` | Chapter decks, unit definitions, supply pairs and wave formations |
| `src/simulation.js` | Fixed-step state, crowd layout, pooled projectiles, collision grid, boss stamps and progression |
| `src/fire.js`, `src/assault.js` | Hostile firing patterns, projectile pools, mass ranks and breach accounting |
| `src/finds.js` | Recoverable papers, recordings and service records for each campaign shift |
| `src/renderer.js` | Projection, cached terrain, atlas animation, effects and hit feedback |
| `src/input.js`, `src/audio.js` | Keyboard, pointer, touch and the synthesized score |
| `src/storage.js`, `src/main.js` | Local records, screens, preferences, cabinet controls and the frame loop |
| `src/scoreboard.js`, `src/score-tape.js`, `leaderboard/verify.js`, `api/scores.js` | World boards, replay validation and per-browser personal bests |
| `art/`, `public/art/` | Original illustration masters, sprite authoring sources and runtime media |

The [creative direction](GAME_DESIGN.md), [eight-frame storyboard](STORYBOARD.md), [art bible](ART_DIRECTION.md), [asset credits](ASSET_MANIFEST.md) and [balancing notes](BALANCING.md) follow the decisions from first sketch to release.
