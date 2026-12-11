# Balancing

The opening staffing crate gives Nell four visible coworkers. Paired offers share a fuse. A small crew gets recruitment offers and a damaged clock increases the chance of a repair. Repairs, armor and hiring compete with offensive upgrades for time on target.

| Shift | Combat before supervisor | Mass assaults | Boss durability |
| --- | ---: | --- | ---: |
| Graveyard Shift | 110 s | Reply-All Storm, 90 | 330 |
| Rack and Ruin | 126 s | Rack Stampede, 128. Emergency Failover, 162 | 1,250 |
| Out of Office | 141 s | Calendar Flood, 198. Everyone’s Invited, 320 | 2,800 |
| Cold Storage | 123 s | Restore Queue, 198. Full Tape Recall, 300 | 3,000 |
| Good Morning, World | 142 s | Sound Check, 216. Everybody Up, 340 | 3,550 |

Each shift has four legs. Echelons cross the aisle, pincers open both shoulders, escorts screen armored targets and approaching dishes have upload deadlines. The initial clock is 100. The 642 seconds in the table exclude boss fights, pauses and intermissions. Bosses persist until defeated.

## Fire and counterplay

An enemy’s muzzle lights up before release. Aim locks at release. A pink round tests Nell’s central cyan diamond. A hit spends a shield or takes clock integrity and a fraction of the current crew, followed by a short grace period. The crew’s full width still matters against incoming bodies. Large armies can dodge through narrow gaps and cover several columns with fire.

Supervisors expose a gold weak point. At 55 percent durability each deploys linked dishes. The Calendar God calls another set at 24 percent and adds a moving curtain to its fans and lane stamps. Players can draw the aimed fire away from a dish before crossing to destroy it.

## Mass assaults

A 2.8-second alarm names the incoming wave and displays its headcount. Light ranks close quickly, armored ranks carry extra weight, and later formations enter from both sides. The engine admits a rank as capacity opens. The remaining counter includes incoming reinforcements. Rank contacts and leaks resolve in short groups. Clearing at least 35 percent earns a destructible relief crate tailored to the surviving crew and clock.

In the 320-attacker test, a stationary 96-person build with capped rate, power, splash and penetration stopped 299. Four defenders and five integrity were lost. Steering the same build and seed stopped all 320. The test uses actual damage and spawn rules.

## Repeatable runs

`npm run balance` compares an aiming pilot with a pilot that also predicts projectile intersections on five fixed seeds. In the three-shift release the aiming-only pilot lost all five. The dodging pilot won three in 440, 451 and 555 seconds of active combat. Two runs ended in the first shift. These measurements describe automated routes. Five-shift runs on seeds 8, 29 and 17 cleared the summit in 762, 755 and 873 active seconds. On seed 17, a direct-start pilot that aimed but did not dodge lost both new shifts. Human completion times and win rates have yet to be measured.

Overtime retains the surviving build and revisits all five shifts with more ranks, faster enemies and tougher supervisors. Direct chapter starts remain available for practice.

## Survival

Each watch starts with Nell, two guards, two agents and one level of penetration. Supply pairs return every 7.5 active seconds when the bridge is clear of a mass assault. A new wave starts every 20 active seconds, including during boss fights. The wave number increases formation size, durability and firing coverage, and shortens reinforcement intervals. Reinforcement size and cadence have caps to keep the bridge readable. Enemy durability continues rising beyond those caps.

Each arena schedules a mass assault at 34 seconds and a supervisor at 62 seconds, after any remaining assault ranks clear. A boss kill repairs ten clock points. The crew, build, score and wave timer carry forward. The arena cycles through the rooftop, hall, orbit, vault and summit, then back to the rooftop. Each full circuit strengthens supervisors and their escorts.

Before the vault and summit were added, seeds 17 and 29 ended at waves 16 and 13. Seeds 3, 8 and 41 survived a 20-minute simulation budget and reached wave 59. The budget includes boss destruction sequences, which pause the active watch timer.
