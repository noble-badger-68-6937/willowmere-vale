# Willowmere Vale — The Lantern Road

![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)
![rank](https://make.fun/badge/best-open-world-game-20261224-0000/noble-badger-68-6937/willowmere-vale/rank.svg)
![reward](https://make.fun/badge/best-open-world-game-20261224-0000/noble-badger-68-6937/willowmere-vale/reward.svg)

An entry for [Make the best open world game](https://make.fun/c/best-open-world-game-20261224-0000) on make.fun.

A top-down oblique open-world courier adventure in one hand-built valley
(3600×2600 world units). Every sprite is painted from canvas shapes and
every sound is synthesized with WebAudio — no assets, no library, no
network. Courier Mira crosses the vale on foot and in a brass runabout:
deliver the glowing Sunparcel to the windmill, gather five fallen
starshards in the Mushroom Grove, race east over the river bridge to The
Old Stones, then climb and light the Sunspire Beacon at dusk.

## The valley

Eight discoverable landmarks — Brindleford Village (clocktower, plaza
fountain, market stalls), Tallow Windmill, Mushroom Grove, Emberwood,
The Old Stones, Willowmere Lake with its river and wooden bridge,
Crystal Falls, and the Sunspire Beacon — plus wheat fields, flower
meadows, snow-capped peaks, eight talking villagers, sheep, deer and
drifting boats. A golden route (Dijkstra over the road graph) is drawn on
the ground, the minimap and the full map; a compass, quest beacon,
day–night cycle with lamps and fireflies, and a five-task chain with
coin rewards tie the journey together.

## How to play

Press **Enter** or click **START THE ROAD**. Follow the golden route to
the current task target, or wander — discovering landmarks and gathering
the twelve starshards pays coins.

| Key | Action |
| --- | --- |
| WASD / Arrow keys | Walk (or drive & steer in the runabout) |
| Shift | Sprint (stamina) |
| E | Talk, ride / step out, light the beacon |
| Space | Brake in the runabout |
| M | Full map with labelled landmarks |
| P / Esc | Pause |
| N | Mute |
| R | Restart |
| Mouse | Lean the camera; click to interact |

The runabout is faster on roads than across meadows, and its speedometer
shows km/h. Night falls as the clock turns — road lamps, house windows
and fireflies light the way home.

## Run it

```sh
node serve.ts            # then open http://localhost:8080
```

Build the submission dossier (copies `game/` and `screenshots/` and
writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/index.html` — canvas shell
- `game/src/config.js` — constants, palette, drawing helpers
- `game/src/world.js` — landmarks, road graph, houses, NPCs, scatter, colliders
- `game/src/quests.js` — the five-task chain
- `game/src/sprites.js` — all canvas-painted sprites
- `game/src/render.js` — terrain painting, scene rendering, light
- `game/src/hud.js` — task card, compass, minimap, full map, title, victory
- `game/src/audio.js` — WebAudio synth (pads, birdsong, engine, chimes)
- `game/src/main.js` — game state, input, update loop, demo poses
- `main.ts` — dossier builder using the vendored make.fun library
- `vendor/makefun-game.ts` — vendored make.fun library (unchanged)
- `serve.ts` — local static server
