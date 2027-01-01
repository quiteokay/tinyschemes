// Reports about players, for Teeny (Anthony's admin page) only: who was reported, why, and what they wrote and drew at that table. Kept for half a year, see public/privacy.html.
// What is in here comes from strangers. Teeny shows words as plain text, and drawings only as pictures (told.js draws them anew from numbers, nothing a player sends gets in as it is).
const DAY = 864e5, list = s => { try { return JSON.parse(s) || []; } catch (e) { return []; } };
export const KEEP = 183; // days
export class Reports {
  // k: the reported player, name: what the one who reported calls them, who and me: the one who reported, saw: 1 if we could look at the table, done: when it was dealt with
  constructor(sql) { this.sql = sql; sql.exec('CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, k TEXT, name TEXT, why TEXT, note TEXT, g TEXT, saw INTEGER, words TEXT, art TEXT, who TEXT, me TEXT, done INTEGER DEFAULT 0)'); }
  rows(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  add(o, now = Date.now()) { return this.rows('INSERT INTO reports (ts,k,name,why,note,g,saw,words,art,who,me) VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING id', now, o.k, o.name, o.why, o.note, o.g, o.saw ? 1 : 0, JSON.stringify(o.words || []), JSON.stringify(o.art || []), o.who, o.me)[0].id; }
  // the newest first, without the drawings
  all(max = 200) { return this.rows("SELECT id,ts,k,name,why,g,done,note<>'' AS note,json_array_length(words) AS words,json_array_length(art) AS art FROM reports ORDER BY ts DESC, id DESC LIMIT ?", max); }
  one(id) { const r = this.rows('SELECT * FROM reports WHERE id=?', id)[0]; return r ? { ...r, words: list(r.words), art: list(r.art), more: this.rows('SELECT count(*) n FROM reports WHERE k=? AND id<>?', r.k, id)[0].n } : null; }
  handled(id, on, now = Date.now()) { this.sql.exec('UPDATE reports SET done=? WHERE id=?', on ? now : 0, id); }
  settle(k, now = Date.now()) { this.sql.exec('UPDATE reports SET done=? WHERE k=? AND done=0', now, k); } // locked out: nothing about this player is open any more
  nameOf(k) { const r = this.rows('SELECT name FROM reports WHERE k=? ORDER BY ts DESC LIMIT 1', k)[0]; return r ? r.name : ''; }
  // a guest who logs in becomes the saved player
  move(a, b) { this.sql.exec('UPDATE reports SET k=? WHERE k=?', b, a); this.sql.exec('UPDATE reports SET who=? WHERE who=?', b, a); }
  // somebody deletes their account: what was reported about them goes, and what they reported stays without them and their words
  forget(k) { this.sql.exec('DELETE FROM reports WHERE k=?', k); this.sql.exec("UPDATE reports SET who='', me='', note='' WHERE who=?", k); }
  old(now = Date.now()) { this.sql.exec('DELETE FROM reports WHERE ts<?', now - KEEP * DAY); }
}
