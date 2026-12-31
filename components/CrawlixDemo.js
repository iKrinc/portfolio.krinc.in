'use client';

import { useState } from 'react';
import { auditDocument } from '@/lib/audit';

export default function CrawlixDemo() {
  const [result, setResult] = useState(null);
  return (
    <div className="demo crawlix">
      <div className="crawlix-top">
        <p>{result ? <><strong>{result.score}</strong> out of 100</> : 'Is this portfolio any good? Let Crawlix mark it.'}</p>
        <button type="button" onClick={() => setResult(auditDocument(document))}>{result ? 'Audit it again' : 'Audit this page'}</button>
      </div>
      <div aria-live="polite">
        {result && (
          <ul>
            {result.checks.map((c, i) => (
              <li key={i} className={c.passed ? 'pass' : 'fail'}>
                <span className="mark" role="img" aria-label={c.passed ? 'Passed' : 'Failed'}>{c.passed ? '✓' : '✗'}</span>
                <span>{c.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
