# Moderate AI playtest

Run `node tools/balance.mjs Moderate 40` with Node 24. Append game IDs to filter. Columns count computer wins, losses and draws. Each seed is played from both seats with separate random streams for game events and each player's choices. All 1,688 games finished within 2,400 actions. Go uses only four pairs due to simulation cost.

The opponent uses basic move weights with an 18% chance of overlooking tactics. It still takes a winning five in Gomoku and targets 74% accuracy in Quick Math. The comparison uses the chooser from 03ccc9f and the same opponent. This is a tuning sample. The opponent shares some logic with the computer, and results on these seeds cannot predict human win rates. Checkers and Ludo still favor the computer in this sample. Test those with casual players before further tuning.

| Game ID | Before W/L/D | Moderate W/L/D | Mean actions |
|---|---|---|---|
| hex | 48/32/0 | 43/37/0 | 87 |
| havannah | 64/16/0 | 39/41/0 | 30 |
| chinese | 33/16/31 | 27/18/35 | 184 |
| drift | 61/18/1 | 39/38/3 | 36 |
| orbit | 32/23/25 | 27/28/25 | 24 |
| bloom | 32/35/13 | 33/32/15 | 37 |
| pulse | 42/37/1 | 40/40/0 | 11 |
| market | 42/26/12 | 39/37/4 | 37 |
| flock | 37/30/13 | 35/35/10 | 23 |
| tic | 37/0/43 | 18/14/48 | 8 |
| checkers | 30/34/16 | 43/28/9 | 88 |
| four | 53/26/1 | 44/34/2 | 18 |
| gomoku | 54/26/0 | 40/40/0 | 23 |
| reversi | 41/32/7 | 40/37/3 | 60 |
| go | 5/3/0 | 4/4/0 | 792 |
| sea | 42/38/0 | 39/41/0 | 122 |
| dots | 67/11/2 | 40/31/9 | 40 |
| ultimate | 45/33/2 | 39/38/3 | 33 |
| ludo | 41/39/0 | 46/34/0 | 316 |
| snakes | 40/40/0 | 40/40/0 | 58 |
| memory | 57/17/6 | 35/35/10 | 28 |
| math | 36/25/19 | 34/30/16 | 12 |
