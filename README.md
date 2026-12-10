# Neko's Advent

Open `index.html` in a browser. To try every day before December, add `?preview` to the URL. To see every door already opened and every toy in the Toy Box, add `?preview=all`. Neither is saved, and neither changes her real progress.

- **Themes:** use the 🏠 🧜‍♀️ 🎤 buttons in the bottom-left. Progress and stickers are shared between themes.
- **Grown-up mode:** tap the big title 5 times quickly, or press `Shift+P`. From there you can set a pretend date, unlock all doors, write a note for any day, or reset.
- **Games:** each day's words and settings live in `shared/days.js`. The bigger games for days 11 to 25 live in `shared/games.js`, with their styles in `shared/games.css`. The smaller games and the memory match live in `shared/advent.js`.
- **Voice:** the spoken lines are MP3 files in `audio/`, recorded with Google Cloud Text-to-Speech (voice: Chirp 3 HD "Despina").
  - After you change any text in `shared/days.js`, run `node tools/make-voice.js`. It sends only new or changed lines to Google.
  - The API key comes from `GOOGLE_TTS_KEY` or `~/.config/dutch-practice/google-tts-key`. Never commit the key.
  - To fix how a word sounds, edit the `PRONOUNCE` list at the top of `tools/make-voice.js`. "Neko" is spelled "Neeko" there. Then re-run with `--force`.
  - To change the voice, edit `VOICE` in the same file and re-run with `--force`.
- **Toy Box:** every finished day unlocks a 3D toy. Open it with the 🎠 button in the bottom-right, by tapping a sticker shelf, or with "Put it in my toy box!" after a game.
  - She can swipe to spin the merry-go-round and tap a toy to bring it up close.
  - Each tap makes the toy do a trick and talk. Swiping turns the toy around.
  - The 🎨 button in the toy box picks the place, the toy look and the song. Her choices are saved, and the sticker pictures follow the toy look.
    - Places: the merry-go-round, a snow village where the toys wander about, a snowy street to slide along, and a snowy hill with every toy in view.
    - Looks: Classic, Felt, Paper and Clay. Each look has its own 25 toy designs: Felt plushies in `shared/toy-felt.js`, Paper cut-outs in `shared/toy-paper.js` and Clay figures in `shared/toy-clay.js`. `shared/toy-looks.js` holds the materials and helpers they share.
  - The toy models are in `shared/toys.js`, one `BUILD[n]` per day. They're built from simple shapes, so there are no image files.
  - The 3D library is saved in `vendor/three.min.js`, so it works offline.
