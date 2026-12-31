# portfolio.krinc.in

Krishna's portfolio. Next.js (App Router), plain JavaScript, plain CSS. No UI or animation libraries.

## Git: always commit as Krishna

- Author and committer must both be `Krishna`, with the same email as Krishna's earlier commits
  (`git log --author=Krishna -1 --format=%ae`). Set it with `git config user.name` and `user.email` before committing.
- Never add a `Co-Authored-By` line to commits or pull requests.
  Vercel refuses to deploy commits by people outside the team. `.claude/settings.json` turns the automatic co-author line off too.
- `master` is production: merging there deploys the live site.

## Design bar

Everything Krishna ships gets a top-tier, distinctive interface. Review it like a strict senior designer before calling it done.

- Start from the subject, not from a template. Here the page is a dead circuit board: you drive a toy car
  carrying the battery, and each project is a component you bring back to life.
- Prefer something that works over a picture of it. Every demo runs real logic, cut down from the real project.
- One big idea per page (here, the drive). Keep everything around it quiet.
- No fake loaders, hidden cursors or scrollbars, skill percentages, or decorative motion on scroll.
- No cards or pop-ups over the game: words are printed on the boards, and everything else lives behind the Menu button.
- Every project needs something to do, not a spot to park on. The arrow by the car must always lead to the end.
- Check phone (portrait and landscape), tablet and desktop screenshots, keyboard use and reduced motion.

## Content

- Krishna is an engineer and tinkerer. Do not call them a frontend developer.
- Plain words, first person, sentence case. Only claims that a public repository or Krishna can back up.
- Never mention private repositories or unreleased work without asking.
- Links, dates and contact details live in `lib/site.js`. Add a release there when a project ships.

## Check before pushing

`npm run lint && npm test && npm run build`
