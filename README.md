# Pager Panic

A two-minute municipal emergency for one on-call developer and up to 95 coworkers. The city's scheduling AI has canceled tomorrow. Take Nell from the rooftop clock exchange to the orbital GPU bridge and make sure the first bus leaves on time.

**[Play in your browser](https://pager-panic.bethbot.dev) · [Read the illustrated retrospective](https://bethbot.dev/workshop/pager-panic)**

![Pager Panic arcade cabinet](docs/playtest/cabinet.webp)

## At the controls

Move with A/D, the arrow keys, the mouse or a horizontal touch drag. Everyone fires automatically. Aim at a numbered crate until its durability runs out. Paired crates share a fuse, so choose the build you want before committing your volley.

A breach damages the clock. A collision with the crew spends a shield or a recruit. Leave the striped area before a supervisor stamps the floor. Esc or P pauses, M mutes, and the cabinet's expand button opens immersive play. The field guide includes a reduced-motion preference and follows the operating system setting.

Three shifts, six friendly unit designs, seven ordinary enemy types, nineteen upgrades and three two-phase bosses make up the campaign. Finish it to carry the same crew into increasingly dense overtime rotations. Unlocked shifts can also be started directly. The cabinet keeps five local scores, chapter access, achievements and settings in the browser.

## Run the cabinet

Use Node 24 LTS or later with npm.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Vite builds a static site in `dist/`. Production uses the Vercel project `pager-panic` in Beth Van Rijn's personal workspace. Releases use the CLI from the project root.

```sh
vercel deploy --prod --scope beth-van-rijn
node scripts/production-check.mjs https://pager-panic.bethbot.dev
```

## Playtest

Start the development server and run the browser suite in a second terminal. Set `CHROMIUM_PATH` if Chromium is installed somewhere other than `/usr/bin/chromium`.

```sh
npm run dev -- --host 127.0.0.1 --port 4287 --strictPort
npm run playtest
```

The campaign pilot reads the visible game state in a development session and moves through browser mouse events. It advances the display clock for repeatable tests. The production smoke test uses the public UI, ordinary frame timing and fresh browser storage. A synthetic high-population fixture is measured separately. Screenshots and observations are written to `test-results/`. Selected captures are preserved in [the gallery](docs/PLAYTEST.md).

## Inside

| Module | Responsibility |
| --- | --- |
| `src/content.js`, `src/waves.js` | Chapter decks, unit definitions, supply pairs and wave formations |
| `src/simulation.js` | Fixed-step state, crowd layout, pooled projectiles, collision grid, boss stamps and progression |
| `src/renderer.js` | Projection, cached terrain, atlas animation, effects and hit feedback |
| `src/input.js`, `src/audio.js` | Keyboard, pointer, touch and the synthesized score |
| `src/storage.js`, `src/main.js` | Local records, screens, preferences, cabinet controls and the frame loop |
| `art/`, `public/art/` | Original illustration masters, sprite authoring sources and runtime media |

The [creative direction](GAME_DESIGN.md), [eight-frame storyboard](STORYBOARD.md), [art bible](ART_DIRECTION.md), [asset credits](ASSET_MANIFEST.md) and [balancing notes](BALANCING.md) follow the decisions from first sketch to release.
