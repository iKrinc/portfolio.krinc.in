# portfolio.krinc.in

My portfolio: a cutting mat with working, cut-down versions of the things I build.

**Live:** https://portfolio.krinc.in

```bash
npm install
npm run dev
```

- `app/page.js` holds the words, `lib/site.js` the links and release dates.
- `components/` has one small demo per project. `components/PaperHero.js` is the paper you can cut.
- `public/kurals/` is taken from [Kuralagam](https://github.com/iKrinc/kuralagam): the Tamil text is in the public
  domain, the plain English meanings are AI-written and licensed CC BY 4.0.

`npm test` checks the parsers and the cutting geometry.
