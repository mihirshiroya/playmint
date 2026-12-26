# Turntable

Playmint's offline React Native table planner for Android and iOS. Choose Solo, 1 vs AI or Local (2–4), optionally enter names, and review or edit the table. The AI seat is a placeholder for a future game. Names and sound preferences reset on cold launch.

## Development

Use Node 24 and npm. Run `npm ci` and `npm start` with an Expo SDK 58 compatible client. For a local native build use `npx expo run:android` with Android Studio or `npx expo run:ios` on macOS with Xcode.

Run `npm run typecheck`, `npm test`, `npm run test:ui` and `npx expo export -p android -p ios --max-workers 2`. Exports check JavaScript and assets only. UI tests mock native audio, haptics and safe areas.

## Device sign-off pending

Record OS, device, build ID and any failures for a small Android phone and an iPhone with insets. No physical device results have been collected.

- Cold launch offline on a bundled build. Review the default local pair in one tap.
- Try empty, duplicate and long emoji names. Change 4 → Solo → AI → Local and check all names.
- Check seat 4 with the keyboard open and large text. Test Edit and Android back.
- Check VoiceOver and TalkBack focus, seat numbers, selected modes and sound switch.
- Compare normal and reduced motion. Listen for selection, review and edit cues, then mute them. Check haptics on supported hardware.
- Record how many of ten first-time users finish unaided in 30 seconds. Target at least nine.

Gameplay awaits a chosen concept and rules.
