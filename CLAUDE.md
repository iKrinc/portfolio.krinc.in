# portfolio.krinc.in

Krishna's portfolio. Next.js (App Router), plain JavaScript, plain CSS. No UI or animation libraries (`cannon-es` does the physics).

## Git: always commit as Krishna

- Author and committer must both be `Krishna`, with the same email as Krishna's earlier commits
  (`git log --author=Krishna -1 --format=%ae`). Set it with `git config user.name` and `user.email` before committing.
- Never add a `Co-Authored-By` line to commits or pull requests.
  Vercel refuses to deploy commits by people outside the team. `.claude/settings.json` turns the automatic co-author line off too.
- `master` is the release branch. Krishna promotes the build to production in Vercel.

## Design bar

Everything Krishna ships gets a top-tier, distinctive interface. Review it like a strict senior designer before calling it done.

- Start from the subject, not from a template. Here the page is a dead circuit board: you drive a toy car
  carrying the battery, and each project is a component you bring back to life.
- Prefer something that works over a picture of it. Every demo runs real logic, cut down from the real project.
- One big idea per page (here, the drive). Keep everything around it quiet.
- No fake loaders, hidden cursors or scrollbars, skill percentages, or decorative motion on scroll.
- No cards or pop-ups over the game: words are printed on the boards, one goal line sits at the top left, and everything else lives behind the Menu button.
- The lap is closed and is the whole portfolio: who I am, tools, work, projects, contact, then round again.
- Every board needs one clear job, and things to knock over where they fit. No collectibles without a purpose.
- The guide dots must always lead to the end. No arrow by the car.
- A level is finished only when everything in it is done. Until then the camera, dots and goal line stay on it.
- When a level starts and when it is won, the game pauses on that board's screen, then the camera returns to the car. Icarus has no closing pause: the fall runs straight into Crawlix.
- The jump is shut, boost and all, until its board is cleared. After that it must always carry the car across.
- Logo: the lime K whose leg ends in a solder pad (`app/icon.svg`, also in the menu).
- Lettering: Tektur (cut like machined metal) for signs and blocks, Anek Tamil for reading. No rounded, childish lettering.
- Test like a reckless player, not only along the route. Turn every bug found into a test.
- Check phone (portrait and landscape), tablet and desktop screenshots, keyboard use and reduced motion.

## Content

- Krishna is an engineer and tinkerer. Do not call them a frontend developer.
- Plain words, first person, sentence case. Only claims that a public repository or Krishna can back up.
- Never mention private repositories or unreleased work without asking.
- Links, dates and contact details live in `lib/site.js`. Add a release there when a project ships.

## Check before pushing

`npm run lint && npm test && npm run build`
