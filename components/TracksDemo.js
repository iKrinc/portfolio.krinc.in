'use client';

import { useState } from 'react';
import { formatPaise, parseQuickAdd } from '@/lib/quick-add';

const EXAMPLES = ['chai 20 gpay', 'lent 2000 to ravi', 'rent 12000 hdfc yesterday', 'salary 50k'];
const NAMES = { gpay: 'GPay', phonepe: 'PhonePe', paytm: 'Paytm', upi: 'UPI', hdfc: 'HDFC', sbi: 'SBI', icici: 'ICICI', idfc: 'IDFC', pnb: 'PNB', bob: 'BoB', bhim: 'BHIM' };
const VERBS = { expense: 'Spent', income: 'Received', transfer: 'Moved', lent: 'Lent', borrowed: 'Borrowed' };

const account = (a) => NAMES[a] ?? a[0].toUpperCase() + a.slice(1);

function when(date) {
  const now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - date) / 864e5);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export default function TracksDemo() {
  const [text, setText] = useState(EXAMPLES[0]);
  const entry = parseQuickAdd(text);

  const rows = entry && [
    ['For', entry.description || 'No note'],
    entry.person && [entry.kind === 'lent' ? 'To' : entry.kind === 'borrowed' ? 'From' : 'With', entry.person],
    entry.account && [entry.kind === 'income' ? 'Into' : 'From', account(entry.account)],
    entry.toAccount && ['To', account(entry.toAccount)],
    ['When', when(entry.date)],
  ].filter((r) => r && !(r[0] === 'For' && entry.person && !entry.description));

  return (
    <div className="demo tracks">
      <label htmlFor="tracks-line">Type what you spent</label>
      <input id="tracks-line" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={80} />
      <div className="tracks-card" aria-live="polite">
        {entry ? (
          <>
            <p className="tracks-amount"><span>{VERBS[entry.kind]}</span> {formatPaise(entry.paise)}</p>
            <dl>
              {rows.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          </>
        ) : <p className="tracks-empty">Add an amount, like “auto 80”.</p>}
      </div>
      <div className="chips" role="group" aria-label="Examples">
        {EXAMPLES.map((x) => <button type="button" key={x} aria-pressed={x === text} onClick={() => setText(x)}>{x}</button>)}
      </div>
    </div>
  );
}
