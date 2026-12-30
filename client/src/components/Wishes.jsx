import { useEffect, useRef, useState } from 'react';

// Copy-ready messages used in Insights articles. items: array of strings;
// a line break inside a string is kept on screen and when copied.
function Wish({ text }) {
  const [state, setState] = useState('idle'); // idle | done | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('done');
    } catch {
      setState('failed'); // clipboard blocked: the reader can still select the text
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2500);
  }

  const label = { idle: 'Copy', done: 'Copied', failed: 'Select text to copy' }[state];
  return (
    <li className="wish">
      <p>{text}</p>
      <button type="button" className="wish-copy" onClick={copy}>
        <span aria-live="polite">{label}</span>
      </button>
    </li>
  );
}

export default function Wishes({ items }) {
  return <ul className="wishes">{items.map((t) => <Wish key={t} text={t} />)}</ul>;
}
