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

Nell, developers and security engineers wear different caps and carry terminals. Desk Buddies hover on fins, Night Rovers use treads, and Pocket Gods have a faceted core. Script Kids, Desk Bots, the Hood Union, Calendar Invites, Invoice Haulers, Fork Clerks and Reply-All Swarms each occupy a named atlas row. The Fax Interceptor and tracked uplink dish have their own four-frame rows. The Ticket Tyrant, Load Bearer and Calendar God use the larger rows.

The illustration masters were generated with OpenAI image generation. All visual reference material listed in the design document stayed outside the release. To regenerate the drawn sheets, install Pillow for Python 3 and run `art/atlas.py` and `art/storyboard.py` from any working directory.

## Opening film

`art/tyrant-motion.mp4` is the four-second Veo 3.1 Fast image-to-video render generated on fal from a widescreen crop of the original cabinet cover. The Ticket Tyrant raises its claws and tears off the cancellation slip. `art/intro.py` cuts the full performance into the second scene, animates the rooftop and server-hall paintings, and stages the crew and swarm using the gameplay atlas. It draws the cancellation receipt and generates the pager tones and music. It exports a 14-second 1280 × 720 H.264 film with AAC audio and a matching poster into `public/media/`. The first-visit player draws one-second WebP sheets on canvas at 12 frames per second. The landscape sheets come from the final master. The portrait sheets reframe Nell, the original fal printer shot, the server hall and the title and reposition their lettering. A separate PCM score plays through the cabinet’s Web Audio controls. The downloadable master remains available at the original URL. English captions accompany both canvas layouts. The compositor requires Python, Pillow, fonttools with WOFF support, NumPy and FFmpeg.

## Campaign dispatches

`art/interludes.py` animates the existing clock exchange, cooling hall, orbital bridge and sprite atlas at 12 frames per second. The two seven-second films each have a six-note synth cue, English captions, a downloadable H.264/AAC master and separately composed landscape and portrait frame sheets. Run the script with the same Python environment and FFmpeg used for the opening short. The outputs live in `public/media/forwarding/` and `public/media/reservation/`.
