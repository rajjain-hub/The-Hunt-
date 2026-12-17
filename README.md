# THE HUNT

A minimalist, dark-navy and metallic-silver **real-time stealth-deduction hunter game** set across a stylized **~5 km tactical map of central Indore** (`Rajwada`, `Sarafa Bazaar`, `Chhappan Dukan`, `Bhawarkua`, `Lal Bagh Palace`, `Indore Junction`, `Regal Square`, `Palasia`, and `IIPS, DAVV`).

Built 100% frontend (HTML5 Canvas + Vanilla JS) with zero backend required, responsive desktop + mobile controls, and full mute-friendly visual feedback.

## Modes
- **Solo Levels:** Out-observe and eliminate the hidden AI Traitor across timed levels before it clears the arena.
- **Play with Friends (Pass-and-Play):** Host configures real player count (2–6), AI decoy bots (0–4), match timer, turn duration, and special skills.

## Core Mechanics
- **Heartbeat Ring Clue:** Every player radiates a calm, steady expanding ring. The Traitor's ring beats faster and flickers right before and after striking—100% readable with sound muted.
- **Death Area Markers:** Whenever a Survivor is eliminated, that Indore zone is marked on the main map, pulsed on the circular minimap, and flashed briefly on the top alert banner.
- **High-Stakes Strike:** Everyone can strike. Eliminating an innocent Survivor eliminates the attacker instead.
- **Special Skills:**
  - **Survivor — Manipulate (`M`):** Temporarily makes a target's heartbeat ring look fast and shaky.
  - **Traitor — Fake Survivor (`F`):** 5-second last-chance mask where striking the Traitor counts as hitting a Survivor.
- **Traitor Shift:** When the Traitor is eliminated, the role shifts randomly to one of the remaining real players. Last real player standing wins; 0 real players left is a tie.

## Controls
- **Desktop:** `WASD` / Arrow Keys to move · `Space` (or Click) to Strike · `M` / `F` for skills.
- **Mobile:** On-screen virtual joystick · `STRIKE` and skill buttons.
