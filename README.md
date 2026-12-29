# Turntable

An offline React Native collection of 23 board games and two arcade games for Android and iOS. Tap **Set up a table**, choose seats, then tap **Review table** and **Choose a game**. Tap any player portrait during setup to choose from 12 characters. Selecting an occupied portrait swaps the two seats’ characters. Use **Menu** to pause, toggle sound or leave. Names, settings and matches stay in memory. Closing the app ends the match.

Local play shares one device. All twenty-five games support two people or one person against the computer. Solo lets you practise both sides in board games except Battleship. In the Arcade category, Solo starts a computer bout or a five-stage throwing challenge. Three or four local players can choose Chinese Checkers, Firefly Garden, Harbor Guilds, Cloud Flocks, Memory Match, Quick Math, Dots and Boxes, Ludo or Snakes and Ladders. Choose 1 vs AI to select Beginner, Moderate (default) or Expert. Expert searches the full Tic-Tac-Toe tree. Other games use board-specific preferences. Snakes and Ladders is pure chance. See the [simulation results](docs/ai-balance.md).

| Game | Rules in this build |
| --- | --- |
| Chess | White moves first. Tap a piece and a legal destination. Move the king two squares to castle. Choose a promotion piece after tapping the last rank. Flip the board or confirm resignation on your turn |
| Sumo Clash | Drag to steer, hold to charge and release to dash. Tap for a quick push. First to three ring-outs wins. In local play each player uses their own thumb pad at the same time |
| Blade Spin | Tap to throw. Land a knife for one point, slice an apple for two bonus points. Hitting a blade ends the turn. Clear five solo stages or compare scores across three matched rounds |
| Memory Match | 16 cards, eight pairs. Keep playing after a match. Most pairs wins |
| Quick Math | Six questions per player across four arithmetic operations. Most correct answers wins |
| Hex | 11×11. Connect the matching edges. No opening swap |
| Havannah | Five cells per side. Bridge two corners, fork across three non-corner edges or enclose a space |
| Chinese Checkers | 121-hole star. Tap a marble and any highlighted step or chained jump. Fill the opposite camp. Threefold repetition draws |
| Cliff Drift | Push with friendly support and score for ejections and center control over 36 turns |
| Halo Springs | Leap over rings to convert them. Land on springs for points across 24 turns |
| Firefly Garden | Grow groups where each scoring firefly has exactly two friendly neighbors |
| Tide Shift | Placement pushes adjacent rivals outward. Complete a line of four after the slide |
| Harbor Guilds | Claim resource ports, earn adjacency bonuses and automatically trade complete sets |
| Cloud Flocks | Divide flocks between neighboring pastures. Gold spaces count triple |
| Checkers | 8×8 English-style play with mandatory jumps, short kings and a draw after 80 quiet king moves |
| Tic-Tac-Toe | 3×3, three in a line |
| Four in a Row | 7×6 gravity grid, tap any cell in a column |
| Gomoku | 15×15 freestyle, five or more wins |
| Reversi | 8×8, automatic passes, most discs wins |
| Go | 19×19, positional superko, area scoring and 7.5 komi. Capture dead groups before two passes |
| Battleship | 10×10, automatic placement of ships sized 5, 4, 3, 3 and 2. Hit all 17 segments |
| Dots and Boxes | 5×5 dots, 16 boxes. Completing a box earns another turn |
| Ultimate Tic-Tac-Toe | 9×9, play anywhere open if sent to a closed board |
| Ludo | Four tokens per seat, six to enter, star safety, no blockades, third consecutive six forfeits the roll, exact finish |
| Snakes and Ladders | Start on 1, follow numbered arrows, exact roll to 100 |

## Chess

Play without a clock. Solo controls both colors. In 1 vs AI you play White. The computer uses three levels of tactical evaluation, with no assigned rating. Two phones automatically face their own pieces. The move list uses algebraic notation. A red square marks a king in check.

Checkmate wins. Stalemate, insufficient material, threefold repetition and the 50-move rule end the game automatically. Rules and notation use [chess.js 1.4.0](docs/chess-js-license.txt). Run `node --test tests/chess.mjs` for reference positions and special moves.

## Play on two phones

All twenty-five games support two seats over a shared private network. Install a native build on both phones using the development instructions below. Expo Go lacks the TCP module. The HTML gallery includes local two-player games for Memory Match and Dots and Boxes. Wi-Fi play requires a native build.

1. Join the same trusted Wi-Fi network or turn on a personal hotspot on one phone and connect the other phone to it. Allow local network access when prompted.
2. Open **Wi-Fi · Two phones** on both devices. Tap **Create room** on the host and choose a game.
3. Find the matching room name on the second phone and tap **Join**. The host taps **Start match** once the second seat is filled.
4. Keep both apps open. The host controls seat one and validates moves and rolls. If disconnected, create a new room.

In Sumo Clash the host simulates the bout and sends positions to the second player. Blade Spin sends throw times so both phones resolve the same impacts. Pausing on either phone suspends the arcade match for both players.

Rooms are open to other devices on the network. Discovery uses Bonjour / Android NSD over multicast DNS. Use a trusted private IPv4 network that allows multicast and direct connections. Traffic over TCP port 43521 is unencrypted. Avoid public networks and port forwarding. If the connection times out, check permissions and try a private network that allows communication between devices. Some hotspots isolate clients.

## Expo Android previews

From your linked playmint checkout with Node 24, Git and the EAS CLI installed, run `npm run preview:android`. This builds a temporary clone of the latest GitHub main, preserves the Expo project ID from your local app.json and requests a clean build. It excludes uncommitted work. Set `EXPO_PROJECT_ID` if your project's ID lives outside app.json. Run `npm run preview:android -- --check` to verify source without starting a build.

A plain `eas build` uploads your working directory. It does not fetch GitHub changes. The preview pre-install check rejects outdated commits and generated Android projects. The resulting launcher label is Mint followed by the short commit.

## GitHub Android previews

Each push to [main](https://github.com/mihirshiroya/playmint/commits/main/) starts a clean [Android preview](https://github.com/mihirshiroya/playmint/actions/workflows/android-preview.yml?query=branch%3Amain). Match the first seven characters of the latest commit to the workflow run. A link to a previous artifact always downloads that older build.

Download the Turntable-Android artifact, extract the ZIP and install the APK. Tap **Open** in the installer or use **Mint** followed by the seven-character commit. The yellow Welcome screen shows the same revision. The new preview package is `com.mihirshiroya.playmint.preview`. An existing Turntable installation can remain on the phone and will still open its own version. New previews update the preview package when signed with the same key.

The workflow verifies the installed APK checksum, source revision and rendered startup colors on an Android emulator before uploading the APK. The Android-screens artifact includes screenshots and the checksum in build.txt. Native checks alone do not publish an APK.

## Development

Use Node 24 and npm. Run `npm ci` and `npm start` with an Expo SDK 58 compatible client. For a local native build use `npx expo run:android` with Android Studio or `npx expo run:ios` on macOS with Xcode.

Run `npm run typecheck`, `npm test`, `npm run test:ui` and `npx expo export -p android -p ios --max-workers 2`. Exports check JavaScript and assets only. UI tests mock native audio, haptics and safe areas.

## Device sign-off pending

Record OS, device, build ID and any failures for a small Android phone and an iPhone with insets. No physical device results have been collected. Socket tests use a local loopback connection with Node standing in for the native transport.

- Pair two native devices on Wi-Fi and repeat on a hotspot. Check discovery, room withdrawal, host-only start, turn order, synchronized dice and token landings, Battleship privacy and disconnect handling.

- Cold launch offline on a bundled build. Open player setup, change characters and review the default local pair.
- Try empty, duplicate and long emoji names. Change 4 → Solo → AI → Local and check all names.
- Check seat 4 with the keyboard open and large text. Test Edit and Android back.
- Check VoiceOver and TalkBack focus, seat numbers, selected modes and sound switch.
- Compare normal and reduced motion. Listen for selection, review and edit cues, then mute them. Check haptics on supported hardware.
- Record how many of ten first-time users finish unaided in 30 seconds. Target at least nine.

- Try the large Go board in zoom mode, pass a Battleship match between two people, and check roll, capture and win cues. Confirm pause on background and rematch after a result.

## Opening screens

[Welcome, players, character selection, review and Playroom](docs/opening-flow.png) rendered with React Native Web at 390 × 844 using web substitutes for platform services. Character choices and recent local results last for the current app session. Wi-Fi seats use their default portraits.

The eight animal portraits in `assets/characters` are from [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) under the included MIT license.
