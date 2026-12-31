'use client';

import { useEffect, useRef } from 'react';

const font = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const mode = (m) => { document.documentElement.dataset.view = m; };

/** Loads the game over the text page. The text stays if 3D is missing or anything fails. */
export default function Board() {
  const host = useRef(null);
  const back = useRef(null);

  useEffect(() => {
    let game; let gone = false;
    const el = host.current;
    const text = () => { el.hidden = true; mode('text'); scrollTo(0, 0); back.current.focus(); };
    back.current.onclick = () => { el.hidden = false; mode('game'); game?.focus(); };
    import('@/game/index.js')
      .then((m) => (gone ? null : m.start(el, { fonts: { text: font('--font-saira'), tamil: font('--font-tamil') }, onText: text })))
      .then((g) => { game = g; if (gone) { g?.stop(); return; } window.board = g; mode('game'); })
      .catch((e) => { console.error(e); el.hidden = true; mode('none'); });
    return () => { gone = true; game?.stop(); };
  }, []);

  return (
    <>
      <div id="game" ref={host} />
      <button type="button" id="back" ref={back}>Back to the board</button>
    </>
  );
}
