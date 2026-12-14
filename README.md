# makefun-spot-difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/MomodKASKUS/makefun-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/MomodKASKUS/makefun-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Twin Scenes** — a spot-the-difference game with three hand-drawn, procedurally rendered scenes side by side: a harbor at dawn, a lantern-lit night market, and a windmill meadow. Eight details quietly change in the twin picture; click either picture to ring a difference on both, beat the three-minute clock, spend hints wisely (they pulse around one hiding difference), and chain finds for streak bonuses. Wrong clicks cost points and seconds. Full keyboard play (arrows/WASD + Enter, H hint, R restart, P pause, 1–3 scene), synthesized WebAudio sound, star ratings, and best scores — all in static files with no libraries, no assets and no network requests. Both pictures are drawn by the same code with named mutations switched on, so everything that is not a difference is identical.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (copies `game/` and `screenshots/` out and writes `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's frozen screenshot states listed in `shots.json` (for example `/?shot=play&level=1&found=sun,lighthouse,cat`).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
