// Fasyazy artwork: the title stickers' emblems, drawn as small inline SVGs (no image files, no icon font).
// Each emblem sits on a sticker of its title colour. Ink is the app's dark plum.
(() => {
'use strict';
const INK = '#190C14', W = '#FFF5E9', PINK = '#FF2E97', GOLD = '#FFC83D', BLUE = '#5C8DFF', VIO = '#B88CFF', MINT = '#3BF0B5', ORG = '#FF8A4C';
const o = (w) => `stroke="${INK}" stroke-width="${w || 3}" stroke-linejoin="round" stroke-linecap="round"`;
const crown = (body, band) => `<path d="M9 45 6 19l15 12 11-18 11 18 15-12-3 26z" fill="${body}" ${o()}/>
    <path d="M9 45h46v7a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="${band}" ${o()}/>
    <circle cx="32" cy="12" r="4.2" fill="${PINK}" ${o(2.5)}/><circle cx="6.5" cy="18" r="3.6" fill="${BLUE}" ${o(2.5)}/><circle cx="57.5" cy="18" r="3.6" fill="${BLUE}" ${o(2.5)}/>
    <circle cx="32" cy="50" r="2.4" fill="${INK}"/><circle cx="20" cy="50" r="1.9" fill="${INK}"/><circle cx="44" cy="50" r="1.9" fill="${INK}"/>`;
const E = {
  // فحل الجولة — the crown (white on the gold sticker)
  fahl: crown(W, PINK),
  // the same crown in gold, for dark backgrounds (podium, pack)
  crown: crown(GOLD, ORG),
  // نائب فحل — second-place medal
  naeb: `<path d="M16 5h12l9 20H25z" fill="${PINK}" ${o()}/><path d="M48 5H36l-9 20h12z" fill="${GOLD}" ${o()}/>
    <circle cx="32" cy="41" r="17" fill="${W}" ${o()}/><circle cx="32" cy="41" r="11.5" fill="none" stroke="${INK}" stroke-width="1.8" opacity=".3"/>
    <path d="M27 37.5c0-3 2.2-5 5.2-5s5 1.9 5 4.6c0 2.4-1.5 3.9-4.2 6.3L28 48h10" fill="none" ${o(3.4)}/>`,
  // أبو جيصة — a ball that lost its air
  abugesa: `<path d="M46 23c2-3 0-5 2-8M53 26c3-2 3-5 6-6M39.5 21c0-3-2-4-1-7" fill="none" stroke="${W}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M8 43c0-8.5 9-15 22-15 3.5 0 5.5 3.5 9 3.5 3 0 4.5-3 8-2 6 1.7 9 7.5 9 13.5 0 8-10.7 13-24 13S8 51 8 43z" fill="${W}" ${o()}/>
    <path d="M12.5 40.500l5.500-3 5 3.500-1.500 6h-6.500z" fill="${INK}"/><path d="M51.500 43.500l-5.500-1.500-3 4.500 3.500 4.500 5-2z" fill="${INK}"/>
    <path d="M25 40c1.4-1.9 3.9-1.9 5.3 0M35 40c1.4-1.9 3.9-1.9 5.3 0M28 50.500c2-2.800 6.300-2.800 8.300 0" fill="none" ${o(2.5)}/>`,
  // اتنين قبص هنا — two arrows in the bullseye
  exact: `<circle cx="28" cy="37" r="22" fill="${W}" ${o()}/><circle cx="28" cy="37" r="15" fill="${PINK}" ${o(2.5)}/>
    <circle cx="28" cy="37" r="8" fill="${W}" ${o(2.5)}/>
    <path d="M30 35 53 12M26.500 38.500 57 27" fill="none" ${o(3)}/>
    <path d="M53 12l-1-6.500M53 12l6.500 1M48.500 16.500l-1-6.500M48.500 16.500l6.500 1" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linecap="round"/>
    <path d="M57 27l1.500-6M57 27l5.500 3.500M52 29l1.500-6M52 29l5.500 3.500" fill="none" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`,
  // عادل سيميوني — slept through the round
  simeone: `<path d="M38 8a24.500 24.500 0 1 0 18 37A21 21 0 0 1 38 8z" fill="${GOLD}" ${o()}/>
    <path d="M20 36c1.700 2.200 4.800 2.200 6.500 0M25 46c2 1.500 4.500 1.500 6.500 0" fill="none" ${o(2.5)}/>
    <path d="M41 13h9.500L41 24.500h9.500" fill="none" ${o(3.4)}/><path d="M53.500 30h6.500l-6.500 8h6.500" fill="none" ${o(2.8)}/>`,
  // جوكر نجح — the doubled card
  joker: `<rect x="12" y="13" width="29" height="41" rx="5" fill="${VIO}" ${o()} transform="rotate(-14 26.500 33.500)"/>
    <rect x="23" y="9" width="30" height="43" rx="5" fill="${W}" ${o()} transform="rotate(9 38 30.500)"/>
    <g transform="rotate(9 38 30.500)"><path d="M29.500 26l7 8M36.500 26l-7 8" fill="none" stroke="${PINK}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M40.500 28c0-2.300 1.700-3.800 3.900-3.800s3.800 1.400 3.800 3.500c0 1.800-1.200 3-3.200 4.800l-4.300 3.700h7.800" fill="none" stroke="${PINK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="28.500" cy="15.500" r="2" fill="${INK}"/><circle cx="47.500" cy="45.500" r="2" fill="${INK}"/></g>`,
  // football (pull-to-refresh spinner, boot screen)
  ball: `<circle cx="32" cy="32" r="26" fill="${W}" ${o()}/>
    <path d="M32 20l11 8-4.200 13H25.200L21 28z" fill="${INK}"/>
    <path d="M32 20V7M43 28l12-4M38.800 41l7.700 10.500M25.200 41l-7.700 10.500M21 28 9 24" fill="none" ${o(2.6)}/>`,
};
const emblem = (k, cls) => `<svg class="${cls || 'em'}" viewBox="0 0 64 64" aria-hidden="true">${E[k] || ''}</svg>`;
window.ART = { emblem, INK };
})();
