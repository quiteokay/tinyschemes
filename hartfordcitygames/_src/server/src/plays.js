// Which games people try, how far they get, whether they finish, and how many stars they give. Only for the public app, and only one person ever sees it (RATINGS_EMAIL, see index.js).
// One row per player and game, no names. What people write is kept too, for a year. days are whole days, not times. After half a year without playing the player's number is replaced by a random one.
const DAY = 864e5, day = t => Math.floor(t / DAY), int = (x, max) => Number.isFinite(x) && x > 0 ? Math.min(max, Math.floor(x)) : 0;
export const NAMES = { golf: 'Golf', shanghai: 'Shanghai', tram: 'Tram Dash', xw: 'Crossword', stack: 'Sachertorte Stack', says: 'Ankeruhr Says', spot: 'Spot the Difference', cafe: 'Café Spies', flap: 'Wing by Wing', harbor: 'Harbor & Hearth', lane: 'Lemonade Lane', lane1: 'Lemonade Lane (the old one)', doodle: 'Doodle Post', sol: 'Double Solitaire', nertz: 'Nertz', crawl: 'Crawly Sixes', go: 'Go', splash: 'Splash Brigade', cake: 'Cake Parade', lid: 'Lidlocked', hatch: 'Hatch Night', crumb: 'Crumb of Truth', moth: 'Moth Ahoy', heist: 'Picnic Heist' };
// what at counts in each game: everything else is measured in minutes
const UNIT = { lid: 'Lock', moth: 'Level', splash: 'Level', cake: 'Level', hatch: 'Scene', crumb: 'Sentence', doodle: 'Round', lane: 'Day', lane1: 'Round', nertz: 'Round', crawl: 'Round', heist: 'Day', golf: 'Hole', shanghai: 'Round', tram: 'Level' }, GONE = { lane1: 1, harbor: 1 };
// for Teeny: [key, name, unit, 1 if it can't be played any more]
export const LIST = Object.entries(NAMES).map(([g, n]) => [g, n, UNIT[g] || '', GONE[g] || 0]);
export const BACK = 3, KEEP = 183, YEAR = 365; // so many days they may come back before it counts as stopped, and so many a player's number is kept
export const part = m => m < 1 ? 0 : m < 3 ? 1 : m < 6 ? 3 : m < 11 ? 6 : 11; // minutes, in a few steps
export class Plays {
  constructor(sql) { this.sql = sql; sql.exec('CREATE TABLE IF NOT EXISTS plays (k TEXT, g TEXT, a INTEGER, z INTEGER, fin INTEGER, at INTEGER, m INTEGER, s INTEGER, PRIMARY KEY (k, g))'); sql.exec('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, k TEXT, g TEXT, s INTEGER, t TEXT, v TEXT, lang TEXT, ts INTEGER)'); this.once('lane', 'lane1'); } // a: first day, z: last day, at: the furthest level, lock, round…, m: minutes, s: stars
  // a game that was made anew under the same name: what people thought of the old one stays apart. Happens once
  once(g, old) { this.sql.exec('CREATE TABLE IF NOT EXISTS plays_anew (g TEXT PRIMARY KEY)'); if (this.rows('SELECT g FROM plays_anew WHERE g=?', g).length) return; for (const t of ['plays', 'notes']) this.sql.exec('UPDATE ' + t + ' SET g=? WHERE g=?', old, g); this.sql.exec('INSERT INTO plays_anew VALUES (?)', g); }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  // what a phone says about its player. It may say the same thing again
  saw(k, o, now = Date.now()) {
    if (!o || !Object.hasOwn(NAMES, o.g)) return false; const s = [1, 2, 3].includes(o.s) ? o.s : 0, d = day(now);
    this.sql.exec('INSERT INTO plays VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(k,g) DO UPDATE SET z=max(z,excluded.z), fin=max(fin,excluded.fin), at=max(at,excluded.at), m=max(m,excluded.m), s=CASE WHEN excluded.s>0 THEN excluded.s ELSE s END', k, o.g, d, d, o.f ? 1 : 0, int(o.at, 99), int(o.m, 9999), s); return true;
  }
  // a game that waits for days has ended: also for those who aren't here to see it. Only for players whose phone has told us that they play it
  over(g, ks) { for (const k of ks) this.sql.exec('UPDATE plays SET fin=1 WHERE k=? AND g=? AND fin=0', k, g); }
  mine(k) { return this.rows('SELECT g,s FROM plays WHERE k=? AND s>0', k); }
  // a guest who logs in becomes the saved player
  move(a, b) { for (const r of this.rows('SELECT * FROM plays WHERE k=?', a)) this.sql.exec('INSERT INTO plays VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(k,g) DO UPDATE SET a=min(a,excluded.a), z=max(z,excluded.z), fin=max(fin,excluded.fin), at=max(at,excluded.at), m=max(m,excluded.m), s=CASE WHEN s>0 THEN s ELSE excluded.s END', b, r.g, r.a, r.z, r.fin, r.at, r.m, r.s); this.sql.exec('UPDATE notes SET k=? WHERE k=?', b, a); this.forget(a); }
  forget(k) { this.sql.exec('DELETE FROM plays WHERE k=?', k); this.sql.exec('DELETE FROM notes WHERE k=?', k); }
  // what somebody wrote about a game, with the stars of that moment
  note(k, o, now = Date.now()) { this.sql.exec('INSERT INTO notes (k,g,s,t,v,lang,ts) VALUES (?,?,?,?,?,?,?)', k, o.g, o.s, o.t, o.v, o.lang, now); }
  // the newest first, and never whose they are, except the asker's own
  notes(g, own, max = 200) { return this.rows('SELECT k,s,t,v,lang,ts FROM notes WHERE g=? ORDER BY ts DESC, id DESC LIMIT ?', g, max).map(({ k, ...r }) => own.includes(k) ? { ...r, me: 1 } : r); }
  old(now = Date.now()) {
    const z = day(now) - KEEP; this.sql.exec('DELETE FROM notes WHERE ts<?', now - YEAR * DAY); // a note loses its player together with the row of that game
    this.sql.exec("UPDATE notes SET k='x' || lower(hex(randomblob(8))) WHERE substr(k,1,1)<>'x' AND ifnull((SELECT z FROM plays WHERE plays.k=notes.k AND plays.g=notes.g), ts/86400000)<?", z);
    this.sql.exec("UPDATE plays SET k='x' || lower(hex(randomblob(8))) WHERE z<? AND substr(k,1,1)<>'x'", z); // no player's id begins with x
  }
  // everything, added up. Without the ones who are asking for it: their stars go into you. N: how many notes there are
  all(not, now = Date.now()) {
    const G = {}, you = {}, N = {}, d = day(now); let since = 0;
    for (const r of this.rows('SELECT * FROM plays')) {
      if (not.includes(r.k)) { you[r.g] = Math.max(you[r.g] || 0, r.s); continue; } if (!since || r.a < since) since = r.a; const o = G[r.g] = G[r.g] || { n: 0, fin: 0, still: 0, s: [0, 0, 0], at: {}, m: {} };
      o.n++; if (r.s) o.s[r.s - 1]++; if (r.fin) o.fin++; else if (d - r.z <= BACK) o.still++; else { o.at[r.at] = (o.at[r.at] || 0) + 1; const p = part(r.m); o.m[p] = (o.m[p] || 0) + 1; }
    }
    for (const r of this.rows('SELECT g, count(*) AS n FROM notes GROUP BY g')) N[r.g] = r.n; return { since: since * DAY, G, you, N };
  }
}
