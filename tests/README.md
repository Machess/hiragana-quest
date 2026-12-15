# Test bots

Playwright scripts that play the app like a child would and check that each feature still works. They aren't part of the app: the service worker and the APK build both skip this folder.

## Setup

```bash
pip install playwright
python3 -m playwright install chromium
```

Serve the repo root on port 8765, then run the bots from this folder:

```bash
cd ..   && python3 -m http.server 8765 &   # repo root
cd tests && python3 -u run.py 2
```

Screenshots go to `tests/shots/`, which git ignores. Each bot prints what it checked and ends with an error if something is off.

## The bots

| Bot | Checks |
|---|---|
| `run.py N` | N full Adventures for a new player (regression: planner, games, endings, stamps) |
| `row_test.py` | rows first: pairs to Level 2, row day, row stages, travel on gold |
| `new_test.py [cases]` | home tiles, picture books, the Journey screen for new and older players |
| `trip_test.py [cases]` | Journey trips, arrival days, tickets, the bullet train |
| `journey_test.py` | which paintings open where, and the Journey screen |
| `tutor_test.py` | tutor pace: hold, catch-up, off |
| `choices_test.py` | never fewer than 5 choices in each game, and the practice plan |
| `progress_test.py` | review days, spacing and mix-ups |
| `hint_test.py` | hints in Hidden hiragana (cost in koban, revealed spots) |
| `hidden_test.py` | Hidden hiragana in every painting |
| `newpaint2_test.py` | the newest paintings and their hiding spots |
| `marks_games.py SET` | Dojo games with ゛ ゜ and combined-sound targets, plus little っ |
| `dojo_cover.py` | every Dojo game covers all chosen hiragana, Again, Sushi and Memory rounds |
| `room_test.py` | Mochi's room: buying, placing, swapping |
| `costume_test.py` | the Dressing Room and Mochi's looks |
| `town_test.py [directions]` | Mochi's Town topics |
| `sound_test.py` | speech speed (clip lengths) and the setting |
| `backup_test.py` | saving and restoring a backup, and a bad file |
| `smoke.py` | the app starts, a new player, main screens and an Adventure open (runs on GitHub) |
