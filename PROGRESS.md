# Progress list

Paused on purpose: pick the interface first, then fix lag, then do the data update.

## 1. Choose the interface (now)
- [x] Review the live site and the paper-mat draft
- [x] Three playable 3D samples: Drive, Take apart, Fall
- [x] Fourth sample: Krinc Town, a playable pixel-art town
- [x] Krishna turned down all four. Kept: driving a car. Dropped: pop-up cards and the interface around them
- [x] Fifth sample: Dead Board, drive a toy car carrying a battery across a circuit board and power up each project
- [x] Krishna picked Dead Board and asked for more: heights, areas, things to do, a menu button, an ending, rewind, phones

## 2. Build it, without lag
- [x] Eight boards at different heights, joined by ribbon-cable slopes, a tower lift and a jump. A journey, not a loop
- [x] Something to do for every project: type on giant keys, pick the safe gate, collect a couplet, jump off the tower, fix three faults, deliver a note
- [x] Extras: 24 sparks, two jump ramps, bouncy coils, loose nuts, a day and night switch, sounds (off by default)
- [x] Ending that shows the whole journey, then contact buttons and Rewind, which plays the drive backwards to the start
- [x] Menu button instead of a bottom bar: places, links, rewind, sound, daylight, text version, picture quality
- [x] Phones: thumb stick anywhere on the screen, with layouts for portrait and landscape
- [x] Studio reflections, surface detail, soft shadows, miniature focus, glow on lamps and screens only. Each has a switch
- [x] Quality drops by itself on slow devices; nothing is drawn while the menu or text page is open
- [x] Text page for no 3D, no JavaScript and search engines
- [x] Tests: a robot plays the whole game by following the arrow, then rewinds it
- [ ] Check the frame rate on a real phone and laptop

## 3. Reuse from the draft (done, works with any interface)
- [x] Public GitHub read: Kuralagam, Tracks, Icarus and the SafeSpace extension were missing from the site
- [x] New copy: engineer and tinkerer, not frontend developer
- [x] Links and 2026 release dates in `lib/site.js`
- [x] Real rules from Tracks and SafeSpace run on their boards
- [x] Next.js 16.5.3 and React 19.3.1; npm audit went from 19 known issues to 0
- [x] Removed: fake loader, hidden cursor and scrollbar, echo API route, open CORS and framing headers
- [x] Real page text in the HTML, sitemap, robots, structured data, 404 page
- [x] `CLAUDE.md` and `.claude/settings.json`: commit as Krishna, no co-author, high UI bar

## 4. Data update and release (last)
- [x] Browser checks, lint, tests and build
- [x] Preview image for shared links
- [ ] Krishna checks: titles, "3+ years", "20 to 35 percent", Filo status, any private project to include
- [ ] Click every live link (the build machine cannot reach krinc.in or vercel.app)
- [ ] Check the Vercel preview, then merge to master
