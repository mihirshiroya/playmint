# Moderate AI playtest

Run `node tools/balance.mjs Moderate 40` with Node 24. Append game IDs to filter. Columns count computer wins, losses and draws. Each seed is played from both seats with separate random streams for game events and each player's choices. All 1,688 games finished within 2,400 actions. Go uses only four pairs due to simulation cost.

The opponent uses basic move weights with an 18% chance of overlooking tactics. It still takes a winning five in Gomoku and targets 74% accuracy in Quick Math. The comparison uses the chooser from 03ccc9f and the same opponent. This is a tuning sample. The opponent shares some logic with the computer, and results on these seeds cannot predict human win rates.

## Independent seeds

Run `FIRST_SEED=173172 node tools/balance.mjs Moderate 150` for the final column. All 6,308 matches finished. Go has only eight games in each full run. A separate `FIRST_SEED=49123 GO_PAIRS=12 node tools/balance.mjs Moderate 12 go` run split 12–12. Treat Go estimates as particularly uncertain.

| Game ID | Before W/L/D | Moderate W/L/D | Mean actions | New seeds W/L/D |
|---|---|---|---|---|
| hex | 48/32/0 | 46/34/0 | 88 | 160/140/0 |
| havannah | 64/16/0 | 39/41/0 | 30 | 165/135/0 |
| chinese | 33/16/31 | 27/18/35 | 184 | 96/76/128 |
| drift | 61/18/1 | 39/38/3 | 36 | 138/150/12 |
| orbit | 32/23/25 | 27/28/25 | 24 | 114/112/74 |
| bloom | 32/35/13 | 33/32/15 | 37 | 139/121/40 |
| pulse | 42/37/1 | 40/40/0 | 11 | 167/131/2 |
| market | 42/26/12 | 39/37/4 | 37 | 148/120/32 |
| flock | 37/30/13 | 35/35/10 | 23 | 148/111/41 |
| tic | 37/0/43 | 18/14/48 | 8 | 73/62/165 |
| checkers | 30/34/16 | 40/32/8 | 84 | 128/121/51 |
| four | 53/26/1 | 40/39/1 | 16 | 144/154/2 |
| gomoku | 54/26/0 | 40/40/0 | 23 | 170/130/0 |
| reversi | 41/32/7 | 40/37/3 | 60 | 151/129/20 |
| go | 5/3/0 | 3/5/0 | 726 | 5/3/0 |
| sea | 42/38/0 | 39/41/0 | 122 | 145/155/0 |
| dots | 67/11/2 | 40/31/9 | 40 | 144/126/30 |
| ultimate | 45/33/2 | 43/34/3 | 34 | 147/145/8 |
| ludo | 41/39/0 | 38/42/0 | 308 | 162/138/0 |
| snakes | 40/40/0 | 40/40/0 | 58 | 150/150/0 |
| memory | 57/17/6 | 35/35/10 | 28 | 134/121/45 |
| math | 36/25/19 | 34/30/16 | 12 | 104/118/78 |
