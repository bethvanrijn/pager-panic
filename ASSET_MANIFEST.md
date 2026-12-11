# Asset manifest

| Source | Shipped asset | Production |
| --- | --- | --- |
| `art/cabinet-cover.png` | `public/art/cover.webp` | Original generated key art. A red receipt-printer kaiju towers over Nell and a friendly CRT on an office roof. Negative space at left holds the accessible HTML title. |
| `art/locations.png` | `public/art/shift-{0,1,2}.webp` | Original generated three-strip location painting. The strips are independently cropped and compressed. The renderer places the service bridge in front of each scene. |
| `art/atlas.py` | `atlas.png`, `atlas.json` | Hand-authored pixel geometry rendered with Pillow. Each row has four square frames. Human, robot and supply tiles are 40 × 40. Boss tiles are 96 × 96. Actors use a centered draw origin with the contact shadow beneath the boots. |
| Same atlas source | Named PNG portraits and `dawn.png`, `offline.png` | Cabinet icon, manual illustrations, shift previews and two distinct end-screen clock faces. |
| `art/storyboard.py` | `docs/art/storyboard.png` | Original eight-panel design sheet committed before the game implementation. |
| `src/renderer.js` | Runtime canvas | Bridge decking, hazard stripes, clock, crate counters, projectiles, rings, shrapnel, damage numerals, shields and supervisor wreckage. |
| `src/icons.js`, `src/style.css` | Cabinet controls and interface | Local SVG interface symbols, title treatment, responsive screen surrounds, menus and reports. |
| `src/audio.js` | Runtime Web Audio | Original sequenced pulse in three registers, pager arpeggios, weapons, warning tones and destruction cues. |
| `public/fonts/` | Self-hosted Latin WOFF2 | Press Start 2P, Barlow and IBM Plex Mono via Fontsource. The license texts accompany the files. |
| `scripts/playtest.mjs` | `docs/playtest/` | Captures from actual browser play, cropped and encoded as WebP for publication. |

## Atlas cast

Nell, developers and security engineers wear different caps and carry terminals. Desk Buddies hover on fins, Night Rovers use treads, and Pocket Gods have a faceted core. Script Kids, Desk Bots, the Hood Union, Calendar Invites, Invoice Haulers, Fork Clerks and Reply-All Swarms each occupy a named atlas row. The Ticket Tyrant, Load Bearer and Calendar God use the larger rows.

The illustration masters were generated with OpenAI image generation. All visual reference material listed in the design document stayed outside the release. To regenerate the drawn sheets, install Pillow for Python 3 and run the two scripts under `art/` from any working directory.
