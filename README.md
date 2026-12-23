# ☀ Willowmere Vale — The Lantern Road

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/noble-badger-68-6937/willowmere-vale/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/noble-badger-68-6937/willowmere-vale/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An open-world courier adventure in one living valley, entered in the
[make.fun best open world game competition](https://make.fun/c/best-open-world-game-20261224-0000).
You are Mira, courier of the vale: cross Brindleford Village, Tallow
Windmill, the Mushroom Grove, Willowmere Lake, the Old Stones and Crystal
Falls — on foot and in a brass runabout — deliver the Sunparcel, gather
fallen starshards, and light the Sunspire Beacon at dusk.

![Cover screenshot](screenshots/1-cover.jpg)

## How to play

A chain of five linked tasks (the Lantern Road) pulls you across the whole
map, guided by a golden route line on the ground, a compass, a minimap and
a full map that matches the world. Between tasks, wander freely:

- **8 landmarks** to discover, each with its own people and story
- **12 starshards** hidden around the vale, worth coins and chimes
- **8 villagers** to talk to, sheep and deer that flee, boats on the lake
- A **day-night cycle**: lamps and windows glow, fireflies rise at dusk
- The **brass runabout**: faster on roads, dusty off them, with a speedometer

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Walk (or drive, in the runabout) |
| Shift | Sprint (stamina) |
| E / click | Talk, gather, ride or step out, light the beacon |
| M | Full map with the golden route |
| Mouse | Look around the courier |
| Space | Brake in the runabout |
| P / Esc | Pause |
| R | Restart the day |
| N | Mute |
| Enter | Start / keep exploring |

## Run it

No build step, no library, no assets, no network — plain static files,
every sprite painted and every sound synthesised in code:

```sh
node serve.ts          # then open http://localhost:8080
```

Hand the entry in (copies `game/` and `screenshots/` and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/index.html` — canvas shell
- `game/src/config.js` — constants, palette, helpers
- `game/src/world.js` — landmarks, roads and route graph, houses, people, scatter
- `game/src/quests.js` — the five-task Lantern Road chain
- `game/src/sprites.js` — all painted art: courier, clocktower, windmill, runabout…
- `game/src/render.js` — painted terrain, y-sorted world, golden route, day-night light
- `game/src/hud.js` — task card, compass, minimap, full map, title and victory
- `game/src/audio.js` — WebAudio pad, birdsong, chimes, engine putter
- `game/src/main.js` — game state, input, movement, driving, screenshot poses
- `main.ts` — dossier hand-in, with the vendored `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (cover, map, drive, beacon)

## License

MIT — see [LICENSE](LICENSE).
