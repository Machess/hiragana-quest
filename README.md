# Hiragana Quest — ひらがな クエスト

A calm, audio-first hiragana learning game for kids aged 6–12. It runs as an offline Progressive Web App (PWA) and as an Android app (APK) that updates itself.
Plain HTML/CSS/JavaScript modules, no build step, no frameworks.

## What's in the app

- **Players:** one profile per child, each with an animal avatar, its own Mochi, progress, koban and stamp card. Grown-up settings sit behind a "hold for 2–3 seconds" gate.
- **Adventure:** the main button shows where Mochi is ("Adventure in Kyoto"). An Adventure takes about 8–10 minutes. It plans the practice each hiragana needs, ends with what was climbed today, and gives a hanko stamp.
- **Mochi's Journey (たび):** the Adventure happens on a trip across Japan.
  - **Trip 1:** each basic row is learned in its own city: あ in Tokyo, か at Mt Fuji, then Shirakawa-go, Kyoto, Nara, Himeji, Miyajima, Nagasaki, Okinawa and Hokkaido.
  - **Trip 2:** a bullet-train trip (Nagoya → Hakata) for the ゛ ゜ rows, little っ and combined sounds.
  - Mochi travels on when a row turns gold. The first Adventure in a new city is an **arrival day**, and every city has a stamp for the stamp rally.
- **Dojo (道場):** pick any hiragana (one, a row, "My tricky ones", "Everything I know"), then a game or **Mixed**.
- **My Hiragana:** the chart as a collection. Each character card has its stroke animation, sound, picture word, level and **Practise** button.
- **Collections:** trophies, row lanterns, stamps and the picture books.
- **Picture books (えほん):** 16 little books, one per city, 4 pages each. Each one uses only hiragana learned before arriving there, so the child can really read it. The picture appears after the child has tried, then Mochi reads it aloud.
- **Hidden hiragana (かくれんぼ):** find hiragana hidden in 16 Japanese-style paintings, with look-alikes as decoys.
- **Mochi's Dressing Room and Mochi's Room (へや):** spend koban on looks for Mochi and furniture for the room.
- **Mochi's Town (もちの まち):** vocabulary topics (Family, Directions) after all 46 basic hiragana are gold.

## How learning progresses

Every hiragana walks its own path:

**👀 Meet → ✍️ Trace → 🖍️ Copy → 👂 Hear it → 🔍 Read it → ✏️ Write it → 🍣 Use it → ⭐ Master**

Hiragana are learned **two at a time** (あい, うえ, お…), **one row at a time**. Each pair climbs levels:

| Level | Medal | Means |
|---|---|---|
| 1 | Bronze | Meet & Write (past Trace and Copy) |
| 2 | Silver | Hear & Read (past Hear it and Read it) |
| 3 | Gold | Use & Mix (past Write it and Use it) |

**Rows first.**
- Each pair goes up to Level 2 with a short level check.
- When the whole row is at Level 2, a **row day** brings it to gold in one go: a row challenge where up to 2 slips are fine (1 slip for rows with fewer than 4 hiragana).
- The row's lantern shows its stage: bronze, silver or gold. A gold row means the next trip leg.

Why this order:
- Tracing is a short bridge only. Forming letters by hand (copying) builds recognition, and tracing alone doesn't (James & Engelhardt, 2012).
- Recognition by sound, then by sight, comes before writing from memory, because recall is harder.
- ⭐ needs right answers on separate days, because spaced practice is what makes it stick.

**Rules**
- Wrong answers never take progress away, and earned trophies are never taken away.
- Choices are never between just 2: there are always at least 5. Spare options are filled with known hiragana first, then ones not met yet (no look-alikes for a brand-new character), so children start seeing what's coming.
- Older saves are placed on the path automatically.

## Grown-ups settings (per player)

- **Tutor pace (optional):** set the row the child's tutor has reached. The app then won't start a row past it; instead, Adventures practise what is known. If the child is behind, the next pair starts sooner. Leave it unset and the app keeps its own pace. Children never see this.
- **Daily play:** no limit, 1–3 Adventures a day, or 15–60 minutes a day. When the limit is reached, Mochi gets sleepy and says good night, but a running game always finishes first. **+1 Adventure / +15 minutes today** gives a little extra.
- **Sound:** how fast Mochi talks (slower speech is time-stretched, so the pitch stays the same), plus volume sliders.
- **Open all hiragana in the Dojo:** for kids who already know some.
- **Backup:** save or restore all progress as a file.

## Games

- **Meet**, then **Write it**: one pad, three ways (trace / copy / from memory). It checks stroke shape, start point, direction and order.
- **Listen & Pick**, **Goldfish Scoop (金魚すくい)**, **Memory Match**, **Karuta (かるた)**: solo vs Mochi, or two players.
- **Sound Detective**, **Spot the Different One**, **Picture Write**, **Dictation**.
- **Read & Match**, **Sushi Train (回転寿司)**, **Stepping Stones (川渡り)**, **Little っ (ちいさい つ)**.
- **Level check / row challenge:** a short, calm quiz.
- **Hidden hiragana:** in the paintings (see above).
- **Word bank** (`js/vocab.js`): word games only use words made entirely of hiragana the child knows.

## Koban (こばん)

Children earn koban (old gold coins) by learning: for right-first-try answers, finished Adventures, climbing steps, ⭐ and gold rows. They spend them on Mochi's looks and room. Things to know:
- Nothing is random, nothing costs real money and nothing expires.
- Trying things on is always free.
- Item names are written in hiragana. Characters not met yet are dimmed, and a speaker button reads the name aloud.
- Prices and earning rates are in `js/wardrobe.js` and `js/room.js`.

## Calm by design

- **Speech never overlaps or rushes.** Each clip waits for the one before it, plus a natural pause.
- **Soft feedback.** A gentle chime for right answers, and small moments for steps and stages. No buzzers, no lives, no "streak lost".
- **Natural stopping point.** "Done for today" ends a session gently.

## Built for a 10" tablet

- **Fixed 1280 × 800 landscape design (16:10)**, scaled evenly to any screen. In portrait, the app asks for the tablet to be turned sideways.
- **Readable and easy to tap:** touch targets are at least 56 px and kids' text at least 18 px.
- **Smooth on mid-range tablets:** only `transform` and `opacity` are animated.
- **Touch:** palm rejection while tracing, and stylus support.

## Android app and updates

The APK is a small WebView app (`android/`) that serves the web files from inside the app at `https://appassets.androidplatform.net`. The JS bridge is `window.HQAndroid` (version, update check, saving backups).

**Building:**
- GitHub Actions (`.github/workflows/apk.yml`) builds a signed APK on every push to `main`.
- It copies the web app into the APK's assets, leaving out `android`, `.github`, `tools` and `tests`.
- The version code is 100 + the run number.
- The release is published as `apk-<versionCode>`, and the 5 newest are kept.
- Signing uses the repository secrets `ANDROID_KEYSTORE` (base64) and `ANDROID_KEYSTORE_PASSWORD`. **Never commit the keystore.**

**Updating:**
- On start, the app checks the latest GitHub release. If there's a newer one, it downloads the APK and hands it to Android's installer.
- Progress is stored on the device and is kept across updates.

**The PWA** (GitHub Pages) updates itself through the service worker:
- On start, only changed files are downloaded.
- An update never applies in the middle of a game.
- An update is all or nothing: if any file fails, the current version keeps running.

**Releasing a new version**
1. Write a one-line note in `tools/release-notes.txt` (shown as "New: …").
2. Run `python3 tools/build.py`. It writes `sw.js` (file list + fingerprints) and `version.json`. Run it after **every** change.
3. Commit and push to `main`. The PWA updates from Pages, and a new APK release appears a few minutes later.

## Run it locally

```bash
python3 -m http.server 8080    # in the repo root, then open http://localhost:8080
```

Service workers and ES modules need a web server, so opening `index.html` as a file won't work.

## Checks and tests

- `node tools/check.mjs` checks the files and data without a browser: `sw.js` is current, every sound exists, picture books only use hiragana learned before their city, paintings and their hiding spots, every city has its painting and book. GitHub runs it on every push, together with a syntax check of all JavaScript and a short smoke test in a real browser (`.github/workflows/checks.yml`).
- `tests/` holds Playwright bots that play through Adventures and check each feature. See `tests/README.md`.

## Project layout

```
index.html, manifest.webmanifest, sw.js   PWA shell, offline cache, updates (sw.js is generated)
version.json                              version, build date, release note (generated)
css/style.css                             all styling
js/main.js        starts the app
js/app.js         the frame: stage scaling, current screen, the player playing, Back button
js/screens/       home (players, home), adventure (an Adventure, Journey screens, good night),
                  chart (My Hiragana, character card), dojo, dressing, collections, grownups
js/session.js     game shell, streaks, step-up moments, adventure planner
js/learn.js       the path, pairs and levels, row stages, tutor pace, choices, trophies
js/journey.js     Mochi's Journey: where Mochi is, the map screen, tickets, which book/painting opens where
js/japan.js       the cities on both trips, the map drawing and the city stamps
js/books.js, js/reader.js   picture books and the reader
js/bedtime.js     daily play limit
js/room.js, js/wardrobe.js  Mochi's room, looks and koban
js/town/          Mochi's Town (Family, Directions)
js/trace.js       tracing engine (KanjiVG strokes, checking, demos)
js/audio.js       speech queue (calm pacing, time stretch), volumes, chimes
js/update.js      PWA update check and Android update bridge
js/store.js       saved state (localStorage)
js/ui.js          helpers, Mochi SVG, trophies, lanterns, grown-up gate
js/lines.js       Mochi's lines in Japanese and English (generated)
js/data.js, js/vocab.js     hiragana, rows, picture words, strokes, word bank (generated)
js/games/         core, extra, more, check, hidden + scenes, tsu
audio/            pre-generated speech: kana, words, vocab, voice, books, room, wardrobe, tsu
img/paintings/    paintings for Hidden hiragana
fonts/            Klee One and M PLUS Rounded 1c (subsetted woff2)
android/          the WebView app and its updater
tools/            build scripts (not shipped)
tests/            Playwright bots (not shipped)
```

## Credits & licences

- Voices: **VOICEVOX:春日部つむぎ** (single hiragana and Mochi) and **VOICEVOX:四国めたん** (words), generated with VOICEVOX Core.
  - Keep these credits visible if you publish the app (the grown-ups screen shows them).
  - Check each character's terms of use before any commercial release.
- Stroke order data: **KanjiVG** © Ulrich Apel, CC BY-SA 3.0 (https://kanjivg.tagaini.net).
- Fonts: **Klee One** (Fontworks) and **M PLUS Rounded 1c**, both SIL Open Font License.
- Mochi, the wardrobe, the room, trophies and lanterns are original SVG drawn in code.
