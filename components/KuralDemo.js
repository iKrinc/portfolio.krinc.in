'use client';

import { useRef, useState } from 'react';

const TOTAL = 1330;
const FIRST = {
  n: 391,
  l1: 'கற்க கசடறக் கற்பவை கற்றபின்',
  l2: 'நிற்க அதற்குத் தக.',
  en: 'Learn thoroughly and without flaw what is worth learning, and after learning, live in keeping with it.',
};

export default function KuralDemo() {
  const [kural, setKural] = useState(FIRST);
  const [typed, setTyped] = useState(String(FIRST.n));
  const [problem, setProblem] = useState('');
  const chapters = useRef(new Map());
  const wanted = useRef(FIRST.n);

  const show = async (n) => {
    if (!Number.isInteger(n) || n < 1 || n > TOTAL) {
      setProblem(`Pick a number from 1 to ${TOTAL}.`);
      return;
    }
    wanted.current = n;
    setTyped(String(n));
    const ch = Math.ceil(n / 10);
    try {
      if (!chapters.current.has(ch)) {
        const res = await fetch(`/kurals/${ch}.json`);
        if (!res.ok) throw new Error(String(res.status));
        chapters.current.set(ch, await res.json());
      }
      if (wanted.current !== n) return;
      setKural(chapters.current.get(ch).find((k) => k.n === n));
      setProblem('');
    } catch {
      if (wanted.current === n) setProblem('That kural did not load. Check your connection and try again.');
    }
  };

  const step = (d) => show(((wanted.current - 1 + d + TOTAL) % TOTAL) + 1);

  return (
    <div className="demo kural">
      <div className="leaf" aria-live="polite">
        <p className="leaf-tamil" lang="ta">{kural.l1}<br />{kural.l2}</p>
        <p className="leaf-meaning">{kural.en}</p>
      </div>
      <form className="kural-controls" noValidate onSubmit={(e) => { e.preventDefault(); show(Number(typed)); }}>
        <button type="button" onClick={() => step(-1)} aria-label="Previous kural">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" /></svg>
        </button>
        <label htmlFor="kural-n">Kural</label>
        <input id="kural-n" inputMode="numeric" value={typed} maxLength={4} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))} aria-describedby="kural-problem" />
        <span>of 1,330</span>
        <button type="submit">Show</button>
        <button type="button" onClick={() => step(1)} aria-label="Next kural">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="m7.5 4 6 6-6 6" /></svg>
        </button>
        <button type="button" className="surprise" onClick={() => show(1 + Math.floor(Math.random() * TOTAL))}>Surprise me</button>
      </form>
      <p id="kural-problem" className="problem" role="status">{problem}</p>
    </div>
  );
}
