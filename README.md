# Cloud9: Sky Strikers 3D
A 60-second, original 3D bumper-sports booth game for the Cloud9 x JetBrains Sky's The Limit Hackathon. One player against a bot or two fans on one PC. A second same-origin tab runs the crowd scoreboard.

## Play
1. Choose **1P VS BOT** or **2P BOOTH DUEL**.
2. Steer your hovercraft into the orb, putting it through the opponent's goal. A normal goal is one point; a banked or golden orb goal is two.
3. One-player: mouse or WASD/arrow keys; click or Space to boost. Two-player: WASD + Space/F versus arrows + Enter/right Shift. Two standard gamepads also work.
4. The final 15 seconds activates one of three overdrive modes. On the podium, choose initials, save the score, and download an MVP PNG.
5. TV opens a spectator tab, F2 opens booth settings, and sound/fullscreen are in the upper right.

## Local development
Node 22+, Python 3.12+, npm.
```sh
npm ci
npm test
npm run dev
npm run pack:itch
pip install pytest zstandard
pytest -q
```
Upload the ZIP as an HTML browser game. Start with a 1280×720 embed and enable fullscreen.
The player and spectator must share origin and browser storage partition; for reliable convention use open both from the standalone live URL or local server. No remote backend. The production build embeds its JavaScript and CSS in a single HTML document. After the first successful online load on the standalone URL, its scoped service worker caches it for subsequent offline navigation, including the TV. Service-worker availability in embedded hosting environments depends on their browser policy.

## Data and ethics
The licensed local GRID sample yielded 959 eligible post-plant rounds from 28 series. Among 318 outnumbered Cloud9 rounds, 45 were eventually won (14.15%). The game uses this aggregate recovery proxy to weight overdrive variety: [2-r, 1, 1+r]. This is explicitly an arcade balancing design, not a causal effect of a real-world tactic or a measured match comeback probability. No raw rows, match identifiers, player identities, or source coordinates are bundled. Re-run `python scripts/extract_grid_comeback_odds.py` with STL_DATA_DIR pointing to the authorized dataset outside the repository.
Original 3D procedural models and synthesized sound, no external game assets. See LICENSE and dependency licenses.

## Booth competition edition
Boost recharge and kickoff/Overdrive timing are visible during play. Matches are compared only with the same mode and duration, plus bot difficulty for solo; existing legacy scores without a known duration remain available in score exports but do not enter a new division. F2 pauses the local game while settings are open, offers reduced camera motion, and exports session outcomes independently of saved initials. The match log distinguishes started, abandoned and completed sessions; these are plays, not unique people or foot-traffic counts.
