# CLAUDE.md - The Roaring Society (Team C, U.S. History II "Roaring 20s Museums")

## Read first
- `README.md` - full project context and how to run/deploy.
- `docs/REQUIREMENTS.md` - what's done and the **prioritized to-do list from the owner's latest feedback**. Start there.
- `docs/ASSIGNMENT.md` - the teacher's assignment (Team C objectives, EQs, rubric-ish requirements).
- `docs/CONTENT.md` - all the history content (every room and exhibit's text, quotes, data, sources, token questions, bibliography). Generated from `js/content.js`; after any content change run `node tools/content-md.mjs`.

## What this is
A browser-based first-person 3D museum about 1920s American society (Team C topic: "The Roaring Society", Savvas 12.6 / AP ch. 21).
Static site: plain HTML + ES modules, no build step. Three.js r160 is vendored in `vendor/three/`. Firebase compat SDK v10 vendored in `vendor/firebase/`.
Deployed with Firebase Hosting; multiplayer presence + token claims in Firebase Realtime Database (anonymous auth).

## Assignment requirements it must keep meeting
- Self-teaching + self-troubleshooting with built-in navigation (minimap, signs, visitor guide, pause screen).
- Archival video/audio/artifacts, primary + secondary sources, citations (Reference Room).
- At least 5 representations of the focus; answer ≥2 Essential Questions (tagged A1/A2/D2 on exhibits).
- Team C objectives: Great Migration push/pull + racial tension (quantitative data), birth of the ACLU,
  Red Scare/xenophobia → immigration restriction, Gitlow v. New York, intended/unintended effects of Prohibition.
- The museum is one part of the team's presentation (not the other way around): nothing in it mentions or links to "our presentation". The Overview's centerpiece is a gramophone that toggles the music.

## Owner's design decisions (keep these)
- Sans-serif font is **Poppins**; display serif is Playfair Display; typed documents use Special Elite. All self-hosted in `assets/fonts/`.
- **Graphics are always lightweight** (school Chromebooks): no post-processing, no shadows, pixel ratio ≤ 1, ~1 point light per room + hemisphere + HDRI environment. Do NOT add a graphics-quality option. Extra shading is faked cheaply instead (`bakeShading`, `lightConeMat` in main.js): soft contact shadows under every collider, darkened floor/wall strips where walls meet the floor, a hazy additive light cone under each chandelier, a soft vignette folded into the material patch, and dithering on all materials. Together these add about 11 draw calls and no extra passes. **Doorway culling** (`setupCulling` / `updateCulling` in main.js): each room's contents sit in their own group, and every frame only the rooms the camera can actually see through the door openings (and that aren't wholly past the fog) are drawn - 40-70% fewer draw calls in long hallway views, the same picture. Lights, avatars, merged floors/walls and the unfogged light cones are never culled. Wall films preload only their first frame and stream once you're in their room; the Firebase scripts are `defer`.
- **Dim, warm ambience** - muted, low-saturation dark wall colors (owner: "dimmer, less colorful", then "dimmer, more ambient"), very low ambient fill so the real light sources carry the room: a warm chandelier light with steep falloff (bright pool in the middle, darker edges), brass wall sconces with soft light pools (additive washes, not real lights), dim clerestory windows, close warm fog. Walls are real textures: tinted damask wallpaper panels (Poly Haven Floral Jacquard) over a wood wainscot, stucco upper walls (`assets/tex/`). Not pitch black: everything must stay clearly viewable. (Owner tried a bright version and preferred the dark one.) Exhibits glow (emissive + additive halo).
- The room entry banner never just fades: it tucks up into a small pull tab hanging from the middle of the top edge ("Room 2 · SWBAT 3"), on its own after 7 s (3.2 s without a SWBAT) or early on any click / tap anywhere - except clicks in its first second, which it ignores so a click already on its way doesn't flick it away. Its × in the top-right always works, even in that first second. The click still does its normal job (e.g. opening an exhibit). Clicking the tab (or pressing **B**, since the mouse is usually locked) pulls the banner back down. Each room's entry banner shows the Team C SWBAT it covers (`SWBATS` in content.js, a room's `swbat` 1–5). Room numbers don't follow SWBAT numbers: Red Scare (SWBAT 3) is Room 2 and the ACLU (SWBAT 2) is Room 3, so the story runs crackdown → response → court ruling (reviewer feedback). Effact tags must visibly match the exhibit text; drop a tag rather than stretch it. Every exhibit has `fx` = the WWI "Effacts" (class handout, `EFFACTS`) it illustrates, shown in a box in its popup.
- Ceilings are 11 m tall (`WH`), clerestory windows on the upper wall band.
- Linear layout, left → right: Overview → Room 1 Great Migration → Room 2 Red Scare → Room 3 ACLU → Room 4 Gitlow → Room 5 Prohibition → Reference Room.
  Secret rooms: "Hideout" (north of Room 2: a hidden radical print shop with a mimeograph centerpiece on the Abrams case, the Nov 1919 raid front page, Goldman & Berkman's deportation pamphlet and the Ellis Island photo) and "Speakeasy" (an open doorway on Room 5's south wall, with giant flickering crowd shadows (~90% of the wall height) on its north and back walls - Charleston pair, swing couple, slow-dancing couple, drinkers with a glass and a cigarette holder, a bottle toast - over a warm candle wash: one canvas sprite sheet (8 frames × 5 scenes) on five planes, `danceShadows` in main.js; plus a light show in `speakeasyMotion`: a turning mirror ball throwing 72 light spots over the walls and floor (one InstancedMesh), three colored spotlight pools roaming the floor and crowd shadows sliding along both side walls - all flat additive/transparent quads, no real lights, only updated while you're in Room 5 or the Speakeasy). Both secret rooms are simply side rooms off the main hall - never locked or hidden - and always shown on the map.
- A credit line is always fixed at the bottom of every screen: "11-2 Team C - Manroop Khabra, Aarav Kumar, Siddharth Mirchandani, Malvika Mishra" (index.html #credit).
- Popups: no Prev/Next buttons. Centered card (not full screen), fades/scales in, media (image/video + caption) in a left column on screens ≥820px wide and on top of the text on narrower ones, the reading as 5–7 short bullet points (`body` items), see-through blurred dark background,
  closes ONLY with the × button in its top-right corner or clicking anywhere outside the card - Esc never closes it (the "× · or click outside" hint sits bottom-left; no Listen button), and the mouse goes straight back to mouse-look. Q and Shift do nothing.
- Phones/tablets (touch): landscape only (portrait shows a "turn your phone sideways" screen; Enter requests fullscreen + landscape lock where allowed). Left thumb stick walks, dragging the screen looks, tap opens - no crosshair or center prompt: a tap opens whatever glowing thing is at or near the finger (rings of rays out to ~60 px, `tapAt`), and a ring pops where you tapped (gold if it opened something, faint white if not); G and ♪ buttons; no pointer lock or pause card. Short screens get a compact join card, smaller HUD and side-by-side popups (`@media (max-height:500px)`). Touch mode turns on from `pointer: coarse` or the first touch (`enableTouch` in main.js). On a touchscreen computer a tap switches to touch mode too, with a toast "Touch mode on · press H to go back"; **H** returns to mouse & keyboard (`disableTouch`), and the next touch switches again.
- Minimap: circular radar (Call of Duty style) in the bottom-right - centred on you, rotates so your view points up, gold bezel with ticks and an orbiting N/E/S/W compass, upright room labels; secret rooms shown in orange. No map button, no expand.
- Wall frames hold only portraits, political cartoons, photos/paintings and films (muted looping `VideoTexture`, sound in the popup). Text evidence (law excerpts, court quotes, charts, effects) lives inside popups. Overview info is signage, not framed art. Bibliography = click the Reference Room card catalog (the only one - no wall sign), MLA 9 Works Cited with *italics* markup; strictly alphabetical, a repeated author written as "---." No bookshelves anywhere.
- One detailed procedural centerpiece per room (train, Soviet Ark in a glass case, Scales of Justice, platen press, moonshine still; the Hideout has a mimeograph), clickable with a lectern placard.
- Everything clickable has a glowing edge (9-slice ring on wall pieces, inverted hull on 3D objects), brighter under the crosshair; hidden in Game mode.
- Sound: quiet PD jazz 78 + crackle + room tone from "Enter"; muffled near Room 5's south doorway, loud in the Speakeasy, projector clatter in Game mode; master level 75% (`SND.vol`). **M** toggles - off really means off: every track is paused and popup films open (and stay) muted.
- Only Esc pauses (a click never does - if the mouse can't lock, the "click to look around" hint shows instead). Paused: Esc never unpauses - only a click does ("Click off to keep exploring"), which re-locks the mouse.
- No quiz questions on exhibit popups. **Game mode (G)**: whole scene turns sepia/film (shader patch via `SEPIA` uniform in `patchMaterial`, plus CSS grain overlay);
  plus grain, scratches, flicker, vignette (`FTIME`/`FRES` uniforms) and a CSS frame jitter; only the 5 tokens (one per room) stay colored orange/yellow and become visible + clickable. Clicking a token asks that room's 4-option why/how question (correct letter varies);
  correct → collected (Firebase transaction records the first collector), wrong → 10 s lockout.
- Players are bean capsules with eyes and a chosen 1920s hat + color + name tag. A first-time visitor's bean starts with a random color + hat; after entering once, their look is remembered (`rs_look` in localStorage); someone who joined before looks were saved (a stored name, no look) keeps the gold fedora they always had. Join card: title → bean preview with an edit (pencil) button that expands color + hat pickers → name box with a grey "Name" placeholder (no label) → Enter. After Enter, a quick controls card ("Got it", or click off it) appears before the mouse locks.

## Files
- `js/content.js` - ROOMS (grid rects), SWBATS, EFFACTS, DOORS, SOLIDS, TOKENS (+questions), EXHIBITS (text, sources, wall positions `[tileX, tileY, side]`, `fx`), BIBLIOGRAPHY (MLA), MEDIA_CREDITS.
- `js/images.js` - Commons file name → local copy in `assets/img/` (≤1280 px JPEG). To add an image: download it into `assets/img/` and add a line. Nothing loads from other sites.
- `assets/video/`, `assets/audio/` - public-domain newsreel clips (480p MP4) and the jazz record / crackle / room tone / projector loops; sources in `assets/media-manifest.json`.
- `js/main.js` - engine: grid → merged floor/wall/ceiling geometry, procedural canvas textures, exhibits, avatars, Firebase, HUD, popups, game mode.
- `js/lobby.exr.js` - HDRI as a base64 data URL (artifact hosting can't serve .exr).
- `js/config.js` - Firebase config, team names, optional allowed-names list.
- `database.rules.json`, `firebase.json` - deploy with `firebase deploy`.

## Grid
Tile = 3 m. Grid 75 × 24. Rooms are 9×9 tiles at y 7–15; doors are 2-tile corridors at y = 11. Wall exhibit spots per room:
N wall (x0+1, x0+4, x0+7, y0), S wall (same x, y1), W/E walls at y 8 and 14.

## Testing
`python serve.py` (no-cache, so edits never mix with stale cached scripts) then open http://localhost:8000. `window.__museum` exposes `at(x,z,yaw,pitch)`, `teleport(roomKey)`, `setGameMode(bool)`, `openExhibit(ex)`, `joinAs(name)` for quick checks.
Headless Playwright with `--use-angle=swiftshader` works but renders slowly (use 960×540 and long screenshot timeouts).

## Constraints learned the hard way
- Browsers cache rarely-changed scripts (e.g. `js/images.js`) heuristically and kept serving a stale copy, so new Hideout images showed as empty frames. Local scripts are loaded with a `?v=<label>` query (index.html: config.js, main.js; main.js: content.js, images.js). **Bump it to the new version label on every push** so every visitor fetches fresh code.
- claude.ai artifact previews block external images, iframes (YouTube) and non-allowlisted CDNs → **bundle all media locally** in `assets/`.
- Artifact hosting serves only standard web types (no .exr/.hdr) → HDRI is embedded as a base64 JS module.
- Owner communicates tersely; wants real, polished results. Test visually (screenshots) before claiming something works.
