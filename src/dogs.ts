// Eigene Hundeköpfe für das Design „Hunde“, eine Rasse pro Farbe.

/** Reihenfolge wie die Farben: Pik, Herz, Karo, Kreuz */
export const DOGS = ['bulldog', 'corgi', 'dackel', 'basset'] as const;

const INK = '#2a1c16';

const eyes = (lx: number, rx: number, y: number, r = 4.6) =>
  [lx, rx]
    .map((x) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.32}" fill="#fff"/>`)
    .join('');

const symbol = (name: string, body: string) => `<symbol id="d-${name}" viewBox="0 0 100 100">${body}</symbol>`;

export const DOG_SYMBOLS = [
  // Englische Bulldogge: breiter Kopf, Rosenohren, Falten, Lefzen und Unterbiss
  symbol(
    'bulldog',
    `<path d="M20 26C10 14 2 20 4 32c1 8 6 12 12 12z" fill="#a9713f"/>
<path d="M80 26c10-12 18-6 16 6-1 8-6 12-12 12z" fill="#a9713f"/>
<path d="M50 14c24 0 40 14 40 36 0 24-16 40-40 40S10 74 10 50c0-22 16-36 40-36z" fill="#f6ead8" stroke="#8a5a36" stroke-width="2"/>
<path d="M50 15C32 15 18 23 13 37c5 14 17 19 25 13 7-6 4-24 12-35z" fill="#c08a52"/>
<path d="M38 27q12-6 24 0M40 34q10-5 20 0" fill="none" stroke="#8a5a36" stroke-width="2.4" stroke-linecap="round"/>
${eyes(31, 69, 45)}
<path d="M50 56C40 52 16 60 17 74c1 13 20 14 33 3 13 11 32 10 33-3 1-14-23-22-33-18z" fill="#fffaf0" stroke="#8a5a36" stroke-width="2"/>
<path d="M50 77c-8 6-18 8-24 5 5 15 43 15 48 0-6 3-16 1-24-5z" fill="#e8d3b8" stroke="#8a5a36" stroke-width="2"/>
<path d="M35 80l4-8 4 9zM57 81l4-9 4 8z" fill="#fff" stroke="#8a5a36" stroke-width="1"/>
<path d="M39 53q11-7 22 0 0 9-11 12-11-3-11-12z" fill="${INK}"/>
<path d="M50 65v11" stroke="${INK}" stroke-width="2.4"/>`,
  ),
  // Corgi: große Stehohren, fuchsrot mit weißer Blesse
  symbol(
    'corgi',
    `<path d="M14 52C6 30 8 8 14 4c8 2 24 16 30 30z" fill="#e08a2e"/>
<path d="M86 52c8-22 6-44 0-48-8 2-24 16-30 30z" fill="#e08a2e"/>
<path d="M17 38c-3-14-2-24 0-26 5 3 13 11 17 19zM83 38c3-14 2-24 0-26-5 3-13 11-17 19z" fill="#f4b9a8"/>
<path d="M50 24c22 0 37 14 37 34 0 14-12 20-18 24-5 9-11 14-19 14s-14-5-19-14c-6-4-18-10-18-24 0-20 15-34 37-34z" fill="#e89a3c"/>
<path d="M50 25c-3 10-4 22-8 30-8 10-22 6-27 12 3 8 11 11 16 15 5 9 11 14 19 14s14-5 19-14c5-4 13-7 16-15-5-6-19-2-27-12-4-8-5-20-8-30z" fill="#fffaf2"/>
${eyes(32, 68, 52)}
<path d="M42 74q8 4 16 0 0 17-8 17t-8-17z" fill="#ef6f7e"/>
<path d="M36 71q7 8 14 0 7 8 14 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M41 63q9-5 18 0 0 8-9 10-9-2-9-10z" fill="${INK}"/>`,
  ),
  // Dackel: schmaler Kopf, lange Schnauze, Schlappohren, black and tan
  symbol(
    'dackel',
    `<path d="M32 22C12 18 2 34 4 56c2 20 10 32 18 28 8-5 9-30 14-52z" fill="#5a2f1c"/>
<path d="M68 22c20-4 30 12 28 34-2 20-10 32-18 28-8-5-9-30-14-52z" fill="#5a2f1c"/>
<path d="M50 10c18 0 28 14 27 30-1 14-9 18-11 30-2 14-7 24-16 24s-14-10-16-24c-2-12-10-16-11-30-1-16 9-30 27-30z" fill="#3b2119"/>
<path d="M50 44c-5 10-18 14-16 24 3 16 7 26 16 26s13-10 16-26c2-10-11-14-16-24z" fill="#c9772f"/>
<ellipse cx="37" cy="30" rx="6" ry="4" fill="#c9772f"/><ellipse cx="63" cy="30" rx="6" ry="4" fill="#c9772f"/>
<circle cx="37" cy="41" r="7" fill="#f3e3cc"/><circle cx="63" cy="41" r="7" fill="#f3e3cc"/>
${eyes(37, 63, 41)}
<path d="M40 72q10-6 20 0 0 9-10 12-10-3-10-12z" fill="#140c09"/>
<path d="M50 83v5m-8 0q8 5 16 0" fill="none" stroke="#140c09" stroke-width="2.2" stroke-linecap="round"/>`,
  ),
  // Basset Hound: bodenlange Ohren, Blesse, müder Blick
  symbol(
    'basset',
    `<path d="M30 24C10 24 2 44 3 68c1 20 8 30 17 30s13-12 13-28c0-18 2-28 6-38z" fill="#8a4b22"/>
<path d="M70 24c20 0 28 20 27 44-1 20-8 30-17 30s-13-12-13-28c0-18-2-28-6-38z" fill="#8a4b22"/>
<path d="M50 8c20 0 30 16 28 34-1 14 2 20 2 30 0 14-14 22-30 22s-30-8-30-22c0-10 3-16 2-30-2-18 8-34 28-34z" fill="#c4763a"/>
<path d="M50 9c-5 0-7 6-7 14 0 18-4 28-13 36-7 7-10 10-10 15 2 12 15 20 30 20s28-8 30-20c0-5-3-8-10-15-9-8-13-18-13-36 0-8-2-14-7-14z" fill="#fffaf0"/>
<path d="M25 36q8-7 17-2M75 36q-8-7-17-2" fill="none" stroke="#5a2f1c" stroke-width="2.6" stroke-linecap="round"/>
${eyes(33, 67, 45)}
<path d="M26 45q7-7 14-1M74 45q-7-7-14-1" fill="none" stroke="#7a3f1d" stroke-width="3.4" stroke-linecap="round"/>
<path d="M27 52q6 4 12 0M73 52q-6 4-12 0" fill="none" stroke="#d9808a" stroke-width="2" stroke-linecap="round"/>
<path d="M37 63q13-9 26 0 0 11-13 14-13-3-13-14z" fill="${INK}"/>
<path d="M50 77v6m-16-1q8 8 16 1 8 7 16-1" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
  ),
].join('\n');
