'use client';

import { useState } from 'react';
import { checkUrl } from '@/lib/url-checks';

const EXAMPLES = ['https://github.com', 'http://paypal-login.verify-account.tk', 'https://google.com@free-gift.top'];
const VERDICT = { safe: 'Looks safe', suspicious: 'Be careful', dangerous: 'Do not open' };

export default function SafeSpaceDemo() {
  const [text, setText] = useState(EXAMPLES[1]);
  const result = checkUrl(text);
  return (
    <div className="demo safespace">
      <label htmlFor="safe-url">Paste a link. It is not opened or sent anywhere.</label>
      <input id="safe-url" value={text} onChange={(e) => setText(e.target.value)} inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck="false" />
      <div aria-live="polite">
        {result ? (
          <>
            <p className={`verdict ${result.level}`}><strong>{result.score}</strong><span>{VERDICT[result.level]}</span></p>
            <ul>
              {result.checks.map((c) => (
                <li key={c.name} className={c.passed ? 'pass' : 'fail'}>
                  <span className="mark" role="img" aria-label={c.passed ? 'Passed' : 'Failed'}>{c.passed ? '✓' : '✗'}</span>
                  <span><b>{c.name}</b> {c.message}</span>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="verdict-empty">Type a full address, like example.com.</p>}
      </div>
      <div className="chips" role="group" aria-label="Examples">
        {['A normal link', 'A fake PayPal', 'The @ trick'].map((name, i) => (
          <button type="button" key={name} aria-pressed={text === EXAMPLES[i]} onClick={() => setText(EXAMPLES[i])}>{name}</button>
        ))}
      </div>
    </div>
  );
}
