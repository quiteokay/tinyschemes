// What is set for everybody right now, by Anthony in Teeny (see TEENY in index.js): games that are off, a message on Home, and since which version an app counts as old.
// Only for the public app and the two apps in the stores. The family's app never hears of it. What the apps do with it: /now in ../README.md
import { LIST } from './plays.js';
const MIN = 6e4, clean = s => String(s ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/[\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();
export const SWITCH = LIST.filter(x => !x[3]).map(x => x[0]); // the games that can be switched: all that can still be played
export const LONG = 140, WEEK = 10080; // how long a message may be, and for how many minutes at most
// the pages in the stores. The one at Apple has a number that exists once the app is made in App Store Connect: put it here then (https://apps.apple.com/app/id…), until that day the notice has no button there
export const STORE = { ios: '', android: 'https://play.google.com/store/apps/details?id=com.tinyschemes.app', web: '' };
const VER = /^\d{1,3}(\.\d{1,3}){0,2}$/;
export const older = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); return false; };
// N: what get() says. app: ios, android or web, v: its version. Anything odd gets no notice
export function answer(N, app, v, now = Date.now()) {
  const min = Object.hasOwn(STORE, app) && N.min[app], left = N.say ? Math.ceil((N.say.end - now) / 1000) : 0;
  return { off: N.off.map(x => x.g), say: left > 0 ? { id: N.say.id, text: N.say.text, left } : null, update: min && VER.test(v) && older(v, min) ? { url: STORE[app] } : null };
}
export class Now {
  constructor(sql) { this.sql = sql; sql.exec('CREATE TABLE IF NOT EXISTS now (k TEXT PRIMARY KEY, v TEXT)'); this.N = { off: [], say: null, min: {} }; for (const r of sql.exec('SELECT k,v FROM now').toArray()) this.N[r.k] = JSON.parse(r.v); } // off: [{ g, ts }], say: { id, text, end }, min: { ios, android, web }
  put(k, v) { this.N[k] = v; this.sql.exec('INSERT OR REPLACE INTO now VALUES (?,?)', k, JSON.stringify(v)); }
  get(now = Date.now()) { const s = this.N.say; return { off: this.N.off, say: s && s.end > now ? s : null, min: this.N.min }; }
  rests(g) { return this.N.off.some(x => x.g === g); }
  // these say what is wrong, or nothing
  turn(g, on, now = Date.now()) { if (!SWITCH.includes(g) || typeof on !== 'boolean') return 'Bad game'; if (on === this.rests(g)) this.put('off', on ? this.N.off.filter(x => x.g !== g) : [...this.N.off, { g, ts: now }]); }
  tell(text, mins, now = Date.now()) {
    const t = clean(text), was = this.get(now).say; if (!t) return void this.put('say', null); if ([...t].length > LONG) return 'That’s too long. ' + LONG + ' characters at most.'; if (!Number.isInteger(mins) || mins < 1 || mins > WEEK) return 'Choose how long it stays';
    this.put('say', { id: was && was.text === t ? was.id : now, text: t, end: now + mins * MIN }); // the same text for longer isn't a new message
  }
  version(app, v) { if (!Object.hasOwn(STORE, app)) return 'Bad app'; const s = clean(v), min = { ...this.N.min }; if (!s) delete min[app]; else if (VER.test(s)) min[app] = s; else return 'A version looks like 1.2'; this.put('min', min); }
}
