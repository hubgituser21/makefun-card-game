# makefun-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hubgituser21/makefun-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hubgituser21/makefun-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Layang Duel** is an original kite-fighting card duel. Painted kite cards battle on the monsoon wind across three skies: fly kites into the Ricefield, Beach and Hill skies, out-power your rival there, and the loser's strings are cut. Built from scratch in plain HTML, CSS and JavaScript (no library, no build step, no network request); every card illustration is painted with canvas and every sound is synthesised with Web Audio.

![The duel table](screenshots/01-table.jpg)

- **Four suits, told apart by colour and shape**: Badai (Storm, red triangle), Hujan (Rain, blue drop), Bambu (Bamboo, green diamond) and Senja (Dusk, gold sun), on a wheel where each beats the next: Badai > Bambu > Hujan > Senja > Badai.
- **Combos**: a wheel edge (+2), a formation of two kites of one suit (+2), the day's monsoon suit (+1 each), and string tricks: Glass String, Tug & Release, Sudden Gust and Reel In.
- **A rival you can read**: each round the AI lays its cards face down first and announces its intent (which sky it pushes, which suit it rides), so you can answer with the suit that beats it.
- **A short campaign**: Pak Danu the patient fisherman, Sari the reckless storm chaser and Juragan Kelana, master of the monsoon, with a reward kite to choose after each win.
- Mouse (click or drag) and keyboard (1-5 to pick a card, A/S/D for a sky, Space to fly, H for help, M to mute).

## Run it

```sh
node serve.ts                              # play at http://localhost:8080
MAKEFUN_OUTPUT_DIR=out node main.ts        # hand the entry in to out/
node tools/shoot.ts                        # retake the screenshots (headless Edge, server running)
node tools/simulate.mjs 300                # headless balance check of the rules and rival AI
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
