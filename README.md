# granite-aurora-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/xiaoranbot/granite-aurora-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/xiaoranbot/granite-aurora-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Granite & Aurora is a complete championship curling game in the browser: a top-down sheet with a painted house, crimson Aurora against gold Granite, real house scoring with hammer, blank ends, hog-line and free-guard rules, spin-driven curl that grows as the stone slows, elastic takeouts, and sweeping — wiggle the mouse or alternate A / D — that carries the stone farther and holds it straighter, leaving a visible brush trail on the ice. Play three AI skips over 4, 6 or 8 ends, a two-player match on one sheet, or six training drills (draw to the button, corner guard, hit and roll, freeze, the double, raise the guard). Procedural WebAudio gives stone rumble, granite clacks, brush swish and crowd swells; no assets and no network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Aim with the mouse, drag back and release to set weight (guard to peel), Q / E flips the handle turn, and sweep while the stone slides. The hand-in program is `main.ts`: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3gk6xaeb&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
