# Portau

An unofficial, fan-made Android version of **Portau**, the two-player card game from Warframe (Tau update). Play the House at six difficulty levels, or pass one phone between two people.

Portau and Warframe belong to Digital Extremes. This project isn't affiliated with them.

## Install

Open the [latest release](../../releases/latest) on your Android phone, tap the `.apk` file to download it, then open it. The first time, Android asks you to allow installs from your browser or Files app. Installing a newer release updates the app and keeps your stats and any saved game.

## What's in it

- Play the House: Beginner, Easy, Normal, Hard, Expert or Master
- Pass & Play for two people on one phone
- Both hands are face up, like the in-game version
- Card sounds, with a special chime for 7-point plays
- Four looks: Fornax (modelled on the in-game table, the default), Lastbloom Lounge, Orokin Marble and Neon 1999; classic white or engraved-metal cards
- Drag a card onto a slot to play it, or onto the discard box to swap it
- Point previews, rules screen, stats per difficulty, and an auto-saved game you can continue

## How it's built

- `web/` holds the whole game: `engine.js` (rules and the computer opponent), `app.js` (screens), `app.css`, `index.html`.
- `android/` is a small full-screen landscape WebView that runs `web/` from the APK.
- `.github/workflows/build-apk.yml` builds a signed APK on every push to `main` and publishes it as a GitHub Release. One-time setup: [docs/SETUP.md](docs/SETUP.md).

## Rules used

Matched to footage of the in-game version: stealing a Joker scores 1 point and ends your turn, a Joker can't fill the last open slot, and swaps cost 1 point with no per-match limit (a card drawn this turn can't be swapped). Normal difficulty copies the in-game House: it always takes the highest score, and when stuck it swaps one card and then discards its hand. Not covered anywhere, so the app uses a 56-card deck (four suits of Ace–King plus 4 Jokers), 4-card hands, one random opening card, a random first player, discards reshuffled into the deck if it runs out, and ties are a draw.
