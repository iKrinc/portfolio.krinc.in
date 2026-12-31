# portfolio.krinc.in

My portfolio as one lap in a toy car. The car carries the battery, and each of the ten circuit boards has something to
knock over, fix or collect: who I am, what I use, my work, six projects, and how to reach me.

**Live:** https://portfolio.krinc.in

```bash
npm install
npm run dev
```

## Where things are

- `game/layout.js`: the map. Ten boards that form a closed lap, the slopes between them, and what is on each one.
- `game/sim.js`: the driving and the rules, with no drawing code, so the tests can play the whole game.
- `game/blocks.js`: everything you can knock over (rigid bodies by `cannon-es`). `game/route.js`: the way along the roads.
- `game/parts.js`, `game/look.js`: every shape, texture and light, made in code. No model or image files.
- `game/index.js`: camera, controls, menu and the drawing loop. `game/sound.js`: the sounds, off by default.
- `game/projects.js`: the words on the boards. `lib/site.js`: links, contacts and release dates.
- `app/page.js`: the same content as plain text, for search engines and for browsers without 3D or JavaScript.

## Tests

`npm test` drives full laps, then lets reckless players loose: backwards, into walls, random keys, rewinding mid-fall.
`tests/helpers.mjs` holds those players and a scan for spots where the car could get wedged.

`lib/quick-add.js` and `lib/url-checks.js` are JavaScript ports from Tracks and SafeSpace, so the Tracks keys and the
SafeSpace gates run the real rules.

The couplet on the Kuralagam board is Thirukkural 391, which is in the public domain.
