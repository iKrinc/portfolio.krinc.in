'use client';

import { useState } from 'react';

export default function CopyEmail({ email }) {
  const [label, setLabel] = useState('Copy address');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setLabel('Address copied');
    } catch {
      setLabel('Select it above to copy');
    }
    setTimeout(() => setLabel('Copy address'), 2200);
  };
  return <button type="button" className="button" onClick={copy}><span aria-live="polite">{label}</span></button>;
}
