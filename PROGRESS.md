# Progress list

Paused on purpose: pick the interface first, then fix lag, then do the data update.

## 1. Choose the interface (now)
- [x] Review the live site and the paper-mat draft
- [x] Three playable 3D samples: Drive, Take apart, Fall
- [ ] Krishna picks one, or a mix

## 2. Build it, without lag
- [ ] Build the chosen direction
- [ ] Budget: capped resolution, under 100 draw calls, no React updates while moving, 3D pauses off screen
- [ ] Measure on a real phone
- [ ] Plain version for no 3D, reduced motion, keyboard and search engines

## 3. Reuse from the draft (done, works with any interface)
- [x] Public GitHub read: Kuralagam, Tracks, Icarus and the SafeSpace extension were missing from the site
- [x] New copy: engineer and tinkerer, not frontend developer
- [x] Links and 2026 release dates in `lib/site.js`
- [x] Working demos: Tracks, Kuralagam (all 1,330), SafeSpace, Crawlix, Icarus
- [x] Next.js 16.5.3 and React 19.3.1; npm audit went from 19 known issues to 0
- [x] Removed: fake loader, hidden cursor and scrollbar, echo API route, open CORS and framing headers
- [x] Real page text in the HTML, sitemap, robots, structured data, 404 page
- [x] `CLAUDE.md` and `.claude/settings.json`: commit as Krishna, no co-author, high UI bar

## 4. Data update and release (last)
- [ ] Re-run the browser checks (lint, tests and build pass on the draft)
- [ ] Preview image for shared links
- [ ] Krishna checks: titles, "3+ years", "20 to 35 percent", Filo status, any private project to include
- [ ] Click every live link (the build machine cannot reach krinc.in or vercel.app)
- [ ] Check the Vercel preview, then merge to master
