# Release playtest

## Return Fire · 1.1

The mouse pilot completed twelve legs, five mass assaults and three supervisors in 7:25 of active combat. It took 15 core hits, lost 28 recruits, opened 42 crates and finished with 82 survivors and 76 clock integrity. Enemies fired 873 rounds. Restarting and parking at center lost the clock in 17 seconds. A separate parked maximum-offense build lost four defenders to the final mass assault. The same build stopped every attacker when piloted.

![An interceptor crosses Fax Alley as the crew fires on an uplink dish](playtest/crossfire.webp)

![The orbital bridge fills with incoming ranks while the crew sweeps the left flank](playtest/mass-assault.webp)

![The Calendar God powers its third phase with two satellite dishes](playtest/calendar-3.webp)

The browser exercised keyboard, mouse and emulated phone touch, pause, overtime, defeat, restart, stored records and chapter selection. The dense render fixture reached 630 combined crew members, targets and shots. Its median and 95th-percentile frame intervals both measured 16.7 ms in this headless Chromium run. The opening film has native playback controls and captions. The cabinet’s Start shift button skips the film entirely.

### Inline film on touch devices

The cabinet keeps one inline player on the page. A WebKit test using an iPhone touch viewport taps Watch intro with sound enabled, seeks into the printer scene, returns to the title, replays the film and enters the shift. Two additional cases simulate a denied play request and an invalid inline video response. The first exposes a working Play film button. The second retrieves the full-size MP4 and plays it on the same screen. These checks use WebKit on Linux. Physical iPhone Safari remains a separate check.

Run `node scripts/intro-check.mjs <site-url>` with Playwright WebKit and H.264/AAC decoding installed. Set `WEBKIT_PATH` for a custom WebKit build. The ordinary case uses live media. Only the two recovery cases inject failures.

## Original 1.0 playtest

The browser suite drove the desktop campaign with actual mouse movement and isolated its animation clock to make the run repeatable. It inspected game state for steering. It used the unmodified reward, damage, boss and progression rules. The phone exercise sent touch start, move and end events through Chromium’s mobile emulation.

| Check | Observed result |
| --- | --- |
| Keyboard and mouse | Left and D moved in opposite directions. The mouse pilot aimed through the full campaign. |
| Opening choice | The first staffing crate added visible teammates. Later paired supply crates awarded a single choice. |
| Threats and progression | Both phases of all three supervisors were observed. The pilot opened 19 crates, destroyed 703 hostiles, peaked at 94 crew and scored 43,280. |
| Completion and replay | The clock rang after 141.55 seconds of active combat, excluding shift-clear interludes. Overtime preserved the build. Restart returned to shift one with fresh stats. |
| Defeat and recovery | An unattended run took a crew loss and failed after 29.07 seconds. Retry returned to a playable shift. |
| Pause and persistence | The clock stopped during pause. Reload retained mute, high score and chapter unlocks. The final shift was selectable from the cabinet. |
| Mobile and sizes | A 390 × 844 emulated touch drag moved the formation. Layout checks included 320 × 568, 844 × 390 and 1024 × 768. |
| Separate synthetic load | A 96-person crew faced 230 seeded haulers. The browser fixture reached 701 total active defenders, targets and shots. In this 120-frame headless Chromium sample, the median interval was 16.7 ms and the 95th percentile was 16.8 ms. |
| Public release | Fresh desktop and mobile-emulated contexts loaded the public Vercel alias, opened the first crate, scored, paused and resumed. The production check used wall time and the public interface. |

The automated checks assess responsiveness, reachable outcomes and presentation. The throughput sample is specific to this machine. Mobile hardware and Safari remain outside the measured coverage.

## Storyboard comparison

**First decision.** Frame three called for a visible recruitment payoff. Nell and four colleagues are on screen before the player decides between compute and autonomous agents.

![Two supply crates on the rooftop](playtest/supply-choice.webp)

**Rush hour.** The repeated red eyes make a formation readable even at a distance. The teal hall separates the middle shift from the rooftop. A single target was too easy to erase in early tests, so regular waves now get a second formation on the opposite side.

![Two-dimensional sprite formations in the server hall](playtest/rack-rush.webp)

**Fully booked.** Frame seven specified a halo above the crowd. The remaining calendar face, striped danger lanes, 94 crew members and both projectile colors are visible during phase two.

![Calendar God during its second phase](playtest/calendar-god.webp)

**Shift receipt.** Frame eight is playable in both directions. Overtime retains the crew. New shift starts a fresh department.

![Victory screen with overtime and replay controls](playtest/shift-receipt.webp)

[Phone play capture](playtest/mobile-play.webp) · [Cabinet title screen](playtest/cabinet.webp) · [Original storyboard](../STORYBOARD.md)
