export const site = {
  url: 'https://portfolio.krinc.in',
  name: 'Srinivas Krishna',
  title: 'Srinivas Krishna, engineer and tinkerer (Krinc)',
  description:
    'Drive a toy car through Srinivas Krishna’s portfolio: who I am, what I use, my work, six projects including Tracks, SafeSpace and Kuralagam, and how to reach me.',
  email: 'hello@krinc.in',
  github: 'https://github.com/iKrinc',
  linkedin: 'https://www.linkedin.com/in/srinivas-krishna-s-k',
  sponsor: 'https://github.com/sponsors/iKrinc',
};

export const links = {
  kuralagam: { live: 'https://kuralagam.vercel.app', code: 'https://github.com/iKrinc/kuralagam' },
  tracks: {
    live: 'https://tracks-app-six.vercel.app',
    apk: 'https://github.com/iKrinc/tracks/releases/latest/download/tracks.apk',
    code: 'https://github.com/iKrinc/tracks',
  },
  icarus: { live: 'https://icarus-krinc-in.vercel.app', code: 'https://github.com/iKrinc/icarus.krinc.in' },
  safespace: {
    live: 'https://safespace.krinc.in',
    code: 'https://github.com/iKrinc/safespace.krinc.in',
    extension: 'https://github.com/iKrinc/safespace.extension',
  },
  crawlix: { live: 'https://crawlix.krinc.in', code: 'https://github.com/iKrinc/crawlix.krinc.in' },
  filo: { models: 'https://github.com/iKrinc/filo-models' },
};

// Dates come from the public git history of each repository.
// `at` is the position on the ruler: month plus day fraction, January = 0.
export const shipped = [
  { at: 0.28, date: '2026-01-09', label: '9 January', what: 'SafeSpace', note: 'and Crawlix, a day later' },
  { at: 2.6, date: '2026-03-19', label: '19 March', what: 'Icarus', note: 'the game goes online' },
  { at: 3.22, date: '2026-04-07', label: '7 April', what: 'SafeSpace for Chrome', note: 'badges on Google results' },
  { at: 6.5, date: '2026-07-16', label: '16 July', what: 'Filo', note: 'its offline AI model is published' },
  { at: 9.76, date: '2026-10-24', label: '24 October', what: 'Tracks 0.2.2', note: 'signed Android release' },
  { at: 11.95, date: '2026-12-30', label: '30 December', what: 'Kuralagam', note: 'meanings in 26 languages' },
];
