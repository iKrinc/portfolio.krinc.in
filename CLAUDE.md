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

- Start from the subject, not from a template. Here the page is a tinkerer's cutting mat, and each project keeps
  its own material: palm leaf, marigold card, terminal, pixel sky.
- Prefer something that works over a picture of it. Every demo runs real logic, cut down from the real project.
- One big idea per page (here, the paper you can cut). Keep everything around it quiet.
- No fake loaders, hidden cursors or scrollbars, skill percentages, or decorative motion on scroll.
- Check phone, tablet and desktop screenshots, keyboard use and reduced motion.

## Content

- Krishna is an engineer and tinkerer. Do not call them a frontend developer.
- Plain words, first person, sentence case. Only claims that a public repository or Krishna can back up.
- Never mention private repositories or unreleased work without asking.
- Links, dates and contact details live in `lib/site.js`. Add a release there when a project ships.

## Check before pushing

`npm run lint && npm test && npm run build`
