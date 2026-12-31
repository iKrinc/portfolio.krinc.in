# portfolio.krinc.in

My portfolio: a dead circuit board, a toy car, and the battery on its roof. Drive the power to each project.

**Live:** https://portfolio.krinc.in

```bash
npm install
npm run dev
```

## Where things are

- `game/layout.js`: the map. Eight boards at different heights, the slopes between them, and what is on each one.
- `game/sim.js`: the driving and the rules, with no drawing code. `tests/game.test.mjs` plays the whole game with it.
- `game/parts.js`, `game/look.js`: every shape, texture and light, made in code. No model or image files.
- `game/index.js`: camera, controls, menu and the drawing loop. `game/sound.js`: the sounds, off by default.
- `game/projects.js`: the words on the boards. `lib/site.js`: links, contacts and release dates.
- `app/page.js`: the same content as plain text, for search engines and for browsers without 3D or JavaScript.

`lib/quick-add.js` and `lib/url-checks.js` are JavaScript ports from Tracks and SafeSpace, so the Tracks keys and the
SafeSpace gates run the real rules.

The couplet on the Kuralagam board is Thirukkural 391, which is in the public domain.
