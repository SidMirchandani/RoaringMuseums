# Requirements & backlog - The Roaring Society 3D museum

Status as of Oct 7, 2026 (owner feedback items 1–8 built). **Due: about Oct 14, 2026** (7 days from kickoff).
Everything under "Done" is built and tested (headless Chromium + swiftshader). "To do" is what's left for the owner.

## Done
- First-person Three.js museum, WASD/arrows + mouse look (pointer lock), click to open exhibits, Q, × or click-outside to close (mouse re-locks); Esc never closes a popup.
- Linear layout: Overview → Room 1 Great Migration → Room 2 Red Scare & Nativism → Room 3 Birth of the ACLU → Room 4 Gitlow v. New York → Room 5 Prohibition → the Final Room.
  Secret rooms: the Hideout (off Room 2's north wall - a hidden radical print shop with 4 exhibits) and the Speakeasy (through the doorway on Room 5's south wall); both always on the map.
- 11 m ceilings, art deco walls (wainscot, gold rails, chevron frieze), clerestory arched windows, chandeliers, columns, runners, benches.
- Dark, warm ambience (restored per owner: "dark theme from before, just not pitch black - keep it viewable").
- Lightweight renderer for school Chromebooks: no post-processing, no shadows, pixel ratio ≤ 1, one point light per room + hemisphere + HDRI environment (dimmed). **No graphics-quality setting** (owner's call).
- Popups: centered card, eases in, image + caption on the left on wide screens (on top on narrow ones), text as 5–7 bullet points, see-through blurred dark background, fades out on click-outside.
- Labeled minimap that follows the player (no map button, no expand). Secret rooms appear on the map once visited.
- Bean avatars (capsule + eyes + cheeks + 1920s hat + color + name tag). Landing page (fragments and lists only, no paragraphs) with a By the numbers section (stats + objectives map, filled from content.js) and the full Works Cited at the bottom; instead of a loading screen + join card: hero (title, pitch, the join card with a live 3D bean preview, edit button, name box and an Enter button greyed and filling with the load progress until ready), the 1920s background (one tile per room), Game mode | Final Boss side by side, what to expect (room route + feature tiles). A controls card appears after Enter.
- Firebase (optional): anonymous auth, live presence (other beans move around), token claims with first-finder transaction, security rules.
- Game mode (G): the scene goes sepia through a shader patch; 5 coins (one per room) appear in orange/gold, unaffected by sepia. Click a coin → that room's question → correct answer collects it, wrong answer locks it for 10 s. All 5 → a rumble and a cutscene: Game mode turns off and the round vault door on the Overview's west wall swings open on a gold glow, for good and only for you. Click it to fade into the Vault, a sealed solo room of gold-coin mounds with the Golden Fedora on a pedestal (the same door inside takes you back); then a gold hat option on the join card. Token Board in the Overview room (live).
- Poppins (sans) + Playfair Display (serif) + Special Elite (typewriter), all self-hosted.
- Join card no longer gets inner scrollbars or jumps when clicked.
- **Real media, bundled locally:** 46 public-domain images in `assets/img/` (≤1280 px, ~9 MB), `js/images.js` maps Commons names to local files. 3 public-domain film clips in `assets/video/` (Rev. Solomon Sir Jones films 1924–28, Sacco–Vanzetti funeral 1927, 1923 "Hooch Raid" newsreel); no clean PD Scopes footage exists online, so Room 3 uses photos and the audio loops in `assets/audio/` (sources in `assets/media-manifest.json`). Nothing loads from other sites.
- **Wall frames = portraits, cartoons, photos/paintings and films only.** Every text-on-parchment frame is gone: law excerpts and court quotes are quote blocks in popups, the census and immigration charts are inside the Arrival and 1924 Act popups, effects/lists are popup boxes. New: Ida B. Wells, Du Bois, anti-Klan cartoon, Hoover, Goldman, the 1921 funnel cartoon, "Close the Gate", Baldwin (1923), Darrow, Scopes, Bryan, Scopes & Rappleyea, the Marcus and Kirby Scopes cartoons, Satterfield's "Bolsheviks of the Garden", Sanford, Brandeis, the 1923 Court, Wheeler, "The Last Lap", "Too Many Holes to Watch", Izzy & Moe, the 1929 bootlegger cartoon.
- **Overview = signage** (lit navy/gold boards, not framed art). **The Final Room** ends the tour with five labeled stations side by side: Bib (card catalog → MLA Works Cited + every image and film credit), Test (final test), EQs (answers to A1 / A2 / D2 with evidence), Final (summary + your visit) and Download (PDF of all history panels by SWBAT; PDF of all MCQs, answer key optional).
- **SWBATs + Effacts:** each room's entry banner names the SWBAT it covers; every exhibit popup shows the WWI "Effacts" it illustrates.
- **One centerpiece per room**, procedural and clickable with a lectern placard: Illinois Central locomotive + tender + migrants' luggage with a Chicago Defender (R1), USAT *Buford* model in a glass case (R2), Scales of Justice on law books with the First Amendment scroll, beam gently balancing (R3), 1919 platen press printing the Left Wing Manifesto, flywheel turning (R4), copper pot still with worm coil, firebox, barrels and jugs (R5). The old soapbox/megaphone props are removed.
- **Glowing edges on everything clickable:** 9-slice glow ring on frames, signs and the card catalog; inverted-hull outline on centerpieces. Gentle pulse, brighter under the crosshair, hidden in Game mode.
- **Sound:** PD jazz 78 + crackle + room tone from "Enter the museum"; muffled and louder near Room 5's south doorway, loud in the Speakeasy, at half volume under tour narration (popup films are silent and leave it alone), projector clatter in Game mode. **M** (or the ♪ pill / pause card) toggles; the choice is remembered.
- **Token questions:** five "Why…?/How…?" questions, 4 options each, correct letters C, A, D, B, C.
- **Game mode film look:** grain, vertical scratches, flicker, dust specks and heavy vignette in the shader patch (`FTIME`/`FRES` uniforms), plus a CSS frame jitter / gate weave. Coins stay clean.
- **Keys:** Q closes anything (a popup, the pause card, the room banner, the intro guide); E brings back the room banner ("room info"); F opens the Final Boss once all 8 items are found; Shift does nothing; no jumping. Esc never closes a popup (Q, × or click outside does, and re-locks the mouse); Esc pauses; only a click (or Q) unpauses ("Click off to keep exploring"), never Esc.
- **Hidden items, health, Final Boss:** one collectible 1920s object hidden in each of the 8 rooms, an 8-box inventory in the bottom middle (hover it for what it's for) with a health bar of the same width above it and key cards above that (G Game mode, Space Tour guide in tour rooms); about 20 hits knock you out (black screen, you vanish for other players) and a right answer to a test question respawns you at the start; all 8 items turn the inventory into the Final Boss button: a solo, question-free fight with BIG AL (a huge black bean) in his own sealed warehouse - throw your 8 items at him and dodge his six called-out moves (bottle toss, glass spikes, tommy gun, charge, goons, bottle rain), which get faster and busier as he weakens. Game mode's ending: all 5 tokens open the Vault in the Overview for the Golden Fedora. The Overview also has the Final Room's Bib, EQs and Download stations. A tour's last item has a Finish button that takes you to the doorway of the next room; the banner credit reads "Tour guide: <name>".
- **"Golden hour" lighting** (owner's pick from four brighter mockups): warm amber chandeliers, higher exposure, warm fill and lighter warm fog over the muted walls; glow borders unchanged. Popups have no Prev/Next. Permanent bottom credit line with the team names (also on the Team C sign, names in js/config.js).
- **Room tests + final test:** 5 why / how questions on every centerpiece (6 rooms) and 5 synthesis questions in the Final Room, one at a time with feedback; best scores saved and shown on the Final summary.
- **Controls card every visit:** draws the controls (keys, mouse, glowing frame, ×; thumb stick / drag / tap on touch). What to expect is on the landing page.
- **Phone-friendly, landscape only:** rotate screen in portrait, fullscreen + landscape lock on Enter (Android), thumb stick + drag-to-look + tap-to-open (no crosshair; a tap near something glowing still opens it, and a ring shows where you tapped), G / ♪ buttons, compact join card, HUD and side-by-side popups on short screens. Join title no longer overflows the card.

## To do

### Ship it (owner)
- Create the Firebase project (README steps), paste the config into `js/config.js`, then `firebase deploy`. Test multiplayer with 2+ browsers and confirm the token first-finder logic.
- Fill in team names in `js/config.js`.
- Check that it runs smoothly on a school Chromebook (centerpieces + up to one playing wall film per room are the new load).

## Verified Wikimedia Commons files (public domain)
Already used: see `js/images.js`. Verified extras:
- `Ku Klux Klan marching down Pennsylvania Ave., Washington, D.C LCCN2016888117.jpg` (1926, huge - use a thumbnail)
- `Alexander Mitchell Palmer.jpg` (1919) · `Buford-ustransport.jpg` (1915, the "Soviet Ark" ship)
- `Illus. for article "an alien anti-dumping bill" in The Literary Digest, May 7, 1921, p. 13, reprinting a cartoon by Hallhan for Providence Evening Bulletin, showing funnel bridging Atlantic LCCN2007680185.jpg` (1921 quota cartoon)
- `Al Capone in 1930.jpg` · `After End of Prohibition New York Times 1933 3.jpg` · `21st Amendment Pg1of1 AC.jpg`
- `Woman's Christian Temperance Union Cartoon.jpg` · `Wayne Bidwell Wheeler, half-length portrait.png`
- `CHICAGO DEFENDER.jpg` (1922 clipping) · `Boll weevil.jpg`
- `Black sharecropper picking cotton, Chatham County, North Carolina, 8a40861.jpg` (1939 - outside the period, use with care)
