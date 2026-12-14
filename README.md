[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/markcc830-creator/fishing-game-20261214/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/markcc830-creator/fishing-game-20261214/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# 🏮 Lantern Tide

A complete, original **fishing game** that plays offline in a desktop
browser from static files. Fish a lantern-lit lake from dawn to moonrise:
cast into the deep lane, strike when the bobber plunges, reel against the
tension bar, sell the day's catch, and spend it on tackle, new waters and
the legend at the bottom of Moonfall Cove.

## Play

Open `game/index.html` in Chrome (or serve the folder: `node serve.ts`,
then http://localhost:8080). No network, no build step, no dependencies —
all art is painted on canvas at runtime and all sound is synthesized with
WebAudio. Progress saves to `localStorage`; `?seed=1234` makes a day
reproducible.

- **Cast** — aim with the mouse (or ← →), hold SPACE / mouse to charge
  power, release to cast. The dotted arc previews the landing; the deep
  lane holds bigger, rarer fish, and your rod decides how far you reach.
- **Bite** — a chosen fish circles the bait and nibbles; when the bobber
  plunges and ❗ shows, strike at once. Too early spooks it, too late and
  the bait is gone.
- **Fight** — hold to reel while the tension bar climbs toward the SNAP
  line. A flashing fish telegraphs a surge: release, let it run, then
  reel again. Line upgrades buy tension headroom.
- **The day** — dawn → midday → dusk → night, and species feed at their
  own hours. Three daily quests pay bonus coins; the day log and the
  end-of-day summary show what the day was worth.
- **Progression** — 12 species from Pale Minnow to the Paper Ghost Carp,
  each with rarity, weight, price and a painted portrait in the almanac
  (L). The tackle shop (B) upgrades rod, line and bait through four
  tiers each; Lantern Deep and Moonfall Cove unlock for coins (1 · 2 · 3).

## Layout

- `game/index.html` — page shell and CSS
- `game/src/data.js` — species, spots, gear, quests (all original)
- `game/src/state.js` — casting, fish behaviour, bite, tension fight,
  coins, quests, day clock, save/load
- `game/src/art.js` — canvas painters: sky/water by hour, dock and
  lanterns, the angler, species-patterned fish, bobber
- `game/src/render.js` — scene, HUD, day log, shop, almanac, overlays
- `game/src/audio.js` — WebAudio synth: cast, plop, bite, splash, fanfare
- `game/src/rng.js` — seeded RNG (days and screenshots are reproducible)
- `game/src/main.js` — input, game loop, screenshot staging
  (`?shot=cover|cast|fight|shop`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — tiny static server for local play

## Verify the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.
