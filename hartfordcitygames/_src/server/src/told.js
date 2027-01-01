// For a report: what a player has written and drawn at a table, so whoever reads the email can judge it. Only asked for by somebody who sits at the same table (party.js, saidBy()).
const PAL = ['#1d1d1f', '#d62e67', '#f28c28', '#ffc93c', '#2fae73', '#1d63c4', '#7738bd', '#8b4f1f', '#9aa5ab'], PAPER = '#fffdf7', SIZE = [7, 16, 32, 64], B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; // as in party/doodle.js
// a drawing from Doodle Post as a picture file
export function svg(L) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="512" height="512"><rect width="1024" height="1024" fill="' + PAPER + '"/>' + L.map(s => {
    const n = i => B64.indexOf(s[i]) * 64 + B64.indexOf(s[i + 1]), P = []; for (let i = 2; i + 3 < s.length; i += 4) P.push(n(i) + ' ' + n(i + 2)); if (!P.length) return '';
    return '<path fill="none" stroke="' + (s[0] === '9' ? PAPER : PAL[+s[0]] || PAL[0]) + '" stroke-width="' + (SIZE[+s[1]] || 16) + '" stroke-linecap="round" stroke-linejoin="round" d="M' + P[0] + 'L' + (P.length > 1 ? P.slice(1) : P).join(' ') + '"/>';
  }).join('') + '</svg>';
}
export function told(S, k) { // -> { words: [...], art: [svg, ...] }, the newest last
  const D = S.D || {}, words = [], art = [];
  if (S.g === 'cafe') for (const c of D.log || []) if (c.k === k) words.push(c.w);
  if (S.g === 'lid') for (const c of D.log || []) if (c.k === k) words.push(c.t);
  if (S.g === 'crumb') { for (const q of D.past || []) for (const o of q.O) if (o.by.includes(k)) words.push(o.t); const w = (D.W || {})[k]; if (w && w.t) words.push(w.t); }
  if (S.g === 'doodle') for (const R of [...(D.past || []), D.A || {}]) { if (R[k] && R[k].L.length) art.push(svg(R[k].L)); for (const q in R) words.push(...((R[q].G[k] || {}).t || [])); }
  return { words: words.slice(-20), art: art.slice(-3) };
}
