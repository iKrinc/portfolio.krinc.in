# Progress list

What is done and what is left. `master` is the release branch; Krishna promotes it in Vercel.

## 1. Choose the interface (done)
- [x] Review the live site and the paper-mat draft
- [x] Three playable 3D samples: Drive, Take apart, Fall
- [x] Fourth sample: Krinc Town, a playable pixel-art town
- [x] Krishna turned down all four. Kept: driving a car. Dropped: pop-up cards and the interface around them
- [x] Fifth sample: Dead Board, drive a toy car carrying a battery across a circuit board and power up each project
- [x] Krishna picked Dead Board and asked for more: heights, areas, things to do, a menu button, an ending, rewind, phones

## 2. Build it, without lag
- [x] Boards at different heights, joined by ribbon-cable slopes, a tower lift and a jump
- [x] Something to do for every project: type on giant keys, pick the safe gate, collect a couplet, jump off the tower, fix three faults, deliver a note
- [x] Extras: jumps, boost strips, bouncy coils, day and night, sounds (off by default)
- [x] Ending that shows the whole journey, then contact buttons and Rewind, which plays the drive backwards to the start
- [x] Menu button instead of a bottom bar: places, links, rewind, sound, daylight, text version, picture quality
- [x] Phones: thumb stick anywhere on the screen, with layouts for portrait and landscape
- [x] Studio reflections, surface detail, soft shadows, miniature focus, glow on lamps and screens only. Each has a switch
- [x] Quality drops by itself on slow devices; nothing is drawn while the menu or text page is open
- [x] Text page for no 3D, no JavaScript and search engines
- [x] Tests: a robot plays the whole game by following the guide line, twice round, then rewinds it
- [ ] Check the frame rate on a real phone and laptop

## 2b. Second round, from Krishna's feedback
- [x] "Arrows are confusing": the arrow by the car is gone. Dots run along the road to a pin, and one line says what to do
- [x] "The beginning is not an introduction": the camera shows the whole lap, stops at my sign and contact buttons, then lands on the car and my name
- [x] "Power is not worthy": sparks, loose nuts and the switch removed
- [x] "Place random blocks to knock over": my name, tools as bowling pins, slow-page blocks, dominoes, a "Later" wall and crates, all with real physics
- [x] One clear job on each board, with a count
- [x] A closed lap of ten boards, with lap times: start, tools, work, six projects, contact, and round again
- [x] A full portfolio: about, tools, work, projects and contact are all stops on the road
- [x] Zoom per board and per screen shape, plus pinch, wheel, + and -
- [x] New lettering: Tektur on blocks and signs, Anek Tamil for reading. The first pick (Coiny) was too childish
- [x] Whole laps played on 18 screen sizes, from 320 px phones to ultrawide
- [x] Reckless players: backwards, into walls, random keys, menu hopping, rewinding mid-fall, turning the phone mid-drive

Third round:
- [x] New logo: a K cut like a circuit trace, in the browser tab, phone icon and menu
- [x] The game pauses on the board's screen when a level starts and when it is won, then goes back to the car
- [x] Camera, dots and goal line stay on a level until everything in it is done, even from the next board
- [x] Icarus runs straight into Crawlix, without a closing pause
- [x] A bar shuts the jump until the work board is cleared. Once cleared, the jump always reaches the other side
- [ ] Krishna promotes the build to production in Vercel

Bugs those players found, now fixed and tested:
- [x] Car wedged for good behind capacitors in seven board corners, and in gaps behind parts
- [x] Guide line led through a closed gate
- [x] Car circled a target behind it for ever
- [x] A pile of blocks could hold the car
- [x] A pinch that began on a button zoomed the page, with no way back
- [x] Contact links in the menu had swallowed the rest of the menu, so buttons overlapped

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
- [ ] Krishna checks: titles, "3+ years", "20 to 35 percent", the tools list, Filo status, any private project to include
- [ ] Click every live link (the build machine cannot reach krinc.in or vercel.app)
- [x] Merged to master
