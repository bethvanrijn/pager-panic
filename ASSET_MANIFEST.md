# Asset manifest

| Source | Shipped asset | Production |
| --- | --- | --- |
| `art/cabinet-cover.png` | `public/art/cover.webp` | Original generated key art. A red receipt-printer kaiju towers over Nell and a friendly CRT on an office roof. Negative space at left holds the accessible HTML title. |
| `art/locations.png` | `public/art/shift-{0,1,2}.webp` | Original generated three-strip location painting. The strips are independently cropped and compressed. The renderer places the service bridge in front of each scene. |
| `art/atlas.py` | `atlas.png`, `atlas.json` | Hand-authored pixel geometry rendered with Pillow. Each row has four square frames. Human, robot and supply tiles are 40 × 40. Boss tiles are 96 × 96. Actors use a centered draw origin with the contact shadow beneath the boots. |
| Same atlas source | Named PNG portraits and `dawn.png`, `offline.png` | Cabinet icon, manual illustrations, shift previews and two distinct end-screen clock faces. |
| `art/atlas.py`, `art/pocket.py` | `pencil-tag.png`, `pocket-web.png`, `pocket-paint.png` | A torn label on the bridge and two small drawings Nell can unfold. The larger illustrations use pencil strokes and a broken wash on transparent backgrounds. |
| `art/storyboard.py` | `docs/art/storyboard.png` | Original eight-panel design sheet committed before the game implementation. |
| `src/renderer.js` | Runtime canvas | Bridge decking, hazard stripes, clock, crate counters, projectiles, rings, shrapnel, damage numerals, shields and supervisor wreckage. |
| `src/icons.js`, `src/style.css` | Cabinet controls and interface | Local SVG interface symbols, title treatment, responsive screen surrounds, menus and reports. |
| `src/audio.js` | Runtime Web Audio | Original sequenced pulse in five registers, pager arpeggios, weapons, warning tones and destruction cues. |
| `public/fonts/` | Self-hosted Latin WOFF2 | Press Start 2P, Barlow and IBM Plex Mono via Fontsource. The license texts accompany the files. |
| `scripts/playtest.mjs` | `docs/playtest/` | Captures from actual browser play, cropped and encoded as WebP for publication. |

## Atlas cast

Nell, developers and security engineers wear different caps and carry terminals. Desk Buddies hover on fins, Night Rovers use treads, and Pocket Gods have a faceted core. Script Kids, Desk Bots, the Hood Union, Calendar Invites, Invoice Haulers, Fork Clerks and Reply-All Swarms each occupy a named atlas row. The Fax Interceptor and tracked uplink dish have their own four-frame rows. Spool Divers brake on their reels and Bellhops flash their clappers. The Ticket Tyrant, Load Bearer, Calendar God, Tape Worm and Snooze Director use the larger rows.

The illustration masters were generated with OpenAI image generation. All visual reference material listed in the design document stayed outside the release. To regenerate the drawn sheets, install Pillow for Python 3 and run `art/atlas.py` and `art/storyboard.py` from any working directory.

## Opening film

`art/tyrant-motion.mp4` is the four-second Veo 3.1 Fast image-to-video render generated on fal from a widescreen crop of the original cabinet cover. The Ticket Tyrant raises its claws and tears off the cancellation slip. `art/intro.py` cuts the full performance into the second scene, animates the rooftop and server-hall paintings, and stages the crew and swarm using the gameplay atlas. It draws the cancellation receipt and generates the pager tones and music.

Wide screens play the 14-second 1920 × 1080 H.264/AAC master at 24 frames per second. The compositor keeps the original printer footage at full resolution, draws type at the output size and scales the atlas sprites with nearest-neighbor sampling. The phone player uses one-second WebP sheets at 12 frames per second with a separate PCM score. The portrait layout reframes Nell, the printer shot, the server hall and the title. If the browser blocks HD playback or the connection stalls, the player continues from the same point using the canvas sheets. Both players use the same English captions.

The compositor requires Python, Pillow, fonttools with WOFF support, NumPy and FFmpeg. Add `--hd-only` to either render script to rebuild the HD films while keeping the existing canvas sheets and audio.

## Campaign dispatches

`art/interludes.py` animates all five locations and the sprite atlas. The four seven-second films each have a six-note synth cue, English captions, a downloadable 1080p master at 24 frames per second and separately composed landscape and portrait frame sheets at 12 frames per second. Run the script with the same Python environment and FFmpeg used for the opening short. The outputs live in `public/media/forwarding/`, `public/media/reservation/`, `public/media/restore/` and `public/media/airtime/`.

## Expansion illustrations

The built-in OpenAI image generator produced two standalone backgrounds. Each shipped landscape is 1200 × 675 WebP. The shared prompt requested a wide 16-bit pixel-art arcade background with strong silhouettes on both sides, an open center receding to the horizon, crisp stepped pixels, and no characters, lettering or HUD.

- **Cold Storage.** “An abyssal municipal cold-storage vault on the ocean floor. Submerged ranks of enormous magnetic tape reels in bronze pressure housings, kilometers of dark fibre, oval submersible work lights, long strands of kelp, schools of tiny glowing fish in a vast cobalt abyss. Silver cyan and lavender lights and a tiny yellow submarine for scale. Moody quiet blue water, black violet shadows.” [Shipped illustration](public/art/shift-3.webp)
- **Good Morning, World.** “A colossal municipal dawn-broadcast tower on a mountain summit above a sea of clouds. Huge brass horn loudspeakers and radio masts flanking an industrial rooftop catwalk, miles of city waking in the valley, tangerine sun with crimson and apricot sky, distant indigo mountains, striped cables. A triumphant warm early morning.” [Shipped illustration](public/art/shift-4.webp)
