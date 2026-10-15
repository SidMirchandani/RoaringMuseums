# The Roaring Society - a 3D walk-through museum (Team C)

A first-person, multiplayer 3D museum of 1920s American society, built for the U.S. History II **"Roaring 20s Museums"** project.
Team C's topic is **The Roaring Society** (Savvas 12.6 / AP Henretta ch. 21): the Great Migration and racial violence, the Red Scare and
immigration restriction, the birth of the ACLU, *Gitlow v. New York*, and the intended and unintended effects of Prohibition.

This museum is one part of Team C's presentation - the
interactive, self-guided piece: walk the rooms, click artifacts, find secret rooms, and play Game mode.

> **Picking this up in Claude Code?** Read `CLAUDE.md`, then `docs/REQUIREMENTS.md` (the prioritized to-do list), then `docs/ASSIGNMENT.md`.

---

## What's in it

| Area | What visitors see |
|---|---|
| **Overview** (start) | The Bib, EQs and Download stations (the same as the Final Room's), the team credits board, a live Token Board, and a gramophone (click to play / stop the music) |
| **Room 1 - The Great Migration** | Centerpiece: Illinois Central locomotive. Push/pull, Ida B. Wells, Du Bois, census chart, Red Summer, Tulsa, the Klan (photo + cartoon), Rev. Solomon Sir Jones film |
| **Room 3 - Birth of the ACLU** | Centerpiece: Scales of Justice on law books with the Bill of Rights. Baldwin, Eastman, Darrow, Scopes, Bryan, Scopes & Rappleyea, two Scopes cartoons |
| **Room 2 - The Red Scare & Nativism** | Centerpiece: the USAT *Buford* ("Soviet Ark") in a glass case. Strikes, Palmer, Hoover, Goldman, Sacco & Vanzetti (+ 1927 funeral film), quota cartoons, immigration chart |
| **Room 4 - Gitlow v. New York** | Centerpiece: 1919 platen press printing the Left Wing Manifesto. Gitlow, Schenck, Red Scare cartoon, Sanford, Holmes, Brandeis, the 1923 Court |
| **Room 5 - Prohibition** | Centerpiece: copper moonshine still. Dry crusade, Wheeler, Volstead, raid film, speakeasy painting, Capone, cartoons, intended vs. unintended effects, repeal |
| **The Final Room** (end) | Five labeled stations side by side: **Bib** (card catalog: Works Cited + image/film credits), **Test** (the 5-question final test), **EQs** (our answers to the Essential Questions, with evidence) **Final** (a summary of every room plus your visit: exhibits, tokens and test scores) and **Download** (PDFs of every history panel, organized by SWBAT, and of every MCQ, with an optional answer key) |
| **Secret: The Hideout** | Off Room 2's north wall: a hidden radical print shop (mimeograph, raid front page, Goldman & Berkman pamphlet, Ellis Island photo) |
| **Secret: The Speakeasy** | Through the doorway on Room 5's south wall: a bar, candlelit tables, loud jazz, and giant flickering shadows of the crowd on the walls (couples dancing the Charleston, swing and a slow dance, people drinking and toasting), a turning mirror ball scattering light spots over the walls and floor, roaming colored spotlights, and crowd shadows sliding along the side walls |

Each room's entry banner names the Team C SWBAT it covers. Every exhibit popup also shows the WWI "Effacts" (class handout) it illustrates. Every centerpiece (the five rooms plus the Hideout) holds a **5-question room test** with feedback after each answer; best scores are saved.

It opens on a **landing page**: the title and the join card (make your bean, type a name; Enter stays greyed until the museum has loaded), then a short background of the 1920s, Game mode and the Final Boss side by side, and what to expect (every room's view). Every time someone enters, a **controls card** draws the controls (not listed).

**Controls:** WASD / arrows to move · mouse to look · click anything that glows · × (or click outside) to close a popup · **G** Game mode · **M** music on/off · Esc to pause (click to unpause).

**On a phone or tablet:** landscape only. Left thumb stick to walk, drag to look, tap anything that glows (or near it - no crosshair needed; a ring shows your tap registered), tap outside a popup to close it; **G** and **♪** buttons on the right.

**Sound:** a public-domain 1920s jazz 78 plays quietly with record crackle and room tone (starts on "Enter the museum"). It's muffled near Room 5's south doorway and loud in the Speakeasy; Game mode adds projector clatter.

**Game mode:** the museum turns into an old film (sepia, grain, scratches, flicker, frame jitter, heavy vignette) and five gold tokens appear, one per room.
Click one, answer that room's "why/how" question (4 choices), and it's yours. Firebase records the **first** person to collect each token (prizes are awarded later). A wrong answer locks the token for 10 s.

**Multiplayer:** everyone online appears as a bean in a 1920s hat with their name tag, moving live (Firebase Realtime Database).

**How each assignment requirement is covered:** archival photos, portraits, political cartoons and newsreel clips · primary sources (laws, court opinions, newspapers) and secondary sources ·
citations on every exhibit plus the Final Room's Works Cited · room tests and a final test · the Essential Questions answered with evidence ·
far more than 5 representations · essential questions A1, A2 and D2 tagged on exhibits · self-guided navigation through door signs, a minimap, an intro guide and a pause screen.

---

**All the history content** (every room, exhibit text, quote, chart, source, Game mode question and the bibliography) is in [docs/CONTENT.md](docs/CONTENT.md).

## Run it locally
ES modules need a web server (double-clicking `index.html` won't work):

```bash
cd roaring-society
python serve.py                   # no-cache server on :8000 (Windows: python, macOS/Linux: python3)
# open http://localhost:8000
```

Debug helpers in the browser console: `__museum.at(x, z, yaw, pitch)`, `__museum.teleport('w3')`, `__museum.setGameMode(true)`, `__museum.joinAs('Test')`.

## Turn on multiplayer + tokens (Firebase, free Spark plan)
1. https://console.firebase.google.com → **Add project**.
2. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable.**
3. **Build → Realtime Database → Create database** (United States, *locked mode*; our rules replace it on deploy).
4. **Project settings → Your apps → Web (</>) → Register app.** Copy `firebaseConfig` into `js/config.js`
   (make sure `databaseURL` is filled in; copy it from the Realtime Database page if it's missing).
5. Deploy hosting and security rules:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add        # pick the project
   firebase deploy
   ```
   You get a public link like `https://<project>.web.app`. That's what the class opens.

**Guided tour narration:** each exhibit's recording lives in `assets/audio/tour/<exhibit id>.m4a` and is linked by the `audio` field on that exhibit in `js/content.js`. To add one: copy the file in under the exhibit's id and add `audio: 'assets/audio/tour/<id>.m4a',` to that exhibit. Record in the popup's numbering ("Room 1 · 3 of 11"), where the centerpiece is always last.

**Who won the tokens?** The token hunt resets every day at 12 AM (each visitor's local midnight). Firebase console → Realtime Database → `tokens/<YYYY-MM-DD>/t1 … t5` holds each day's first collector of each token; `finds/<YYYY-MM-DD>/` lists everyone who collected each one that day, with timestamps.

---

## Project layout

```
index.html              page shell, HUD, join screen, popup card, all CSS
js/config.js            ← EDIT: Firebase config, team names, optional allowed-names list
js/content.js           ← EDIT: rooms, SWBATs, WWI Effacts, doors, exhibits (text, sources, wall positions), tokens + questions, bibliography (MLA)
js/images.js            Commons file name → local copy in assets/img/ (all media is bundled; nothing loads from other sites)
js/main.js              engine: world building, materials, exhibits, avatars, Firebase, popups, minimap, game mode
js/lobby.exr.js         HDRI lighting environment (Poly Haven "lobby", CC0) as base64
assets/img/             exhibit images (public domain, from Wikimedia Commons, ≤1280 px)
assets/video/           short public-domain newsreel clips (MP4, 480p)
assets/audio/           jazz record, crackle, room tone, projector loops
assets/media-manifest.json  source + date of every video/audio file
assets/intro/           small room views for the landing page (captured from the museum itself)
assets/tex/             floor textures (three.js examples, MIT), damask + stucco wall textures (Poly Haven, CC0), noise
assets/fonts/           Poppins, Playfair Display, Special Elite (OFL)
vendor/three/           Three.js r160 (+ EXRLoader, BufferGeometryUtils, RoundedBoxGeometry)
vendor/firebase/        Firebase compat SDK v10 (app, auth, database)
database.rules.json     Realtime Database security rules
firebase.json           hosting + rules config
docs/ASSIGNMENT.md      teacher's assignment, transcribed (original .doc alongside)
docs/REQUIREMENTS.md    done list + prioritized to-do backlog from the owner's feedback
docs/CONTENT.md         all the history content, room by room (generated: node tools/content-md.mjs)
tools/content-md.mjs    regenerates docs/CONTENT.md from js/content.js
serve.py                no-cache local server (python serve.py)
docs/screenshots/       current look
CLAUDE.md               context + design rules for Claude Code
```

### How the world works (for editing)
- The building is a **tile grid** (1 tile = 3 m, 75 × 24 tiles). Each room is a rectangle in `ROOMS`, doors are short corridors in `DOORS`.
  Floors, walls and ceilings are generated and merged automatically from the grid.
- An exhibit hangs on a wall at `at: [tileX, tileY, side]`, where `side` (N/S/E/W) is the wall of that floor tile it hangs on.
  Free wall spots per room: N wall at x0+1, x0+4, x0+7; S wall the same; W/E walls at y 8 and 14.
- Wall exhibits are only portraits, cartoons, photos, paintings and films: `img` (Commons file name, mapped to `assets/img/` in `js/images.js`) and/or `video` (local MP4; plays muted on the wall, with sound in the popup).
  Text evidence goes in the popup: `quote` (law / court excerpts), `chart` (bar chart), `list`, `effects`. `sign` makes an Overview signage board; `centerpiece` makes the 3D object in the middle of a room.
- Everything clickable glows: wall pieces get a 9-slice glow ring, centerpieces an inverted-hull outline (`makeGlow`, `glowRing`, `addHulls` in `main.js`). Brighter under the crosshair.
- Textures for walls, ceilings, rugs, books, signs and placards are drawn procedurally on canvases (no image files needed).
- Game mode's film look is injected into every material's shader (`patchMaterial`: `SEPIA`, `FTIME`, `FRES` uniforms) plus a CSS grain overlay and a CSS frame jitter. Coins and glow outlines opt out with `userData.noSepia`.

### Design rules (owner's decisions - keep them)
Dark, warm ambience (viewable, not black) · always-lightweight graphics with no quality option, no post-processing and no shadows ·
11 m ceilings · Poppins for sans · centered blurred popups with the image on the left (on top on narrow screens) and bullet-point text · labeled minimap, no map button ·
questions only on Game-mode tokens, the centerpiece room tests and the final test · bean avatars with hats · landing page (hero with the join card: bean with an edit button for color + hat, grey "Name" placeholder, Enter greyed until loaded; the time; Game mode | Final Boss; what to expect), then the controls card.

---

## Credits & licenses
Archival images: Wikimedia Commons (public domain; Library of Congress, National Archives, Smithsonian, National Portrait Gallery, 1918–1929 newspapers). Films and music: public domain (see assets/media-manifest.json). Floor textures: three.js examples (MIT).
HDRI: Poly Haven "lobby" (CC0) via pmndrs/assets. Wall textures: Poly Haven "Floral Jacquard" (damask wallpaper) and "White Stucco" (CC0). Fonts: Poppins, Playfair Display, Special Elite (SIL OFL). Three.js (MIT). Firebase SDK (Apache-2.0).
Built by Team C with help from Claude.
