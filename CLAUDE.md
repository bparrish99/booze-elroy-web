# Booze Elroy: Web Edition (the core; the full history is NOTES.md)

Pinback's ("the owner", they/them) Pac-Man variant, a JS port of their Love2D original, live at booze-elroy.com (Netlify serves `public/`). The owner directs and playtests and doesn't read code: explain changes by how they look, sound and feel.

**NOTES.md holds everything: every feature's spec, the owner's words, what was tried and dropped, dates.** It's long, so it isn't loaded each time. Before changing any feature, grep NOTES.md for its name (and pluto/NOTES.md for anything on Pluto) and read that entry: an old "tried and rejected" there is a real constraint. New decisions are appended to NOTES.md in its style (the owner's words, the date, why); only a new standing rule also goes here, in a line.

## Rules that matter
- THE DEFAULT GAME IS NEAT (2026-11-23): everyone plays the arcade-exact game (core `env.exact`, main.js `exact()` on unless OG mode or a replay says otherwise). The owner's original engine is behind the cheat "ogelroy" (OG mode: its own hidden "og:" boards, no achievements, no arenas). core.js's own default is still the original, guarded by the golden replay; the flip is in main.js. Details: NOTES.md first entry and "NEAT".
- Gameplay is canon: movement, ghost AI, timing, scoring, levels, RNG calls must not change. Refactors are welcome only with behaviour verified: `tests/golden.test.mjs` replays 13 configurations against `tests/golden.json`. Re-record (`node tools/golden.mjs --record`) only when gameplay is meant to change, and say so in the commit; any gameplay change also bumps core.js REPLAY_VERSION (with an `env.old...` path so older replays still play).
- Everything around the game (menus, online features, presentation, looks) is the web edition's own and moves freely when the owner asks: keep it in env hooks / leaderboard.js / main.js / render.js, and note it in NOTES.md.
- Approved deviations from the original, ability designs, achievements and their ids (never rename an id), share-code formats (frozen lengths in scorekey.js), the hidden games, DARKSTAR, looks: all in NOTES.md. Ghost stuck in the pen after a death is the arcade's flaw: canon, never fix.
- Visual restraint: the game itself stays plain, pixel-perfect Pac-Man; effects belong to the CRT / glass / bezel layer and the backgrounds, never the maze picture (except the owner's own named styles).
- Intermission 3 plays `assets/video/mina.*`, a dedication to the owner's daughter: treat it with care.
- Anything meant to feel random (waves, weather, clouds, gulls...) starts somewhere new on every visit, everywhere (the owner, 2026-12-23: "That should be a rule everywhere for any random thing"). Not the Pac-Man game itself: its patterns are canon.
- Spelling: "Pac-Man" in any mixed-case text; American English on screen and in replies.
- Never push or deploy unless asked (pushing master deploys and costs the owner credits); commit locally. When they do ask: `bash tools/push.sh`, never a bare git push (it raises the version number shown with the opening's dots). Never commit secrets. Never put the owner's private details in requests to outside services.
- In the plain (normal) look big mazes use the whole screen; every other look scrolls them (the owner, 2026-12-25: "that'll be the new rule").
- FOR NOW the site opens on the 2027 maze (main.js FRONT; the owner says when to set it back: FRONT = null). Not on the beach's panel.
- Calm, real sounds: a free real recording (CC0 first) over a synthesized one whenever one exists; nothing harsh or sudden.

## Workflow
- Node 24 via nvm (`. ~/.nvm/nvm.sh` first; system Node is 12). `npm run build` -> `public/index.html` (commit it). `npm run lint` must stay clean. `npm test` = unit + golden replay + rewind + smoke + leaderboard/arena e2e (targeted tests per change; the full run before a push that changes the arcade game, the leaderboards or the accounts; a beach-only push, nothing changed outside `pluto/` and `public/pluto/` but notes, gets the quick check instead: build Pluto, see that the game's files are the same as what's live, load the built beach page and see it run without errors: the owner, 2026-12-28). `npm run dev` = local preview with the API (admin password "dev"; restart it after API changes).
- `assets/data.json` is edited by the maze editor (tools/maze-editor, `npm run dev` then /editor/); never re-run `tools/export_data.py`.
- Pluto (`pluto/`, its own package and its own CLAUDE.md) holds a copy of the game's page: `cd pluto && npm run build` after a game change if Pluto should get it.

## Where things are
- `src/core.js` the game (Lua mirror; env hooks), `src/main.js` the page (input, cheats, looks keys, NEAT switch, frame loop), `src/render.js` drawing and the WebGL presenter (CRT / TV / vector / discarded looks), `src/living.js` moving backgrounds, `src/rewind.js`, `src/replay.js`, `src/leaderboard.js` (boards, arenas, name entry, favorites, picks), `src/scorekey.js` board keys and share codes, `src/account.js` + `src/achievements.js`, `src/rave.js` DARKSTAR, `src/elroids.js` / `invaders.js` / `lastcall.js` the hidden games, `src/tips.js` the owner's option texts (verbatim).
- `netlify/functions` + `netlify/lib` (scores.mjs, arenas.mjs, accounts.mjs): Blobs stores "leaderboard", "replays", "arenas", "accounts". Admin password: env LEADERBOARD_ADMIN_PASSWORD. `template/activity.html` the owner's secret activity page.
- Leaderboard: one blob per settings combination (scorekey.js: 13 gameplay options; starting level and looks never count), top 10, names up to 16 chars (A-Z 0-9 ! - / space), trust-the-client.
