# Pluto (the core; the full history is NOTES.md here)

A 3D world in the browser (Three.js + Vite, plain JS) around Booze Elroy: live at booze-elroy.com/pluto and through the title's umbrella (the beach). The owner directs and playtests and doesn't read code: explain changes by how they look, sound and feel.

**pluto/NOTES.md holds every place's spec, the owner's words, what was tried and dropped.** Before working on a place, grep it for that place's name (BEHIND THE BIG FALL / THE PICTURE, THE SUN PANEL, THE WEATHER, THE INKY EXPRESS, THE SHARK, FIREWORKS, THE BOTANICAL GARDEN, THE CITY, THE MOTEL, THE COVE, THE GIFT SHOP, THE GULLS, THE WAVES, THE BEACH FROM THE TITLE, THE JOURNEY TURNED AROUND, the museum / THE MAZE / great hall, the base on Charon, VERSE PROJECT, the starship, the bar, the lab / mushroom cavern / grotto, the caves, the rover) and read the entry: old "tried and rejected" notes are real constraints. Append new decisions there in its style (the owner's words, the date, why); only standing rules go here.

## The journey
title -> umbrella (the only way in) -> the beach (shore.js / beach.js) -> the island's museum -> the maze's staff door -> portal -> THE ELROY PROJECT on Charon -> the base -> the starship -> Pluto's hidden hangar -> the bar -> the caves. Every visit starts at the beach; no progress saved. Hidden: behind the big fall (lake, THE PICTURE), the garden, the city and the motel (portal panel), the cove, the coaster, the cliff walk, the little lava island behind the museum's (THE SUN PANEL).

## Standing rules
- Mid-line comments are ALWAYS `/* */`, never `//`: these long lines swallowed code four times.
- Never push or deploy unless asked; commit locally.
- Real recordings first (CC0, freesound / Poly Haven; credits in the file's header), compared by spectrogram; synthesized only where none fits (drones, music). (The beach is no longer kept quiet as a sleep aid: the owner, 2026-12-22: "I don't need peace to sleep".) Measure real output for sound bugs (an analyser on every source).
- Playing a game never turns, zooms or locks the view. Exceptions, all the owner's: the Charon lounge's bar-top machine, the garden's illusion and the lake's picture.
- The museum looks real (real fixtures, no glowing orbs); everywhere else may be as fantastic as we like.
- No spoilers about the caves (how the levels join, where doors tend to be).
- New rock is a carvable solid (signed distance + surface nets), never a sheet or heightmap.
- Close-up pictures of every new piece from a player's distance before committing (wide shots miss overlaps); walk new routes with real keys.
- Words on screen: American English; the control hints the beach's style (yellow keys, white words, dark box).
- `acos()` / `pow()` inputs clamped (a hair outside the range is NaN on a real card: white blazes, black blotches).
- Anything meant to feel random (waves, weather, clouds, gulls...) starts somewhere new on every visit, everywhere (the owner, 2026-12-23: "That should be a rule everywhere for any random thing"). Not the Pac-Man game itself: its patterns are canon. And no two happenings on the beach alike: vary how often, how long, where and how, not just the start (the owner, 2026-12-28: "non-repeatability is the core concept of this beach, I want to feel as little as possible that this is a programmed simulation").
- Geometry that gets baked is deterministic (no Math.random). Rebake after any change to a baked place's shapes: `BAKE_WORKERS=8 node scripts/bake-bar.mjs <bar|deep|station|base|portal|lab|lighthouse|mazehall|motel>` under `systemd-run --user --scope -p MemoryMax=7G -p MemorySwapMax=0` (a killed bake leaves old light on new shapes).

## Testing
- Headless / GPU browser tests ALWAYS under `systemd-run --user --scope -q -p MemoryMax=6G -p MemorySwapMax=0` plus a timeout (uncapped ones killed the owner's terminal), with `Element.prototype.requestPointerLock` stubbed first.
- Look at things in the app's own browser pane when there is one (the owner, 2026-12-22, of the off-screen Chromium: "I keep accidentally interacting with your browser. Why don't you do it directly in this app"): it draws with the real card, but frame rates there are only good while the pane is in view. Never pop up an outside window without asking; without the pane, headless.
- What the outside window was: headed off-screen Chromium (`--use-gl=angle --use-angle=gl --window-position=-3000,-3000`) sees the GPU at 60 fps; headless is software only. Give the beach ~25 s to settle.
- Don't edit src while a probe runs: Vite reloads the page and kills it.

## Workflow and places
- `npm run dev`: http://localhost:5180 (beach: /beach.html). `npm run build` (syncs the game first) -> ../public/pluto (committed). `npm run sync-game` copies ../public/index.html into public/game/ (never change the game for this project).
- Dev shortcuts: beach.html `?place=museum|maze|portal|island|fall|lake|lakegame|sun|laser|sky` (sun: on the hidden island's pier, the boat alongside; with `&t=-5` the sun is about in the glass, `&t=20` moonlight, `&t=37` the moon in the glass: its moon theme; lakegame: on THE PICTURE's spot, the game starting, `&inter` its first intermission a few seconds in, `&inter=5` / `9` the other two; laser: at the lighthouse's panel, `&go=<seconds>` fired and that far in; sky: on the beach with the game already up in the sky), `?t=<minutes>` the hour, `?storm` a storm that stays, `?weather=<kind>` any other kind (beachweather.js KINDS), `?jet` a jetliner soon after arriving (keypad 1: now), `?heli` the patrol helicopter (keypad Enter: now), `?ufo` the visitor (U: now), `?garden`, `?cliff=old` (the first cliff and falls; keypad 2 flips them), `?old=palms,cabana,tower,sand,isle,water,green,lake` (the first ones; the lake's rocks only this way; keypad 3, 4, 5, 6, 7, 8, 9 flip them); index.html `?rock ?maze ?bar ?inbar ?cellar ?hangar ?ship ?fly ?station ?lab ?ramp ?cavern ?grotto ?base ?verse ?beach ?surface ?elroids ?city ?city&park ?city&jazz ?garden ?motel ?motel&river ?motel&gas ?motel&farm` (motel: `&hour=6.9` the hour, `&sprites` every bite one of the game's own, `&birds` all the birds soon, `&sky=fair|little|towers|broken|lenses` that kind of sky, `&weather=clear|gray|drizzle|rain|shower|fog` that weather, and it stays; keys there: N a car, M a big rig, J the sheriff tearing by, I the sheriff through the lot, K the garbage truck, U the far-off train, O on to the next weather, G the hardest wind until pressed again), `/?project`.
- Test hooks: window.__shore (beach page: B, lake, LW, me, camera, play, leave), window.__pluto (index page).
- Two pages joined by the portal (crossing.js): beach.html (shore.js) and index.html (main.js, voyage.js), each holding the other in a frame.
- Machines: `?cabinet` (bar / station / lounge / museum / garden, locked look, no boards), `?panel` (the beach's glass: the whole game), arcade.js `classic` (garden and lake: a Classic game in its own frame).
