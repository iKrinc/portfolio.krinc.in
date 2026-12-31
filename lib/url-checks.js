// The rule-based half of SafeSpace (lib/securityChecks.ts and lib/urlAnalyzer.ts).
// It only reads the address. The full site adds an AI explanation and a preview.

const OWNED = {
  paypal: ['paypal.com', 'paypal.me', 'paypalobjects.com'],
  amazon: ['amazon.com', 'amazonaws.com', 'amazon.co.uk', 'amazon.de', 'amazon.fr', 'amazon.co.jp', 'amazon.ca', 'amazon.com.au', 'amazon.in'],
  google: ['google.com', 'googleapis.com', 'google-analytics.com', 'googletagmanager.com', 'googleusercontent.com', 'google.co.in', 'google.co.uk'],
  microsoft: ['microsoft.com', 'microsoftonline.com', 'azure.com', 'live.com', 'outlook.com', 'office.com', 'windows.com'],
  apple: ['apple.com', 'icloud.com', 'apple-cloudkit.com', 'cdn-apple.com'],
  facebook: ['facebook.com', 'fb.com', 'fbcdn.net', 'meta.com', 'messenger.com'],
  netflix: ['netflix.com', 'nflxvideo.net', 'nflximg.net'],
  instagram: ['instagram.com', 'cdninstagram.com', 'ig.me'],
};
const RISKY_TLDS = ['.tk', '.ml', '.ga', '.cf', '.gq', '.top', '.work', '.click'];
const OLD_TLDS = ['.com', '.org', '.edu', '.gov', '.net', '.co.uk', '.ac.uk', '.mil'];
const WELL_KNOWN = ['x.com', 'threads.net', 'twitch.tv', 'letsencrypt.org', 'wikipedia.org', 'pypi.org'];

function suspiciousReason(url) {
  const host = url.hostname.toLowerCase();
  const parts = host.split('.');
  const registered = parts.slice(-2).join('.');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return 'It uses a bare IP address instead of a name';
  if (url.username) return 'Everything before the @ is a decoy; the real site comes after it';
  for (const [brand, domains] of Object.entries(OWNED)) {
    if (!new RegExp(`(?:^|[.-])${brand}(?:[.-]|$)`).test(host)) continue;
    if (domains.some((d) => host === d || host.endsWith(`.${d}`))) continue;
    if (registered.startsWith(`${brand}.`)) continue;
    return `It says “${brand}”, but ${brand} does not own ${registered}`;
  }
  const institution = /^(?:gov|edu|mil|ac)$/.test(parts.at(-1));
  if (!institution && /(?:^|[.-])(?:login|signin|verify|secure|account|update)(?:[.-]|$)/.test(registered)) {
    return 'The domain uses a word that phishing sites like';
  }
  if (host.includes('--')) return 'The name has a double dash, which is common in lookalikes';
  if (parts.length > 6) return 'It has an unusual number of subdomains';
  return null;
}

export function checkUrl(input) {
  let url;
  try {
    const text = input.trim();
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!host.includes('.') ) return null;

  const pattern = suspiciousReason(url);
  const risky = RISKY_TLDS.find((t) => host.endsWith(t));
  const numeric = /^\d+$/.test(host.split('.')[0]);
  const domainProblem = risky
    ? `${risky} addresses are often abused`
    : numeric ? 'The first part of the name is only digits'
    : host.length > 40 ? 'The name is unusually long' : null;
  const old = OLD_TLDS.some((t) => host.endsWith(t)) || WELL_KNOWN.some((d) => host === d || host.endsWith(`.${d}`));

  // [name, passed, weight when it fails, message]
  const checks = [
    ['Encryption', url.protocol === 'https:', 3, url.protocol === 'https:' ? 'Uses HTTPS' : 'Plain HTTP, so others can read it'],
    ['Phishing patterns', !pattern, 3, pattern ?? 'None found'],
    ['Domain', !domainProblem, 2, domainProblem ?? 'Looks ordinary'],
    ['Likely age', old, 2, old ? 'An established kind of domain' : 'Could be newly registered'],
    ['Length', url.href.length <= 250, 2, `${url.href.length} characters`],
    ['Odd characters', !/[<>{}|\\^`[\]]/.test(url.href), 3, 'Checked for disguises'],
  ].map(([name, passed, weight, message]) => ({ name, passed, weight: passed ? 1 : weight, message, high: !passed && weight === 3 }));

  // SafeSpace also counts "is this a valid URL" as a passed check of weight 1.
  const total = checks.reduce((n, c) => n + c.weight, 1);
  const earned = checks.reduce((n, c) => n + (c.passed ? c.weight : 0), 1);
  const score = Math.round((earned / total) * 100);
  let level = score >= 80 ? 'safe' : score >= 50 ? 'suspicious' : 'dangerous';
  if (level === 'suspicious' && checks.some((c) => c.high)) level = 'dangerous';
  return { score, level, checks, host };
}
