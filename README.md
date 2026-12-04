# Pale Lantern — Deep Survey

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/goldbee2303-cyber/makefun-space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/goldbee2303-cyber/makefun-space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Entry for the make.fun bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Pilot the survey ship **SV Pale Lantern** across the Quiet Reach: fifteen
planets, wrecks, anomalies and one very patient comet. Thrust and drift
with real momentum, let gravity wells bend your route, scan a site before
you spend the fuel to reach it, and survey what you find. Fuel, hull and
the Sol 24 contract deadline make every route a decision — the far edge
of the chart pays best and forgives least.

Chart 8 sites, gather 900 ◆ of survey data, then bring the Lantern home
to Port Lumen to refuel, repair, sell samples and refit.

- **WASD / arrows** thrust · **Shift** brake · **Space** scan pulse
- **E** survey a nearby site · **F** autopilot along the plotted course
- **Click** a planet or signal to plot a course to it

Static files under `game/`, no build step, no network requests, no
library — plain canvas 2D and DOM. Play locally:

```sh
node serve.ts
# open http://localhost:8080
```

Hand in (writes `game/`, `screenshots/` and `dossier.json`):

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see LICENSE.
