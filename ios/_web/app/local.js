// The referee for games you play alone in the iPhone app: the very same rules as on the game server (build puts them in below), but on the phone.
// So Tiny is always there, also without internet. Made by ios/tools/bundle.py, from hartfordcitygames/_src/server/src
(function () {
  'use strict';
  var A = window.IOSAPP; if (!A || window !== window.top) return;
  var KEY = 'golf.l.', note = function () {}, all = {}, copy = function (v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
  function read(id) { try { return JSON.parse(localStorage.getItem(KEY + id)) || {}; } catch (e) { return {}; } }
  function write(id, o) { try { if (o) localStorage.setItem(KEY + id, JSON.stringify(o)); else localStorage.removeItem(KEY + id); } catch (e) {} }

  // the parts of Cloudflare the rules use
  class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }
  class Sock { // the referee's end of a line; .to is the game's end
    constructor(to) { this.readyState = 1; this.to = to; this.att = null; }
    accept() {} serializeAttachment(v) { this.att = copy(v); } deserializeAttachment() { return copy(this.att); }
    send(m) { var t = this.to; if (this.readyState === 1) setTimeout(function () { if (t.readyState === 1 && t.onmessage) t.onmessage({ data: m }); }, 0); }
    close(code, why) { if (this.readyState !== 1) return; this.readyState = 3; var t = this.to; if (this.home) this.home.delete(this); setTimeout(function () { if (t.readyState > 1) return; t.readyState = 3; if (t.onclose) t.onclose({ code: code || 1000, reason: why || '' }); }, 0); }
  }
  var pair = null; class WebSocketPair { constructor() { this[0] = pair.to; this[1] = pair; } }
  class Response { constructor(b, i) { this.webSocket = i && i.webSocket; } }
  var env = { GROUP: { idFromName: function (n) { return n; }, get: function () { return { note: async function (t, o) { var m = /^party\/(.+)$/.exec(t); if (m) note(m[1], copy(o)); }, sits: async function () { return true; }, nudge: async function () {} }; } } };
  var M = {};
  M.rude = (function () {
// Names other people get to see: no rude ones, and no two the same at a table. Used by the server and (build.py puts it in) by the phones.
// The words are encoded so they don't stand around in public. To read or change them: node server/names.test.mjs words
// Two lists: words that are rude wherever they appear, and words that only count on their own ("ass" yes, "Cassie" no). When in doubt a word is left out: many are somebody's real name
const Names = (function () {
  const WORDS = 'ZnVjayBwaHVjayBmdmNrIG1vdGhlcmYgYnVsbHNoaXQgc2hpdGhlYWQgc2hpdHR5IHNoaXRmYWNlIGFzc2hvbGUgYXJzZWhvbGUgYXNzaGF0IGR1bWJhc3MgamFja2FzcyBiaXRjaCBiaWF0Y2ggY3VudCB3aG9yZSBuaWdnZXIgbmlnZ2EgZmFnZ290IGNvY2tzdWNrIGRpY2toZWFkIGRpY2tmYWNlIGRpY2tzdWNrIHN1Y2tteWRpY2sgc3Vja215Y29jayBiaWdkaWNrIGJsb3dqb2IgaGFuZGpvYiByaW1qb2IgY3Vtc2hvdCBjdW1zbHV0IGRlZXB0aHJvYXQgbWFzdHVyYmF0IGplcmtvZmYgaml6eiBkaWxkbyB2YWdpbmEgcGVuaXMgY2xpdG9yIG9yZ2FzbSBwb3JuaHViIHBvcm5zdGFyIGdhbmdiYW5nIGJ1a2tha2UgaGVudGFpIGhpdGxlciBzaWVnaGVpbCB3aGl0ZXBvd2VyIGtpbGx5b3Vyc2VsZiBwZWRvcGhpbCBwYWVkb3BoaWwgd2V0YmFjayB0b3dlbGhlYWQgcmFnaGVhZCByZXRhcmRlZCBzY2hlaXNzIGFyc2NobG9jaCBmb3R6ZSBodXJlbnNvaG4gd2ljaHNlciB3aXhlciBzY2hsYW1wZSBzY2h3dWNodGVsIGthbmFrZSBqdWRlbnNhdSBoYWtlbmtyZXV6IGdlZmlja3QgZmlja2RpY2ggbWllcmRhIHBlbmRlaiBjb2pvbmVzIGhpam9wdXRhIGhpanVlcHV0YSBoaWpvZGVwdXRhIG1hbHBhcmlkbyBtYXJpY29uIGNoaW5nYWRhIGdpbGlwb2xsYXMgcHV0YWluIGNvbm5hcmQgY29ubmFzc2Ugc2Fsb3BlIGVuY3VsZSBjYXp6byB2YWZmYW5jdWxvIHN0cm9uem8gc3Ryb256YSBwdXR0YW5hIG1pbmNoaWEg2LTYsdmF2YjYtyDZgtit2KjZhyDZhdmG2YrZiNmDINmF2KrZhtin2YMg2YPYs9mF2YMg2YPYs9in2YXZgyDZg9iz2KfYrtiq2YMg5pON5L2gIOiNieS9oOWmiCDojYnms6Xpqawg6IKPIOWCu+mAvCDlgrvlsYQg5YK7YiDnhZ7nrJQg5aaI6YC8IOS7luWmiOeahCDpuKHlt7Qg5bGMIOWpiuWtkCDlppPlpbMg5by65aW4IOeOi+WFq+ibiyDljrvmrbsg6LSx5Lq6IOmYtOiMjiDpmLTpgZMg5bGEIOaAp+S6pCDlgZrniLEg5pel5L2gfHNoaXQgc2hpdHMgc2hpdGUgZnVxIGZjayBmY3VrIHN0ZnUgYXNzIGFzc2VzIGFyc2UgY29jayBjb2NrcyBkaWNrcyB0aXQgdGl0cyB0aXR0aWVzIGJvb2JzIHB1c3N5IHB1c3NpZXMgY3VtIGN1bXMgY3VtbWluZyBzbHV0IHNsdXRzIHNsdXR0eSB3YW5rIHdhbmtlciB3YW5rZXJzIHR3YXQgdHdhdHMgcHJpY2sgcHJpY2tzIGJhc3RhcmQgYmFzdGFyZHMgYW5hbCBhbnVzIHNleCBwb3JuIHBvcm5vIHJhcGUgcmFwZWQgcmFwaXN0IG5hemkgbmF6aXMga2trIGt5cyBwZWRvIHBlZG9zIHBhZWRvIGZhZyBmYWdzIGZhZ290IHNwaWMgc3BpY3MgY2hpbmsgY2hpbmtzIGdvb2sgZ29va3MgdHJhbm55IHJldGFyZCByZXRhcmRzIHBpc3MgbWlsZiBob3JueSBpbmNlc3QgbW9sZXN0ZXIgZmljayBmaWNrZW4gZmlja2VyIGFyc2NoIGh1cmUgaHVyZW4gbnV0dGUgbnV0dGVuIHRpdHRlbiBzcGFzdCBzcGFzdGkgbmVnZXIgcHV0YSBwdXRhcyBwdXRvIHB1dG9zIHB1dGl0YSBjdWxvIGN1bGVybyBwb2xsYSBwb2xsYXMgY2/Fi28gdmVyZ2EgbWFyaWNhIG1hbWFkYSBjaGluZ2EgY2hpbmdhciBjYWJyb24gZm9sbGFyIGhkcCBtZXJkZSDZg9izINiy2Kgg2LLYqNmKINiy2KjYsSDYt9mK2LIg2LfZitiy2YMg2K7YsdinINi52LHYtSBjbm0gbm1zbA==';
  const [ANY, WHOLE] = new TextDecoder().decode(Uint8Array.from(atob(WORDS), c => c.charCodeAt(0))).split('|').map(s => s.split(' ')), known = new Map();
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', '$': 's', '!': 'i', '|': 'i', 'а': 'a', 'е': 'e', 'о': 'o', 'с': 'c', 'р': 'p', 'х': 'x', 'у': 'y', 'і': 'i', 'к': 'k', 'ة': 'ه', 'ى': 'ي' };
  function check(n) {
    // ñ stays a letter of its own, all other accents go
    const s = n.normalize('NFC').toLowerCase().replace(/ñ/g, 'ŋ').replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f\u0640\u064b-\u0655]/g, '').replace(/[аеосрхуікةى]/g, c => LEET[c]);
    return [s.replace(/[013457@$!|8]/g, c => LEET[c]), s.replace(/[0-9]/g, '')].some(v => {
      const all = v.replace(/[^\p{L}]/gu, ''), few = w => [w, w.replace(/(.)\1{2,}/gu, '$1$1'), w.replace(/(.)\1{2,}/gu, '$1')];
      return [...few(all), all.replace(/(.)\1+/gu, '$1')].some(w => ANY.some(x => w.includes(x))) || [all, ...v.split(/[^\p{L}]+/u)].some(w => few(w).some(x => WHOLE.includes(x)));
    });
  }
  function rude(n) { if (typeof n !== 'string') return false; if (!known.has(n)) { if (known.size > 500) known.clear(); known.set(n, check(n)); } return known.get(n); }
  // the second Mochi at a table is Mochi 2
  function free(n, taken) { const has = taken.map(x => String(x).toLowerCase()); let q = n, i = 2; while (has.includes(q.toLowerCase())) q = n + ' ' + i++; return q; }
  // for somebody who comes back: whoever was Mochi 2 stays Mochi 2
  function keep(n, now, taken) { return now && now.startsWith(n + ' ') && /^ \d+$/.test(now.slice(n.length)) && !taken.includes(now) ? now : free(n, taken); }
  return { rude, nice: n => rude(n) ? 'Player' : n, free, keep, words: () => [ANY, WHOLE] };
})();
  return { Names };
  })();
  M.bots = (function () {
// Computer players for the beta games. They live at the table, on the server, so every phone sees the same ones doing the same things.
// Levels: 0 easy, 1 medium, 2 hard. A computer player is an ordinary entry in S.P with bot: level + 1
const CAST = [['Grandma', 'gma'], null, ['Grandpa', 'gpa']], PETS = [['Fox', 'fox'], ['Bear', 'bear'], ['Owl', 'owl'], ['Penguin', 'penguin'], ['Moose', 'moose'], ['Panda', 'panda'], ['Raccoon', 'raccoon'], ['Koala', 'koala'], ['Frog', 'frog'], ['Cat', 'cat']];
const human = p => !p.bot, here = p => p.on && !p.bot, rnd = (a, b) => a + Math.random() * (b - a), wide = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1; // wide: -1 to 1, mostly near 0
function newBot(P, lv) {
  if (![0, 1, 2].includes(lv)) return null; const used = a => P.some(p => p.a === a); let c = CAST[lv]; if (!c || used(c[1])) c = PETS.find(x => !used(x[1])); if (!c) return null;
  let n = 1; while (P.some(p => p.k === 'cpu' + n)) n++; return { k: 'cpu' + n, name: c[0], a: c[1], bot: lv + 1, on: true, in: false, w: 0 };
}

// ---- Tram Dash. The same traffic as on the phones (tram/index.html, LANES): a test compares the two
const LANES = [[1, 'river', 3, 3, -.9, 12], [2, 'river', 4, 2, 1.3, 13], [3, 'river', 2, 3, -1.2, 12], [4, 'river', 3, 3, .95, 13.5], [6, 'road', 3, 2, 1, 15], [7, 'road', 1, 3, -2, 12], [8, 'road', 3, 2, -1.25, 14], [9, 'road', 1, 3, 1.6, 12]].map(([row, type, len, n, v, L]) => ({ row, type, len, n, v, L }));
const AT = {}; for (const l of LANES) AT[l.row] = l; const mod = (a, n) => ((a % n) + n) % n;
const mulOf = lv => 1 + (Math.min(lv, 8) - 1) * .18, STARTS = [4, 3, 5, 2, 6, 1, 7, 0];
function hit(row, x, t, mul, m = 0) { // would something happen to a player here at this moment? m: how much room to leave
  const l = AT[row]; if (!l) return false; let on = false;
  for (let i = 0; i < l.n; i++) { const a = mod(i * l.L / l.n + l.v * mul * t + row * 1.7, l.L) - l.len; if (l.type === 'road') { if (x + .82 + m > a + .08 && x + .18 - m < a + l.len - .08) return true; } else if (x + .5 > a + .05 + m && x + .5 < a + l.len - .05 - m) on = true; }
  return l.type === 'river' && (!on || x < -.5 + m || x > 8.5 - m);
}
// the shortest pause between hops (seconds), how long they rest at the start and halfway, and how often they hop without looking
const RACER = [{ wait: [.38, .5], rest: [3, 6.5], slip: .075 }, { wait: [.3, .4], rest: [1.4, 3.6], slip: .04 }, { wait: [.2, .3], rest: [.6, 1.9], slip: .015 }], HOP = .12;
const racer = (x, t, lv) => ({ x, r: 10, at: t, go: t + rnd(...RACER[lv].rest), plan: null });
// the quickest safe way from here to a free square: tries every moment and direction, soonest arrival first
function route(x0, r0, t0, first, mul, wait, rest, free) {
  const D = .1, Q = [[{ x: x0, r: r0, t: t0, up: null, w: first }]], seen = new Set();
  for (let q = 0; q < 170; q++) for (const s of Q[q] || []) {
    const key = s.r + ',' + Math.round(s.x * 2) + ',' + Math.round(s.t * 5); if (seen.has(key)) continue; seen.add(key); const l = AT[s.r], v = l && l.type === 'river' ? l.v * mul : 0;
    for (let d = l ? 0 : s.w; d < (l ? 3 : s.w + 4); d += D) {
      const t = s.t + d, x = s.x + v * d; if (l && hit(s.r, x, t, mul, d || s.up ? .07 : 0)) break; if (d < s.w - .001) continue;
      if (s.r === 1) { const c = free.find(f => Math.abs(x - f * 2) < .45); if (c !== undefined) { const P = [{ goal: c, t }]; for (let n = s; n.up; n = n.up) P.unshift({ x: n.x, r: n.r, t: n.t - HOP }); return P; } }
      for (const [dx, dr] of [[0, -1], [1, 0], [-1, 0]]) { const r = s.r + dr; let nx = x + dx; if (r < 1 || nx < -.4 || nx > 8.4) continue; const m = AT[r]; if (!m || m.type === 'road') nx = Math.round(nx); if (hit(r, nx, t + HOP, mul, .07)) continue; const i = Math.round((t + HOP - t0) / D); (Q[i] ||= []).push({ x: nx, r, t: t + HOP, up: s, w: r === 5 && s.r === 6 ? rest : wait }); }
    }
  }
  return null;
}
// moves computer player b on to time t. -> null, or what to tell the phones: {op: 'm'|'x'|'goal', …}
function drive(b, t, mul, lv, free, home) {
  if (b.dead) { if (t >= b.dead) { Object.assign(b, racer(home, t, lv)); delete b.dead; } return null; }
  if (t < b.at) return null; if (b.goal !== undefined) { const s = b.goal; delete b.goal; return { op: 'goal', s }; }
  const l = AT[b.r], v = l && l.type === 'river' ? l.v * mul : 0, x = b.x + v * (t - b.at), R = RACER[lv];
  if (hit(b.r, x, t, mul)) { b.dead = t + .9; b.plan = null; return { op: 'x', wet: l.type === 'river' }; } if (!free.length) return null;
  if (b.plan && b.plan.length && !free.includes(b.plan.at(-1).goal)) b.plan = null; // somebody else took that square: think again
  if (!b.plan) { if (t < (b.wait || 0)) return null; b.plan = route(x, b.r, t, Math.max(0, b.go - t), mul, rnd(...R.wait), rnd(...R.rest), free); if (!b.plan) { b.wait = t + .8; if (l && t > b.go && b.r > 1) b.plan = [{ x, r: b.r - 1, t }]; else return null; } b.slip = b.plan.findIndex(m => m.r && Math.random() < R.slip); b.i = 0; }
  const m = b.plan[0]; if (!m) { b.plan = null; return null; } const oops = b.i === b.slip && t >= b.go && m.t - t > .15 && b.r > 1; if (t < m.t && !oops) return null;
  if (m.goal !== undefined) { b.x = m.goal * 2; b.r = 0; b.at = t + HOP; b.goal = m.goal; b.plan = null; return null; }
  b.plan.shift(); b.i++; let nx = m.x, r = m.r; if (oops) { r = b.r - 1; nx = x; b.plan = null; } const q = AT[r]; if (!q || q.type === 'road') nx = Math.round(nx); else if (!oops) nx += q.v * mul * (t - m.t);
  b.x = nx; b.r = r; b.at = t + HOP; b.go = b.at + R.wait[0]; return { op: 'm', x: nx, r };
}

// ---- Sachertorte Stack: how far off they let go, in the kitchen's 360 (a perfect layer is within 4.4)
const aim = (lv, n) => wide() * [30, 17, 10][lv] * (1 + n * [.05, .035, .025][lv]);
// ---- Ankeruhr Says: which figure they get wrong, or -1. The longer the parade, the sooner they lose the thread
const slip = (lv, n) => Math.random() < 1 / (1 + Math.exp(([5, 8, 11.5][lv] - n) / .9)) ? Math.floor(n * Math.sqrt(Math.random())) : -1;
// ---- Spot the Difference: how long until they find the next one
const look = (lv, found) => (rnd(...[[26, 60], [15, 38], [8, 22]][lv]) * (1 + found * .08)) * 1000;
  return { STARTS, aim, drive, human, look, mulOf, newBot, racer, rnd, slip };
  })();
  M.spies = (function () {
// Café Spies: one-word clues for secret words. 2 or 3 play together, 4 to 8 in two teams. No clock: a game waits for days until somebody comes back.
// The secret words stay here. view() decides what each phone gets to see.
const { Names } = M.rude;
const WORDS = `Acorn Album Anchor Angel Ankle Apple Apron Arrow Attic Autumn Badge Baker Balloon Bandage Banjo Bark Barn Barrel Basket Bath Battery Beach Bean Beard Bell Bench Berry Bicycle Blanket Blizzard Block Blossom Board Boot Bottle Bowl Branch Brass Bread Brick Bridge Broom Brush Bubble Bucket Bulb Button Cabin Cable Camel Camera Candle Cane Canoe Captain Carpet Carrot Cartoon Castle Ceiling Cellar Chain Chalk Cherry Chest Chicken Chimney Choir Church Circle Circus Clay Cliff Clock Cloud Clown Coach Coast Coat Coconut Comb Comet Compass Concert Cookie Copper Corn Costume Cottage Cotton Couch Cousin Cradle Crane Crayon Cream Cricket Crown Crumb Crystal Curtain Cushion Dance Dawn Desert Desk Diamond Diary Dice Dinner Dish Doctor Donkey Door Dragon Drawer Dream Drill Drum Duck Dust Eagle Earring Easel Echo Elbow Elevator Engine Envelope Eraser Factory Fairy Farmer Feather Fence Ferry Fiddle Finger Fire Flag Flame Flood Floor Flour Flute Foam Forest Fork Fossil Fountain Frame Freckle Freezer Frost Garage Garden Garlic Gate Ghost Giant Ginger Glacier Glass Glove Glue Goat Gold Grape Grass Guitar Hail Hammer Hammock Harbor Harvest Hawk Hedge Helmet Hero Hill Hive Honey Hook Horn Horse Hotel House Iceberg Icicle Igloo Island Ivory Jacket Jar Jelly Jewel Judge Juice Jungle Kettle Key Kick King Kiss Kitchen Kite Kitten Knee Knight Knot Ladder Lake Lamp Lantern Laundry Leaf Leather Lemon Letter Library Lion Lizard Locker Log Lobster Lunch Magnet Mailbox Map Marble Market Mask Mattress Meadow Medal Melon Mermaid Microbe Mirror Mitten Money Monkey Moon Moss Motor Mountain Mouse Mud Muffin Museum Nail Napkin Necklace Needle Nest Net Newspaper Night Noodle Nurse Oak Oar Ocean Olive Onion Orange Orchard Oven Paddle Page Paint Pajamas Palm Pancake Paper Parade Parrot Pastry Path Peach Peanut Pearl Pebble Pencil Pepper Perfume Photo Piano Pickle Picnic Pie Pigeon Pillow Pilot Pine Pipe Pirate Pitcher Pizza Planet Plate Plug Pocket Poem Pond Popcorn Porch Postcard Potato Pottery Powder Present Prince Pumpkin Puppet Puzzle Quilt Rabbit Radio Rain Rainbow Raisin Razor Recipe Ribbon Rice Ring River Robot Rocket Roof Root Rope Rose Rubber Ruler Saddle Sailor Salad Salt Sand Sandal Satin Saw Scarf School Scissors Scooter Seal Seed Shadow Shampoo Shark Shelf Shell Shoulder Shovel Shower Signal Silk Silver Sink Skate Skeleton Sled Sleeve Slipper Smoke Snail Sneeze Snow Soap Sock Soda Soup Spark Spider Spoon Spring Squirrel Stable Stadium Stamp Star Statue Steam Stick Sting Stone Storm Stove Straw Stream String Suitcase Sugar Sunset Swamp Swan Sweater Swing Sword Syrup Table Tail Tailor Tape Teacher Tear Teapot Tent Thread Throne Thunder Ticket Tiger Tire Toast Toe Tomato Tongue Tooth Torch Towel Tower Toy Tractor Trail Train Treasure Tree Triangle Trophy Trumpet Trunk Tulip Tunnel Turkey Turtle Twin Umbrella Uncle Uniform Valley Vase Vault Velvet Vest Village Violin Volcano Wagon Waiter Wallet Walnut Watch Water Wave Wax Wedding Whale Wheel Whistle Wig Willow Wind Window Wing Winter Wizard Wolf Wood Wool Worm Wreath Yarn Yogurt Zebra Zipper Zoo`.split(' ').filter(w => w.length < 9);
const HOME = 'Vienna Waltz Mozart Strudel Tram Opera Danube Palace Indiana Hartford Golf Joker Grandma Sausage Emperor Coffee Schnapps Cake'.split(' '); // two of these in every game
const LIST = [WORDS, HOME];
const DAY = 864e5, mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const TURNS = { easy: 11, mid: 9, hard: 8 };
const bare = s => s.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
// what's wrong with a clue, or ''
function wrong(D, w) {
  if (Names.rude(w)) return 'Please pick another word';
  if (/\s/.test(w)) return 'Just one word, please'; if (!/^[\p{L}'’-]{2,20}$/u.test(w) || bare(w).length < 2) return 'Letters only, please'; const c = bare(w);
  for (let i = 0; i < 25; i++) if (!D.R[i]) { const b = bare(D.W[i]); if (b === c || (c.length > 2 && b.includes(c)) || c.includes(b)) return '“' + D.W[i] + '” is on the table, so that clue isn’t allowed'; } return '';
}
function sides(S) { const P = S.P.filter(p => p.on || S.phase !== 'lobby'), n = t => P.filter(p => p.t === t).length; for (const p of P) if (p.t !== 0 && p.t !== 1) p.t = n(0) <= n(1) ? 0 : 1; }
const inn = S => S.P.filter(p => p.in), who = (S, k) => S.P.find(p => p.k === k);
const team = (S, t) => inn(S).filter(p => p.t === t);
const giver = S => S.D.mode === 'co' ? S.D.giver : S.D.G[S.D.team];
const guessers = S => S.D.mode === 'co' ? inn(S).filter(p => p.k !== S.D.giver) : team(S, S.D.team).filter(p => p.k !== S.D.G[S.D.team]);
const up = S => S.phase !== 'play' ? [] : S.D.stage === 'clue' ? [giver(S)] : guessers(S).map(p => p.k); // who everybody is waiting for
const touch = S => { S.due = Date.now() + 3 * DAY; S.D.turn = S.D.stage === 'clue' ? giver(S) : ''; };
const over = (S, res) => { S.D.res = res; S.D.pick = {}; S.D.turn = ''; S.phase = 'done'; S.win = ''; S.due = Date.now() + 6e5; };
const open = (S, k) => S.D.K[k].some((x, i) => x === 'c' && !S.D.R[i]); // still has words to give clues for
const found = (D, t) => Object.values(D.R).filter(r => t === undefined ? r.t === 'c' : r.t === t).length;
function next(S, free) { // the clue is over
  const D = S.D; D.pick = {}; D.clue = null; D.stage = 'clue'; D.n++;
  if (D.mode === 'vs') { D.team = 1 - D.team; return touch(S); }
  if (!free && --D.left <= 0) return over(S, { ok: false, why: 'turns' }); const P = inn(S), i = P.findIndex(p => p.k === D.giver); for (let j = 1; j <= P.length; j++) { const p = P[(i + j) % P.length]; if (open(S, p.k)) { D.giver = p.k; break; } } touch(S);
}
const cafe = {
  stay: true, min: 2,
  start(S, o) {
    const P = S.P, vs = P.length > 3; if (P.length < 2) return false; if (vs) { sides(S); if ([0, 1].some(t => P.filter(p => p.t === t).length < 2)) return false; } for (const p of P) { p.in = true; p.w = 0; }
    const used = new Set(S.used || []), fresh = L => { const f = mix(L.filter(w => !used.has(w))); return f.length > 24 || L === HOME && f.length > 1 ? f : mix(L); }, W = mix([...fresh(HOME).slice(0, 2), ...fresh(WORDS).slice(0, 23)]); S.used = [...(S.used || []), ...W].slice(-250); const I = mix([...Array(25).keys()]);
    const D = S.D = { mode: vs ? 'vs' : 'co', W, K: {}, R: {}, no: {}, stage: 'clue', clue: null, hits: 0, pick: {}, log: [], n: 1, res: null };
    if (vs) {
      S.gave = S.gave || {}; D.team = Math.random() * 2 | 0; D.G = [0, 1].map(t => { const T = P.filter(p => p.t === t), v = T.filter(p => p.gv), q = mix(v.length ? v : T).sort((a, b) => (S.gave[a.k] || 0) - (S.gave[b.k] || 0))[0]; S.gave[q.k] = Date.now(); return q.k; });
      const k = Array(25).fill('n'); I.slice(0, 9).forEach(i => k[i] = D.team); I.slice(9, 17).forEach(i => k[i] = 1 - D.team); k[I[17]] = 'x'; D.K.all = k; D.tot = [0, 1].map(t => t === D.team ? 9 : 8);
    } else {
      D.lv = Object.hasOwn(TURNS, o) ? o : 'mid'; D.left = TURNS[D.lv]; const K = P.map(() => Array(25).fill('n')); // 15 words to find; some are known to two players
      if (P.length === 2) I.slice(0, 15).forEach((i, n) => { if (n < 9) K[0][i] = 'c'; if (n > 5) K[1][i] = 'c'; }); else I.slice(0, 15).forEach((i, n) => { if (n < 6) { K[n % 3][i] = 'c'; K[(n + 1) % 3][i] = 'c'; } else K[n % 3][i] = 'c'; });
      P.forEach((p, j) => { mix([...Array(25).keys()].filter(i => K[j][i] === 'n')).slice(0, P.length === 2 ? 3 : 2).forEach(i => K[j][i] = 'x'); D.K[p.k] = K[j]; }); D.giver = P[Math.random() * P.length | 0].k;
    }
    S.phase = 'play'; touch(S);
  },
  // what player k may see: their own list of secret words, or both teams' if they give the clues. After the game, everything
  view(S, k) { if (S.phase === 'lobby') { sides(S); return S; } const D = S.D, { used, gave, ...T } = S; if (S.phase === 'done') return T; const K = D.mode === 'co' ? D.K[k] : D.G.includes(k) && who(S, k).in ? D.K.all : null; return { ...T, D: { ...D, K: K ? { [D.mode === 'co' ? k : 'all']: K } : {} } }; },
  up,
  msg(S, p, m, api) {
    const D = S.D;
    if (S.phase === 'lobby') { sides(S); if (m.op === 'team') { const q = who(S, m.k); if (q) { q.t = 1 - q.t; q.gv = false; } return true; } if (m.op === 'gv') { const on = !p.gv; for (const q of S.P) if (q.t === p.t) q.gv = false; p.gv = on; return true; } return; }
    if (S.phase !== 'play' || !p.in) return; const g = giver(S), mine = guessers(S).some(q => q.k === p.k);
    if (m.op === 'clue') {
      if (D.stage !== 'clue' || p.k !== g || m.n !== D.n || !Number.isInteger(m.c) || m.c < 1 || m.c > 9) return; const w = String(m.w || '').trim(), bad = wrong(D, w); if (bad) return api.say({ op: 'bad', t: bad });
      D.clue = { w: w.toUpperCase(), c: m.c, k: p.k }; D.stage = 'guess'; D.hits = 0; D.n++; D.log.push({ ...D.clue, t: D.team, H: [] }); touch(S); return true;
    }
    if (m.op === 'pick') { if (D.stage !== 'guess' || !mine || !Number.isInteger(m.i) || m.i < 0 || m.i > 24 || D.R[m.i]) return; if (D.pick[p.k] === m.i) delete D.pick[p.k]; else D.pick[p.k] = m.i; return true; }
    if (m.op === 'stop') { if (D.stage !== 'guess' || !mine || m.n !== D.n || !D.log.at(-1).H.length) return; next(S); return true; }
    // somebody everybody waits for isn't here: a teammate takes over the clues, or the turn passes
    if (m.op === 'take') { if (D.mode !== 'vs' || D.stage !== 'clue' || p.t !== D.team || p.k === g || who(S, g).on || guessers(S).length < 2) return; D.G[D.team] = p.k; touch(S); return true; }
    if (m.op === 'skip') { if (m.n !== D.n || up(S).some(k => who(S, k).on)) return; next(S, true); return true; }
    if (m.op !== 'flip' || D.stage !== 'guess' || !mine || m.n !== D.n || !Number.isInteger(m.i) || m.i < 0 || m.i > 24 || D.R[m.i] || (D.no[m.i] || []).includes(g)) return;
    const i = m.i, t = (D.mode === 'co' ? D.K[g] : D.K.all)[i], ok = D.mode === 'co' ? t === 'c' : t === D.team; D.pick = {}; D.n++; D.last = { i, k: p.k, r: t === 'x' ? 'x' : ok ? 'ok' : t === 'n' ? 'n' : 'them', n: D.n }; D.log.at(-1).H.push([i, D.last.r]);
    if (D.mode === 'co') {
      if (t === 'n') { (D.no[i] ||= []).push(g); next(S); return true; } D.R[i] = { t, k: p.k }; if (t === 'x') { over(S, { ok: false, why: 'x' }); return true; }
      p.w++; D.hits++; if (found(D) === 15) over(S, { ok: true }); else if (!open(S, g)) next(S); else touch(S); return true;
    }
    D.R[i] = { t, k: p.k }; if (t === 'x') { over(S, { team: 1 - D.team, why: 'x' }); return true; } if (ok) { p.w++; D.hits++; }
    for (const s of [0, 1]) if (found(D, s) === D.tot[s]) { over(S, { team: s }); return true; }
    if (!ok || D.hits > D.clue.c) next(S); else touch(S); return true;
  }
};
  return { cafe };
  })();
  M.harbor = (function () {
// Harbor & Hearth, Anthony's own game (the original is at 001441.xyz/harbor, with its own code). 19 regions, one die, first to 8 prosperity.
// The table rolls, pays out and checks every build and trade. A phone only sees its own cargo; for the others it gets the number of cards.
const DAY = 864e5, rnd = n => Math.random() * n | 0, mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RES = ['wood', 'stone', 'grain', 'wool', 'ore'], GOAL = 8, COST = { near: [1, 1, 1, 1, 0], far: [2, 1, 1, 2, 0], town: [0, 2, 2, 0, 1] };
// the map: an archipelago around a lagoon, row by row. Games from before it was drawn (without D.map), and those with somebody whose page is older than that (no p.v), have the old one, rows of 3, 4, 5, 4, 3. Both are also in party/harbor.js
const ISLES = [[-2, 0, 4], [-3, -1, 3], [-4, -2, 2, 4], [-3, 1, 3], [-4, -2, 0, 2], [-1, 1]].flatMap((r, y) => r.map(x => [x, y]));
const OLD = [3, 4, 5, 4, 3].flatMap((n, y) => Array.from({ length: n }, (_, x) => [x * 2 - n + 1, y])), beside = XY => XY.map(([x, y]) => XY.flatMap(([a, b], j) => b === y && Math.abs(a - x) === 2 || Math.abs(b - y) === 1 && Math.abs(a - x) === 1 ? [j] : []));
const NEXT = beside(ISLES), BEFORE = beside(OLD), next = D => D.map ? NEXT : BEFORE;
const has = (R, C) => C.every((c, i) => R[i] >= c), pay = (R, C) => C.forEach((c, i) => R[i] -= c), sum = R => R.reduce((a, b) => a + b, 0);
const who = (S, k) => S.P.find(p => p.k === k), inn = S => S.P.filter(p => p.in);
const own = (D, k) => Object.keys(D.O).filter(i => D.O[i].k === k).map(Number), pts = (D, k) => own(D, k).reduce((a, i) => a + D.O[i].t, 0);
// what player k would pay on region i: 'near', 'far' or 'town'. '' if nothing can be built there
const kind = (D, k, i) => { const o = D.O[i]; return o ? o.k === k && o.t === 1 ? 'town' : '' : next(D)[i].some(j => D.O[j] && D.O[j].k === k) ? 'near' : 'far'; };
const note = (D, e) => { D.ev = { ...e, id: (D.ev ? D.ev.id : 0) + 1 }; };
const pending = S => S.phase === 'play' && (who(S, S.D.turn) || {}).bot || S.phase === 'play' && !!S.D.offer && inn(S).some(p => p.bot && p.k !== S.D.turn && !S.D.offer.no.includes(p.k)); // a computer is about to do something
const touch = (S, ms) => { S.due = Date.now() + (pending(S) ? ms || 1100 : 3 * DAY); };
function found(S, k, i) { const D = S.D; D.O[i] = { k, t: 1 }; who(S, k).w = pts(D, k); D.R[k][D.H[i].r]++; note(D, { t: 'found', k, i }); D.line.shift(); if (D.line.length) D.turn = D.line[0]; else { D.stage = 'roll'; D.turn = D.order[0]; } D.n++; touch(S); }
function roll(S) {
  const D = S.D, d = rnd(6) + 1, gain = {}; D.order.forEach(k => gain[k] = [0, 0, 0, 0, 0]); for (const i in D.O) if (D.H[i].n === d) gain[D.O[i].k][D.H[i].r] += D.O[i].t;
  const g = rnd(5); gain[D.turn][g]++; for (const k in gain) gain[k].forEach((x, r) => D.R[k][r] += x); D.stage = 'act'; D.n++; note(D, { t: 'roll', k: D.turn, d, gain, g }); touch(S, 1900);
}
function build(S, k, i) {
  const D = S.D, w = kind(D, k, i); if (!w || !has(D.R[k], COST[w])) return false; pay(D.R[k], COST[w]); if (w === 'town') D.O[i].t = 2; else D.O[i] = { k, t: 1 }; D.offer = null; note(D, { t: w, k, i }); who(S, k).w = pts(D, k);
  if (pts(D, k) >= GOAL) { S.phase = 'done'; S.win = k; S.due = Date.now() + 6e5; } else touch(S, 1300); return true;
}
function market(S, k, g, w) { const D = S.D; if (g === w || D.R[k][g] < 3) return false; D.R[k][g] -= 3; D.R[k][w]++; note(D, { t: 'market', k, g, w }); touch(S); return true; }
function end(S) { const D = S.D; D.offer = null; D.turn = D.order[(D.order.indexOf(D.turn) + 1) % D.order.length]; D.stage = 'roll'; D.n++; touch(S); }
function swap(S, k) { // player k takes the offer
  const D = S.D, o = D.offer, a = D.R[D.turn], b = D.R[k]; if (a[o.g] < o.gn) { D.offer = null; return true; } if (b[o.w] < o.wn) return false; a[o.g] -= o.gn; b[o.g] += o.gn; b[o.w] -= o.wn; a[o.w] += o.wn; D.offer = null; note(D, { t: 'swap', k: D.turn, to: k, g: o.g, gn: o.gn, w: o.w, wn: o.wn }); touch(S); return true;
}
function refuse(S, k) { const D = S.D; D.offer.no.push(k); if (inn(S).every(p => p.k === D.turn || D.offer.no.includes(p.k))) { D.offer = null; note(D, { t: 'none', k: D.turn }); } touch(S); }

// ---- computer players: level 0 to 2
const lack = (R, C) => { let m = 0, x = 0; C.forEach((c, i) => { m += Math.max(0, c - R[i]); x += Math.floor(Math.max(0, R[i] - c) / 3); }); return Math.max(0, m - x); }; // cards still missing, after going to the market
const worth = (D, k, i) => { const mine = own(D, k), n = new Set(mine.map(j => D.H[j].n)), r = new Set(mine.map(j => D.H[j].r)); return (n.has(D.H[i].n) ? 0 : 2) + (r.has(D.H[i].r) ? 0 : 1.5) + next(D)[i].filter(j => !D.O[j]).length * .25 + Math.random() * .4; };
function goal(D, k, lv) { // the best thing to save up for: [region, kind]
  let b = null; for (let i = 0; i < 19; i++) { const w = kind(D, k, i); if (!w) continue; const v = -lack(D.R[k], COST[w]) * 1.6 + worth(D, k, i) * (lv ? .5 : 0) + (w === 'town' ? .8 : 0) + (lv ? 0 : Math.random() * 3); if (!b || v > b[2]) b = [i, w, v]; } return b;
}
function answer(D, k, lv) { // does computer k take the offer?
  const o = D.offer, R = D.R[k]; if (R[o.w] < o.wn) return false; const after = R.slice(); after[o.w] -= o.wn; after[o.g] += o.gn; const g = goal(D, k, lv); if (!g) return false;
  const was = lack(R, COST[g[1]]), now = lack(after, COST[g[1]]); if (!lv) return o.gn >= o.wn && now <= was; if (pts(D, D.turn) >= GOAL - (lv === 2 ? 2 : 1)) return false; return now < was || now === was && o.gn > o.wn;
}
function botAct(S) {
  const D = S.D; if (D.offer) { const p = inn(S).find(q => q.bot && q.k !== D.turn && !D.offer.no.includes(q.k)); if (p) { if (!answer(D, p.k, p.bot - 1) || !swap(S, p.k)) refuse(S, p.k); return; } }
  const p = who(S, D.turn); if (!p || !p.bot) return touch(S); const k = p.k, lv = p.bot - 1, R = D.R[k];
  if (D.stage === 'found') { const F = D.H.map((_, i) => i).filter(i => !D.O[i]); return found(S, k, lv ? F.map(i => [i, worth(D, k, i)]).sort((a, b) => b[1] - a[1])[0][0] : F[rnd(F.length)]); }
  if (D.stage === 'roll') return roll(S); const g = goal(D, k, lv); if (!g || !lv && Math.random() < .25) return end(S); const C = COST[g[1]]; if (has(R, C)) { build(S, k, g[0]); return; }
  if (lack(R, C) === 0) { const w = C.findIndex((c, i) => R[i] < c), s = R.findIndex((x, i) => x - C[i] >= 3); if (market(S, k, s, w)) return; } end(S);
}

const harbor = {
  stay: true, bots: true, max: 4, pending,
  start(S) {
    const P = S.P; if (P.length < 2 || P.length > 4) return false; const r = mix([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4]), order = mix(P.map(p => p.k)), map = P.every(p => p.bot || p.v) ? { map: 1 } : {}; let N, t = 0;
    do N = mix([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6, rnd(6) + 1]); while (++t < 200 && N.some((n, i) => next(map)[i].some(j => N[j] === n))); // the same number never twice side by side, if it works out
    for (const p of P) { p.in = true; p.w = 0; } S.D = { ...map, H: r.map((x, i) => ({ r: x, n: N[i] })), O: {}, R: Object.fromEntries(order.map(k => [k, [0, 0, 0, 0, 0]])), order, line: [...order, ...order.slice().reverse()], stage: 'found', turn: order[0], n: 1, offer: null, ev: null }; S.phase = 'play'; touch(S, 1800);
  },
  view(S, k) { if (S.phase !== 'play') return S; const D = S.D, e = D.ev; return { ...S, D: { ...D, R: Object.fromEntries(D.order.map(q => [q, q === k ? D.R[q] : sum(D.R[q])])) } }; },
  up: S => S.phase !== 'play' ? [] : S.D.offer ? inn(S).filter(p => p.k !== S.D.turn && !S.D.offer.no.includes(p.k)).map(p => p.k) : [S.D.turn],
  due(S) { if (pending(S)) botAct(S); else touch(S); },
  msg(S, p, m) {
    const D = S.D, k = p.k, my = D.turn === k, num = (x, a, b) => Number.isInteger(x) && x >= a && x <= b; if (S.phase !== 'play') return;
    if (m.op === 'pass') { const q = who(S, D.turn); if (!p.in || m.n !== D.n || q.on || q.bot) return; if (D.stage === 'found') { const F = D.H.map((_, i) => i).filter(i => !D.O[i]); found(S, q.k, F[rnd(F.length)]); } else end(S); return true; } // whose turn it is isn't here
    if (!p.in) return;
    if (m.op === 'yes' || m.op === 'no') { if (!D.offer || my || m.id !== D.offer.id || D.offer.no.includes(k)) return; if (m.op === 'no') { refuse(S, k); return true; } return swap(S, k); }
    if (!my || m.n !== D.n) return;
    if (m.op === 'found') { if (D.stage !== 'found' || !num(m.i, 0, 18) || D.O[m.i]) return; found(S, k, m.i); return true; }
    if (m.op === 'roll') { if (D.stage !== 'roll') return; roll(S); return true; }
    if (D.stage !== 'act') return;
    if (m.op === 'build') return num(m.i, 0, 18) && build(S, k, m.i);
    if (m.op === 'market') return num(m.g, 0, 4) && num(m.w, 0, 4) && !D.offer && market(S, k, m.g, m.w);
    if (m.op === 'offer') { if (D.offer || !num(m.g, 0, 4) || !num(m.w, 0, 4) || m.g === m.w || !num(m.gn, 1, 9) || !num(m.wn, 1, 9) || D.R[k][m.g] < m.gn) return; D.offer = { g: m.g, gn: m.gn, w: m.w, wn: m.wn, no: [], id: Date.now() }; touch(S, 1500); return true; }
    if (m.op === 'cancel') { if (!D.offer) return; D.offer = null; touch(S); return true; }
    if (m.op === 'end') { end(S); return true; }
  }
};
  return { harbor };
  })();
  M.race = (function () {
// Tram Dash races: one of these per race, and it is the referee. Phones steer their own character and tell the others where it hopped;
// the clock, who got a square first, who is out and who has won are all decided here.
const { Names } = M.rude;
const { newBot, human, racer, drive, mulOf, STARTS } = M.bots;

const RULES = { players: 8, squares: 5, ready: 4000, level: 60000, gap: 5000, empty: 600000, burst: 130 };
const COLS = 9, clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);

// who goes on after a level? Fewest squares are out, unless everybody left has the same. A phone that is gone at the end of a level is out too
function judge(P, sq) {
  const act = P.filter(p => p.in), has = k => Object.values(sq).filter(x => x === k).length, n = act.map(p => has(p.k)), min = Math.min(...n), level = n.every(x => x === min);
  const out = act.filter((p, i) => !p.on || (!level && n[i] === min)).map(p => p.k); return { out, tie: level && !out.length, left: act.filter(p => !out.includes(p.k)).map(p => p.k) };
}

class Race extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; this.S = this.kv.get('S') || null; this.rate = new WeakMap(); this.B = {}; if (this.S && this.S.phase === 'run') this.run(); }
  // S.duo: only two players, so best of three levels
  // S = { code, phase: lobby | run | gap | done, lv, t0, due, sq: { square: player }, dry, P: [{ k, name, a, on, in, out, w }], res, win }
  async save() { this.kv.put('S', this.S); await this.ctx.storage.setAlarm(this.S.due); }
  tell(o, not) { const m = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) if (ws !== not && ws.deserializeAttachment()) try { ws.send(m); } catch (e) {} }
  async push() { await this.save(); const now = Date.now(); this.tell({ op: 's', S: this.S, now }); await this.list(); }
  // the home screens show races that are waiting for players
  async list() {
    const S = this.S, on = S && S.phase === 'lobby' ? S.P.filter(p => p.on && human(p)) : [], v = on.length ? { ...(S.f ? { f: 1 } : {}), ...(S.priv ? { priv: 1 } : {}), code: S.code, ts: Date.now(), seats: on.map(p => [p.k, p.name, p.a]) } : null, key = v && JSON.stringify(v.seats);
    if (key === this.told) return; this.told = key; await this.env.GROUP.get(this.env.GROUP.idFromName('main')).note('race/' + S.code, v);
  }
  async fetch(req) {
    const k = req.headers.get('x-player'), u = new URL(req.url), code = u.searchParams.get('c'), [client, server] = Object.values(new WebSocketPair()), res = () => new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
    const no = (c, why) => { server.accept(); server.close(c, why); return res(); };
    if (!this.S && u.searchParams.get('new') !== '1') return no(4004, 'gone');
    if (!(await this.env.GROUP.get(this.env.GROUP.idFromName('main')).sits(k, this.S && !this.S.P.some(p => p.k === k) ? this.S.P.filter(human).map(p => p.k) : []))) return no(4004, 'gone'); // locked out, or somebody here has hidden them. Whoever sits here already may finish the game
    if (!this.S && u.searchParams.get('new') !== '1') return no(4004, 'gone'); // closed while we were asking
    if (!this.S) this.S = { code, phase: 'lobby', lv: 0, t0: 0, due: Date.now() + RULES.empty, sq: {}, dry: 0, P: [], res: null, win: '', ...(u.searchParams.get('priv') === '1' ? { priv: 1 } : {}) };
    if (u.searchParams.get('f') === '1' && !this.S.P.length) this.S.f = 1; // only people who know somebody here see this table on their home page
    const S = this.S; let p = S.P.find(x => x.k === k);
    if (!p) { if (S.P.length >= RULES.players) { const i = S.phase !== 'lobby' ? -1 : S.P.some(x => !x.on) ? S.P.findIndex(x => !x.on) : S.P.findLastIndex(x => x.bot); if (i < 0) return no(4005, 'full'); S.P.splice(i, 1); } S.P.push(p = { k, name: 'Player', a: '', on: false, in: false, out: 0, w: 0 }); }
    for (const ws of this.ctx.getWebSockets(k)) { ws.serializeAttachment(null); ws.close(4001, 'elsewhere'); }
    this.ctx.acceptWebSocket(server, [k]); server.serializeAttachment({ k, r: 10 }); await this.save(); return res(); // the phone says hi next
  }
  async webSocketMessage(ws, msg) {
    const a = ws.deserializeAttachment(), now = Date.now(); if (!a || typeof msg !== 'string' || msg.length > 500) return;
    const q = this.rate.get(ws) || { n: 0, t: 0 }; if (now - q.t > 10000) { q.t = now; q.n = 0; } this.rate.set(ws, q); if (++q.n > RULES.burst) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(msg); } catch (e) { return; } const S = this.S; if (!m || !S) return; const p = S.P.find(x => x.k === a.k); if (!p) return;
    if (m.op === 'time') return ws.send(JSON.stringify({ op: 'time', c: m.c, now }));
    if (m.op === 'hi') { p.on = true; p.left = false; p.name = Names.keep(Names.nice(clean(m.n, 12) || 'Player'), p.name, S.P.filter(x => x !== p).map(x => x.name)); p.a = /^[a-z]{1,12}$/.test(m.a) ? m.a : p.a; return this.push(); }
    if (m.op === 'leave') { ws.serializeAttachment(null); ws.close(4000, 'bye'); return this.gone(a.k, true); }
    if (m.op === 'bot' || m.op === 'unbot') { if (S.phase !== 'lobby') return; if (m.op === 'unbot') S.P = S.P.filter(x => !(x.bot && x.k === m.k)); else { const b = S.P.length < RULES.players && newBot(S.P, m.lv); if (b) S.P.push({ ...b, out: 0 }); } return this.push(); }
    if (m.op === 'start') return S.phase === 'lobby' || S.phase === 'done' ? this.start() : undefined;
    if (m.op === 'again') { if (S.phase !== 'done') return; this.lobby(); return this.push(); }
    if (m.op === 'watch') { if (!S.ask) return; S.ask = false; S.watch = true; S.skip = []; S.due = now + 1500; return this.push(); }
    if (m.op === 'skip') { if (!['run', 'gap'].includes(S.phase) || !this.bots()) return; S.skip = [...new Set([...(S.skip || []), p.k])]; this.enough(); return this.push(); }
    if (S.phase !== 'run' || !p.in || now < S.t0 - 250 || m.lv !== S.lv) return;
    if (m.op === 'm') { // a hop: at most one row at a time
      if (!Number.isFinite(m.x) || !Number.isFinite(m.t) || !Number.isInteger(m.r) || m.r < 1 || m.r > 10 || m.x < -1 || m.x > COLS || Math.abs(m.r - a.r) > 1) return;
      a.r = m.r; ws.serializeAttachment(a); return this.tell({ op: 'm', k: a.k, x: m.x, r: m.r, t: m.t, lv: S.lv }, ws);
    }
    if (m.op === 'x') { a.r = 10; ws.serializeAttachment(a); return this.tell({ op: 'x', k: a.k, lv: S.lv, wet: !!m.wet }, ws); }
    if (m.op === 'goal') {
      if (!Number.isInteger(m.s) || m.s < 0 || m.s >= RULES.squares || a.r !== 1) return; a.r = 10; ws.serializeAttachment(a);
      if (S.sq[m.s]) return ws.send(JSON.stringify({ op: 'no', s: m.s, k: S.sq[m.s] })); return this.got(p, m.s);
    }
  }
  got(p, s) { const S = this.S; S.sq[s] = p.k; p.w++; this.tell({ op: 'got', k: p.k, s, lv: S.lv }); if (Object.keys(S.sq).length >= RULES.squares) this.end(); return this.push(); }
  // the computer players, while a level is on
  run() { clearTimeout(this.timer); if (this.S && this.S.phase === 'run' && this.S.P.some(p => p.in && p.bot)) this.timer = setTimeout(() => this.tick(), 50); }
  tick() {
    const S = this.S; if (!S || S.phase !== 'run') return; const t = (Date.now() - S.t0) / 1000 + 100, mul = mulOf(S.lv); let thought = 0;
    if (t >= 100 && Date.now() < S.due) for (const p of S.P) {
      if (!p.bot || !p.in) continue; const home = STARTS[S.P.indexOf(p) % 8], free = [0, 1, 2, 3, 4].filter(s => !S.sq[s]); let b = this.B[p.k]; if (!b || b.lv !== S.lv) { b = this.B[p.k] = racer(home, t, p.bot - 1); b.lv = S.lv; }
      if (!b.plan && thought) continue; const had = b.plan, m = drive(b, t, mul, p.bot - 1, free, home); if (!had && b.plan) thought = 1; if (!m) continue; // only one of them plans its way at a time
      if (m.op === 'm') this.tell({ op: 'm', k: p.k, x: +m.x.toFixed(3), r: m.r, t: +b.at.toFixed(3), lv: S.lv }); else if (m.op === 'x') this.tell({ op: 'x', k: p.k, lv: S.lv, wet: m.wet });
      else { this.B[p.k] = { ...racer(home, t, p.bot - 1), lv: S.lv }; if (S.sq[m.s]) this.tell({ op: 'x', k: p.k, lv: S.lv, wet: false }); else this.got(p, m.s); if (S.phase !== 'run') return; }
    }
    this.run();
  }
  lobby() { const S = this.S; S.phase = 'lobby'; S.P = S.P.filter(p => p.on); for (const p of S.P) { p.in = false; p.out = 0; p.w = 0; p.lw = 0; } S.sq = {}; S.lv = 0; S.win = ''; S.res = null; S.ask = S.watch = false; S.skip = []; S.due = Date.now() + RULES.empty; }
  async start() { this.lobby(); const S = this.S; if (S.P.length < 2) return this.push(); for (const p of S.P) p.in = true; S.dry = 0; S.duo = S.P.length === 2; this.level(1); return this.push(); }
  level(n) { const S = this.S, now = Date.now(); S.phase = 'run'; S.lv = n; S.sq = {}; S.res = null; S.t0 = now + RULES.ready; S.due = S.t0 + RULES.level; for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) { a.r = 10; ws.serializeAttachment(a); } } this.B = {}; this.run(); }
  end() {
    const S = this.S, r = judge(S.P, S.sq); S.dry = Object.keys(S.sq).length ? 0 : S.dry + 1; let won = '';
    if (S.duo && r.out.length === 1 && S.P.every(p => !p.in || p.on)) { const w = S.P.find(p => p.k === r.left[0]); w.lw++; won = w.k; if (w.lw < 2) { r.left.push(r.out[0]); r.out = []; } }
    for (const p of S.P) if (r.out.includes(p.k)) { p.in = false; p.out = S.lv; }
    S.res = { out: r.out, tie: r.tie, won, sq: S.sq }; S.phase = 'gap'; S.due = Date.now() + RULES.gap;
    if (r.left.length < 2 || S.dry >= 3) this.finish(r.left.length === 1 ? r.left[0] : ''); // three levels in a row without a single square: nobody is playing
    else this.only();
  }
  // only computers left: the people decide whether to keep watching. One who wants to is enough; it ends when everybody has had enough
  bots() { const A = this.S.P.filter(p => p.in); return A.length > 1 && !A.some(human); }
  only() { const S = this.S; if (S.phase === 'gap' && !S.watch && this.bots()) { S.ask = true; S.skip = []; S.due = Date.now() + RULES.empty; } }
  best() { this.finish(this.S.P.filter(p => p.in).sort((a, b) => b.w - a.w)[0].k); }
  enough() { const S = this.S, on = S.P.filter(p => p.on && human(p)); if ((S.phase === 'run' || S.phase === 'gap') && this.bots() && on.length && on.every(p => (S.skip || []).includes(p.k))) this.best(); }
  finish(win) { const S = this.S; S.ask = false; S.phase = 'done'; S.win = win; S.due = Date.now() + RULES.empty; }
  async gone(k, left) {
    const S = this.S; if (!S) return; const p = S.P.find(x => x.k === k); if (!p) return; p.on = false;
    if (left) { p.left = true; if (p.in && (S.phase === 'run' || S.phase === 'gap')) { p.in = false; p.out = S.lv; const act = S.P.filter(x => x.in); if (act.length < 2 || !act.some(human) && !S.P.some(x => x.on && human(x))) { S.res = { out: [k], tie: false, sq: S.sq }; this.finish(act.length ? act.sort((a, b) => b.w - a.w)[0].k : ''); } else this.only(); } else if (S.phase === 'lobby' || S.phase === 'done') S.P = S.P.filter(x => x !== p); }
    this.enough();
    if (!S.P.some(x => x.on && human(x)) && S.phase !== 'run' && S.phase !== 'gap') S.due = Math.min(S.due, Date.now() + (S.P.every(x => x.left || x.bot) ? 0 : RULES.empty));
    return this.push();
  }
  async webSocketClose(ws, code) { const a = ws.deserializeAttachment(); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async webSocketError(ws) { const a = ws.deserializeAttachment(); if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async alarm() {
    const S = this.S; if (!S) return; if (Date.now() < S.due - 20) return this.ctx.storage.setAlarm(S.due);
    if (S.phase === 'run') this.end(); else if (S.phase === 'gap') if (S.ask) this.best(); else this.level(S.lv + 1);
    else if (S.P.some(p => p.on && human(p))) S.due = Date.now() + RULES.empty;
    else { S.phase = 'over'; await this.list(); this.S = null; return this.ctx.storage.deleteAll(); }
    return this.push();
  }
}
  return { Race };
  })();
  M.party = (function () {
// Games for a few people at once, one of these per table: the shared crossword, Sachertorte Stack, Ankeruhr Says, Spot the Difference and Flock Party.
// The table is the referee: it keeps the clock, whose turn it is and who was first. Phones show it and send what their player does.
const { Names } = M.rude;
const { newBot, human, aim, slip, look, rnd } = M.bots;
const { cafe } = M.spies;
const { harbor } = M.harbor;

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
const MAX = 8, EMPTY = 6e5, DAY = 864e5, BURST = 220, num = (x, a, b) => Number.isFinite(x) && x >= a && x <= b;

// ---- taking turns, with two chances each (Stack and Says). A player whose phone is gone runs out of time, twice, and is out
const alive = S => S.P.filter(p => p.in);
function turns(S) { for (const p of S.P) { p.in = p.on; p.hp = 2; p.w = 0; } S.D.solo = alive(S).length === 1; S.D.turn = ''; }
function best(S) { const A = alive(S); S.phase = 'done'; S.D.ask = false; S.win = A.length ? A.sort((a, b) => b.hp - a.hp || b.w - a.w)[0].k : ''; S.due = Date.now() + EMPTY; }
const only = S => S.phase === 'play' && alive(S).length > 1 && !alive(S).some(human);
function enough(S) { const on = S.P.filter(p => p.on && human(p)); if (only(S) && on.length && on.every(p => (S.D.skip || []).includes(p.k))) best(S); } // everybody has seen enough
function pass(S) { // the next player, or the end
  const A = alive(S); if (!A.length || (!S.D.solo && A.length === 1) ) return best(S), false;
  if (!S.D.watch && !A.some(human)) { S.D.ask = true; S.D.skip = []; S.D.n++; S.due = Date.now() + EMPTY; return false; } // only computers left: the people decide whether to keep watching
  const i = S.P.findIndex(p => p.k === S.D.turn); for (let n = 1; n <= S.P.length; n++) { const p = S.P[(i + n + S.P.length) % S.P.length]; if (p.in) { S.D.turn = p.k; break; } } return true;
}
const botTurn = S => { const p = S.P.find(x => x.k === S.D.turn); return p && p.bot || 0; }; // 1 to 3: whose turn it is, is a computer of that level
function hurt(S, k) { const p = S.P.find(x => x.k === k); if (p && p.in && --p.hp <= 0) p.in = false; }

// ---- Sachertorte Stack, in a kitchen 360 wide. The moving layer only depends on the clock, so everybody sees the same
const W = 360, BASE = 200;
function layerX(D, now) { // where the moving layer is: back and forth, a little beyond both edges
  const w = D.L[D.L.length - 1].w, lo = -.4 * w, len = W - .2 * w, v = Math.min(330, 114 + D.L.length * 4.3) / 1000, s = Math.max(0, now - D.t0) * v % (2 * len); const x = lo + (s < len ? s : 2 * len - s); return D.L.length % 2 ? x : W - w - x;
}
function drop(D, x) { // -> what happened
  const top = D.L[D.L.length - 1], w = top.w, dx = x - top.x; if (Math.abs(dx) < 4.4) { D.run++; let nw = w, nx = top.x; if (D.run >= 3 && w < BASE) { nw = Math.min(BASE, w + 8); nx = Math.max(0, top.x - (nw - w) / 2); } D.L.push({ x: nx, w: nw, k: D.turn }); return { r: 'perfect', run: D.run }; }
  D.run = 0; const l = Math.max(x, top.x), r = Math.min(x + w, top.x + w); if (r - l <= 1) return { r: 'miss', x, w };
  D.L.push({ x: l, w: r - l, k: D.turn }); return { r: 'cut', x: x < top.x ? x : top.x + w, w: w - (r - l), left: x < top.x };
}
const stackBot = S => { // a computer waits for the layer to come by and lets go at its best guess. The phones know when, so the layer stops in the right place
  const D = S.D, b = botTurn(S); D.aim = null; if (!b) return; const x = Math.max(-.4 * D.L.at(-1).w, D.L.at(-1).x + aim(b - 1, D.L.length)), from = D.t0 + rnd(500, 1500); let t = from, last = layerX(D, t) - x;
  for (; t < from + 9000; t += 8) { const d = layerX(D, t) - x; if (d === 0 || d * last < 0) break; last = d; } D.aim = { x: layerX(D, t), t }; S.due = t;
};
const stackNext = S => { if (!pass(S)) return; S.D.t0 = Date.now() + 1300; S.D.n++; S.due = S.D.t0 + 12000; stackBot(S); };
const stackDrop = (S, x) => {
  const D = S.D, k = D.turn, o = drop(D, x); D.last = { ...o, k, i: D.L.length - (o.r === 'miss' ? 0 : 1) }; const p = S.P.find(q => q.k === k);
  if (o.r === 'miss') { hurt(S, k); const t = D.L[D.L.length - 1]; if (t.w < 110) { const c = t.x + t.w / 2; t.w = 110; t.x = Math.max(0, Math.min(W - 110, c - 55)); } } else if (p) p.w++; stackNext(S); // after a miss the cake gets a wider top again
};

// ---- Ankeruhr Says
const gap = n => Math.max(280, 660 - n * 28), FIRST = 1400;
const saysShow = (S, more = 0) => { const D = S.D; D.pos = 0; D.noon = D.seq.length > 1 && (D.seq.length - 1) % 5 === 0 && !D.again; D.t0 = Date.now() + FIRST + (D.noon ? 1300 : 0) + more; D.n++; const b = botTurn(S), end = D.t0 + D.seq.length * gap(D.seq.length); D.slip = b ? slip(b - 1, D.seq.length) : -1; S.due = end + (b ? rnd(700, 1300) : 10000); };
const saysMiss = S => { const D = S.D; D.last = { r: 'miss', k: D.turn, want: D.seq[D.pos], n: D.n }; hurt(S, D.turn); D.again = true; if (pass(S)) saysShow(S, 1500); };
const saysTap = (S, p, i, api) => { // -> true when the turn is over
  const D = S.D, now = Date.now(); api.tell({ op: 'tap', k: p.k, i, n: D.n }, true); if (i !== D.seq[D.pos]) { saysMiss(S); return true; }
  if (++D.pos < D.seq.length) { S.due = now + (p.bot ? rnd(330, 520) : 8000); api.save(); return false; }
  p.w++; D.last = { r: 'ok', k: p.k, n: D.n }; D.again = false; D.seq.push(Math.random() * 4 | 0); if (pass(S)) saysShow(S); return true;
};

// ---- Flock Party: everybody flies the same course at the same moment, so all the birds are side by side. Each phone flies its own bird
// and says when it flaps and when it crashes; the table passes the flaps on, keeps the scores and flies the computers' doom.
// The course and the physics are also in party/flap.js (FL): a test compares the two
const FL = { BX: 100, R: 11, V: 150, X0: 420, SP: 210, PW: 62, GROUND: 540, STALE: 3000, MAXT: 9e5 };
const flapPassed = (D, t) => Math.max(0, Math.floor((FL.V * Math.max(0, t - D.t0) / 1000 + FL.BX - FL.R - FL.X0 - FL.PW) / FL.SP) + 1); // gates behind the bird at moment t
const flapDoom = lv => Math.round(rnd(...[[2, 8], [6, 18], [15, 45]][lv])); // the gate a computer will hit
const flapEnd = (S, now) => { // when nobody is flying any more. If only computers are, they fly on until everybody who watches has seen enough
  if (S.P.some(p => p.in && human(p))) return false; const on = S.P.filter(p => p.on && human(p));
  if (S.P.some(p => p.in) && on.length && !on.every(p => (S.D.skip || []).includes(p.k))) return false;
  for (const p of S.P) if (p.in) { p.w = S.D.B[p.k].n; p.t = S.D.B[p.k].t; }
  const P = S.P.slice().sort((a, b) => b.w - a.w || (b.in - a.in) || (b.t || 0) - (a.t || 0)), [a, b] = P;
  S.win = a && (!b || a.w !== b.w || a.in !== b.in || a.t !== b.t) ? a.k : ''; S.phase = 'done'; S.due = now + EMPTY; return true;
};
const flapOut = (S, p, t, w) => { p.in = false; p.t = t; p.w = w; };
const flapNext = (S, now) => { // the next moment the table has to look: a computer's crash, a phone that has gone quiet, or the time limit
  const D = S.D; let due = D.end; for (const p of S.P) if (p.in) due = Math.min(due, p.bot ? D.B[p.k].t : Math.max(D.t0, (D.F[p.k] || [0])[0]) + FL.STALE); S.due = Math.max(due, now + 50);
};

const wrote = (S, k) => Object.values(S.D.C || {}).some(c => c[1] === k); // has letters in the crossword: still theirs after they close it
const GAMES = {
  cafe, harbor, // stay: a game that is under way waits for its players for 3 days. max: seats, if fewer than 8. pending: a computer has to do something
  xw: { // anyone can come and go; the puzzle stays for a month
    keep: true,
    start(S, o) { if (!/^[a-z0-9]{2,40}$/.test(o)) return false; S.D = { id: o, C: {}, pct: 0, solved: 0 }; for (const p of S.P) p.in = true; S.phase = 'play'; S.due = Date.now() + 30 * DAY; },
    msg(S, p, m, api) {
      const D = S.D; if (S.phase !== 'play') return;
      if (m.op === 'c') { // letters: [square, letter or '', 1 for pencil, 1 for shown by the game]
        if (!Array.isArray(m.v) || m.v.length > 300 || !m.v.every(v => Array.isArray(v) && Number.isInteger(v[0]) && v[0] >= 0 && v[0] < 900 && /^[A-Z]?$/.test(v[1]))) return;
        for (const [i, l, pen, shown] of m.v) { if (D.C[i] && D.C[i][3] && !shown) continue; if (l) D.C[i] = [l, p.k, pen ? 1 : 0, shown ? 1 : 0]; else delete D.C[i]; }
        S.due = Date.now() + 30 * DAY; if (num(m.pct, 0, 100)) { const was = Math.floor(D.pct / 10); D.pct = Math.round(m.pct); if (was !== Math.floor(D.pct / 10)) api.list(); }
        api.save(); api.tell({ op: 'c', v: m.v.map(v => [v[0], D.C[v[0]] || null]), k: p.k, q: num(m.q, 0, 1e9) ? m.q : 0 }); return;
      }
      if (m.op === 'cur') return api.tell({ op: 'cur', k: p.k, i: num(m.i, -1, 900) ? m.i : -1, d: m.d ? 1 : 0 }, true);
      if (m.op === 'solved' && !D.solved) { D.solved = Date.now(); D.pct = 100; return true; }
    }
  },
  stack: {
    bots: true, turns: true, next: S => stackNext(S),
    start(S) { turns(S); Object.assign(S.D, { L: [{ x: 80, w: BASE, k: '' }], run: 0, n: 0, last: null }); S.phase = 'play'; pass(S); S.D.t0 = Date.now() + 3500; S.due = S.D.t0 + 12000; stackBot(S); },
    msg(S, p, m) { const D = S.D; if (S.phase !== 'play' || D.ask || m.op !== 'drop' || p.k !== D.turn || m.n !== D.n || Date.now() < D.t0 - 100 || !num(m.x, -W, W)) return; stackDrop(S, m.x); return true; },
    due(S) { if (S.phase === 'play') stackDrop(S, S.D.aim ? S.D.aim.x : layerX(S.D, Date.now())); },
    left(S, k) { if (S.D.turn === k || alive(S).length < 2) stackNext(S); }
  },
  says: {
    bots: true, turns: true, next: S => { S.D.again = true; if (pass(S)) saysShow(S); },
    start(S) { turns(S); Object.assign(S.D, { seq: [Math.random() * 4 | 0], n: 0, last: null, again: false }); S.phase = 'play'; pass(S); saysShow(S, 1500); },
    msg(S, p, m, api) {
      const D = S.D, now = Date.now(); if (S.phase !== 'play' || D.ask || m.op !== 'tap' || p.k !== D.turn || m.n !== D.n || !num(m.i, 0, 3) || now < D.t0 + D.seq.length * gap(D.seq.length) - 350) return;
      return saysTap(S, p, m.i, api);
    },
    due(S, api) { const D = S.D, b = botTurn(S); if (!b) return void saysMiss(S); const i = D.seq[D.pos]; return saysTap(S, S.P.find(p => p.k === D.turn), D.pos === D.slip ? (i + 1 + (Math.random() * 3 | 0)) % 4 : i, api); },
    left(S, k) { if (S.D.turn === k || alive(S).length < 2) { S.D.again = true; if (pass(S)) saysShow(S); } }
  },
  flap: {
    bots: true, enough(S) { if (S.phase === 'play') flapEnd(S, Date.now()); },
    start(S) {
      const now = Date.now(), t0 = now + 3500; for (const p of S.P) { p.in = p.on; p.w = 0; p.t = 0; }
      S.D = { seed: Math.random() * 2 ** 31 | 0, t0, end: t0 + FL.MAXT, F: {}, B: {}, solo: S.P.length === 1 };
      for (const p of S.P) if (p.bot) { const n = flapDoom(p.bot - 1); S.D.B[p.k] = { n, t: t0 + (FL.X0 + n * FL.SP - FL.BX - FL.R) / FL.V * 1000 }; }
      S.phase = 'play'; flapNext(S, now);
    },
    msg(S, p, m, api) {
      const D = S.D, now = Date.now(); if (m.op === 'skip' && S.phase === 'play' && !S.P.some(q => q.in && human(q))) { D.skip = [...new Set([...(D.skip || []), p.k])]; flapEnd(S, now); return true; }
      if (S.phase !== 'play' || !p.in || now < D.t0 - 200) return;
      if (m.op === 'f') { // a flap: [moment, height]. Passed straight on, kept for phones that come back
        if (!num(m.t, Math.max(D.t0 - 50, now - 3000), now + 1500) || !num(m.y, -300, 800)) return; const was = D.F[p.k]; if (was && m.t < was[0]) return;
        D.F[p.k] = [Math.round(m.t), Math.round(m.y * 10) / 10]; api.tell({ op: 'f', k: p.k, t: D.F[p.k][0], y: D.F[p.k][1] }, true); return;
      }
      if (m.op === 'dead') { // crashed at moment t with s gates behind it. Not more than the clock allows
        const t = num(m.t, D.t0, now + 1500) ? Math.min(m.t, now) : now, s = Number.isInteger(m.s) ? Math.max(0, Math.min(m.s, flapPassed(D, t + 400))) : flapPassed(D, t);
        flapOut(S, p, t, s); if (!flapEnd(S, now)) flapNext(S, now); return true;
      }
    },
    due(S, api) {
      const D = S.D, now = Date.now(); let moved = false;
      for (const p of S.P) {
        if (!p.in) continue; if (p.bot) { const b = D.B[p.k]; if (b.t <= now + 20) { flapOut(S, p, b.t, b.n); moved = true; } continue; }
        const last = Math.max(D.t0, (D.F[p.k] || [0])[0]); if (now - last >= FL.STALE - 20) { flapOut(S, p, last + 900, flapPassed(D, last + 900)); moved = true; } // no flaps for 3 seconds: that bird has come down
      }
      if (now >= D.end - 20) { for (const p of S.P) if (p.in && human(p)) flapOut(S, p, now, flapPassed(D, now)); moved = true; }
      const over = flapEnd(S, now); if (!over) flapNext(S, now); if (!moved && !over) { api.save(); return false; }
    },
    left(S, k) { const p = S.P.find(x => x.k === k), now = Date.now(); if (p) { p.t = now; p.w = flapPassed(S.D, now); } if (!flapEnd(S, now)) flapNext(S, now); }
  },
  spot: { // everybody looks at once; the first to tap a difference gets it
    bots: true,
    start(S, o) { const pic = ['new', 'hall', 'nut'].includes(o) ? o : 'new'; for (const p of S.P) { p.in = p.on; p.w = 0; } S.D = { pic, seed: Math.random() * 2 ** 31 | 0, n: pic === 'new' ? 8 : 7, F: {}, H: 0, t0: Date.now() + 3500 }; S.D.end = S.D.t0 + 240000; S.D.B = {}; for (const p of S.P) if (p.bot) S.D.B[p.k] = S.D.t0 + 4000 + look(p.bot - 1, 0); S.phase = 'play'; GAMES.spot.next(S); },
    next(S) { S.due = Math.min(S.D.end, ...Object.values(S.D.B)); },
    msg(S, p, m, api) {
      const D = S.D, now = Date.now(); if (S.phase !== 'play' || now < D.t0 - 200) return;
      if (m.op === 'hint') { if (now < D.H) return; const L = []; for (let i = 0; i < D.n; i++) if (!D.F[i]) L.push(i); D.H = now + 20000; api.save(); return api.tell({ op: 'hint', i: L[Math.random() * L.length | 0], k: p.k, a: Math.random(), next: D.H }); }
      if (m.op !== 'found' || !Number.isInteger(m.i) || m.i < 0 || m.i >= D.n || D.F[m.i]) return;
      p.in = true; D.F[m.i] = p.k; p.w++; if (Object.keys(D.F).length >= D.n) GAMES.spot.end(S); else GAMES.spot.next(S); return true;
    },
    end(S) { const b = Math.max(...S.P.map(p => p.w)), B = S.P.filter(p => p.w === b); S.D.took = Date.now() - S.D.t0; S.phase = 'done'; S.win = b && B.length === 1 ? B[0].k : ''; S.due = Date.now() + EMPTY; },
    due(S) {
      const D = S.D, now = Date.now(), k = Object.keys(D.B).find(k => D.B[k] <= now + 20); if (now >= D.end - 20 || !k) return GAMES.spot.end(S); const p = S.P.find(x => x.k === k); if (!p) { delete D.B[k]; return GAMES.spot.next(S); }
      const L = []; for (let i = 0; i < D.n; i++) if (!D.F[i]) L.push(i); D.F[L[Math.random() * L.length | 0]] = k; p.w++; if (L.length < 2) return GAMES.spot.end(S); D.B[k] = now + look(p.bot - 1, D.n - L.length + 1); GAMES.spot.next(S);
    }
  }
};

class Party extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.kv = ctx.storage.kv; this.S = this.kv.get('S') || null; this.rate = new WeakMap(); }
  free() { const used = this.S.P.map(x => x.c); let c = 0; while (used.includes(c)) c++; return c; } // a color nobody has
  save() { this.kv.put('S', this.S); this.ctx.storage.setAlarm(this.S.due); }
  tell(o, not) { const m = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) if (ws !== not && ws.deserializeAttachment()) try { ws.send(m); } catch (e) {} }
  push() {
    this.save(); const V = GAMES[this.S.g].view; if (!V) this.tell({ op: 's', S: this.S, now: Date.now() });
    else for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) try { ws.send(JSON.stringify({ op: 's', S: V(this.S, a.k), now: Date.now() })); } catch (e) {} } // a game with secrets: everyone gets their own view
    this.call(); return this.list();
  }
  // games that wait for days: tell the ones it's up to, if they have an iPhone and aren't here
  call() {
    const S = this.S, G = GAMES[S.g]; if (!G.stay || S.phase !== 'play') return; const who = G.up(S).filter(k => { const p = S.P.find(x => x.k === k); return p && human(p) && !p.on; }), key = who.join() + ' ' + S.D.n; if (!who.length || S.rung === key) return;
    S.rung = key; this.kv.put('S', S); const g = this.env.GROUP.get(this.env.GROUP.idFromName('main')); for (const k of who) this.ctx.waitUntil(g.nudge(k, S.code, S.g));
  }
  // home screens show tables that wait for players, and crosswords that are being solved
  async list() {
    const S = this.S, G = GAMES[S.g], on = S.P.filter(p => p.on && human(p)), seats = P => P.map(p => [p.k, p.name, p.a, p.on ? 1 : 0]);
    const v = S.phase === 'over' ? null : S.phase === 'lobby' ? on.length ? { g: S.g, phase: 'lobby', seats: seats(on) } : null : G.keep && S.phase === 'play' && !(S.D.solved && !on.length) ? { g: S.g, phase: 'play', id: S.D.id, pct: Math.floor(S.D.pct / 10) * 10, solved: S.D.solved ? 1 : 0, seats: seats(S.P.filter(p => !p.left || wrote(S, p.k))) } : G.stay && S.phase === 'play' ? { g: S.g, phase: 'play', up: G.up(S), seats: seats(S.P.filter(p => p.in)) } : null;
    const key = v && JSON.stringify(v); if (key === this.told) return; this.told = key; await this.env.GROUP.get(this.env.GROUP.idFromName('main')).note('party/' + S.code, v && { ...v, ...(S.f ? { f: 1 } : {}), ...(S.priv ? { priv: 1 } : {}), code: S.code, ts: Date.now() });
  }
  async fetch(req) {
    const k = req.headers.get('x-player'), u = new URL(req.url), code = u.searchParams.get('c'), g = u.searchParams.get('g'), [client, server] = Object.values(new WebSocketPair()), res = () => new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': 'hc' } });
    const no = (c, why) => { server.accept(); server.close(c, why); return res(); };
    if (!this.S && (u.searchParams.get('new') !== '1' || !Object.hasOwn(GAMES, g))) return no(4004, 'gone');
    if (!(await this.env.GROUP.get(this.env.GROUP.idFromName('main')).sits(k, this.S && !this.S.P.some(p => p.k === k) ? this.S.P.filter(human).map(p => p.k) : []))) return no(4004, 'gone'); // locked out, or somebody here has hidden them. Whoever sits here already may finish the game
    if (!this.S && u.searchParams.get('new') !== '1') return no(4004, 'gone'); // closed while we were asking
    if (!this.S) this.S = { code, g, phase: 'lobby', due: Date.now() + EMPTY, P: [], D: {}, win: '', ...(u.searchParams.get('priv') === '1' ? { priv: 1 } : {}) }; // priv: only people with the code hear of it
    if (u.searchParams.get('f') === '1' && !this.S.P.length) this.S.f = 1; // only people who know somebody here see this table on their home page
    const S = this.S; let p = S.P.find(x => x.k === k);
    if (!p) { if (S.P.length >= (S.phase === 'lobby' && GAMES[S.g].max || MAX)) { const i = S.phase !== 'lobby' ? S.P.findIndex(x => x.left) : S.P.some(x => !x.on) ? S.P.findIndex(x => !x.on) : S.P.findLastIndex(x => x.bot); if (i < 0) return no(4005, 'full'); S.P.splice(i, 1); } S.P.push(p = { k, name: 'Player', a: '', c: this.free(), on: false, in: false, w: 0, hp: 0 }); }
    for (const ws of this.ctx.getWebSockets(k)) { ws.serializeAttachment(null); ws.close(4001, 'elsewhere'); }
    this.ctx.acceptWebSocket(server, [k]); server.serializeAttachment({ k }); this.save(); return res();
  }
  async webSocketMessage(ws, msg) {
    const a = ws.deserializeAttachment(), now = Date.now(); if (!a || typeof msg !== 'string' || msg.length > 9000) return;
    const q = this.rate.get(ws) || { n: 0, t: 0 }; if (now - q.t > 10000) { q.t = now; q.n = 0; } this.rate.set(ws, q); if (++q.n > BURST) return ws.close(4008, 'too fast');
    let m; try { m = JSON.parse(msg); } catch (e) { return; } const S = this.S; if (!m || !S) return; const p = S.P.find(x => x.k === a.k), G = GAMES[S.g]; if (!p) return;
    if (m.op === 'time') return ws.send(JSON.stringify({ op: 'time', c: m.c, now }));
    if (m.op === 'hi') { const neu = !p.was && S.phase === 'lobby'; p.was = 1; if (m.v) p.v = 1; /* knows the islands of Harbor & Hearth */ p.on = true; p.left = false; p.name = Names.keep(Names.nice(clean(m.n, 12) || 'Player'), p.name, S.P.filter(x => x !== p).map(x => x.name)); p.a = /^[a-z]{1,12}$/.test(m.a) ? m.a : p.a; if (G.keep && S.phase === 'play') p.in = true;
      if (neu) for (const q of S.P) if (q !== p && human(q) && q.was && !q.on) this.ctx.waitUntil(this.env.GROUP.get(this.env.GROUP.idFromName('main')).nudge(q.k, S.code, S.g, p.name)); // they left the app open for friends
      return this.push(); }
    if (m.op === 'bot' || m.op === 'unbot') { if (S.phase !== 'lobby' || !G.bots) return; if (m.op === 'unbot') S.P = S.P.filter(x => !(x.bot && x.k === m.k)); else { const b = S.P.length < (G.max || MAX) && newBot(S.P, m.lv); if (b) S.P.push({ ...b, c: this.free(), hp: 0 }); } return this.push(); }
    if (m.op === 'color') { if (Number.isInteger(m.c) && m.c >= 0 && m.c < 10 && !S.P.some(x => x !== p && x.c === m.c)) p.c = m.c; return this.push(); }
    if (m.op === 'leave') { ws.serializeAttachment(null); ws.close(4000, 'bye'); return this.gone(a.k, true); }
    if (m.op === 'start') { if (S.phase !== 'lobby') return; S.P = S.P.filter(x => x.on); S.D = {}; S.win = ''; if (G.start(S, String(m.o || '')) === false) return; return this.push(); }
    if (m.op === 'again') { if (S.phase !== 'done' && !(G.keep && S.D.solved)) return; S.P = S.P.filter(x => x.on); for (const x of S.P) { x.in = false; x.w = 0; } S.phase = 'lobby'; S.D = {}; S.win = ''; S.due = now + EMPTY; return this.push(); }
    if (G.turns && m.op === 'watch') { if (!S.D.ask) return; S.D.ask = false; S.D.watch = true; S.D.skip = []; S.D.last = null; G.next(S); return this.push(); }
    if (G.turns && m.op === 'skip') { if (!only(S)) return; S.D.skip = [...new Set([...(S.D.skip || []), p.k])]; enough(S); return this.push(); }
    if (G.msg(S, p, m, this.api(ws)) === true) return this.push();
  }
  api(ws) { return { say: o => ws && ws.send(JSON.stringify(o)), save: () => this.save(), tell: (o, others) => this.tell(o, others && ws), list: () => this.list() }; }
  async gone(k, left) {
    const S = this.S; if (!S) return; const p = S.P.find(x => x.k === k), G = GAMES[S.g]; if (!p) return; p.on = false;
    if (left && G.stay && S.phase === 'play' && p.in) return this.push(); // may come back
    if (left) { p.left = true; if (S.phase === 'play' && !G.keep && p.in) { p.in = false; if (G.left) G.left(S, k); } else if (S.phase !== 'play') S.P = S.P.filter(x => x !== p); }
    if (G.turns) enough(S); else if (G.enough) G.enough(S);
    if (!S.P.some(x => x.on && human(x))) { const none = S.P.every(x => x.left || x.bot); if (S.phase !== 'play') S.due = Math.min(S.due, Date.now() + (none ? 0 : EMPTY)); else if (!G.keep) { if (none) S.due = Date.now(), S.phase = 'done'; } else if (none && !Object.keys(S.D.C).length) S.due = Date.now(); else if (S.D.solved) S.due = Date.now() + DAY; }
    return this.push();
  }
  async webSocketClose(ws, code) { const a = ws.deserializeAttachment(); try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) {} if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async webSocketError(ws) { const a = ws.deserializeAttachment(); if (a) { ws.serializeAttachment(null); await this.gone(a.k, false); } }
  async alarm() {
    const S = this.S; if (!S) return; if (Date.now() < S.due - 20) return this.ctx.storage.setAlarm(S.due); const G = GAMES[S.g];
    if (S.phase === 'play' && !G.keep && (!G.stay || G.pending && G.pending(S))) { if (S.D.ask) best(S); else if (G.due(S, this.api()) === false) return; return this.push(); }
    if (S.P.some(p => p.on && human(p))) { S.due = Date.now() + (S.phase === 'play' ? (G.keep ? 30 : 3) * DAY : EMPTY); return this.save(); }
    S.phase = 'over'; await this.list(); this.S = null; return this.ctx.storage.deleteAll();
  }
}
  return { GAMES, Party };
  })();
  function table(kind, code) {
    var id = kind + '.' + code; if (all[id]) return all[id];
    var kv = read(id), socks = new Set(), timer = null, obj, ctx = {
      storage: { kv: { get: function (k) { return copy(kv[k]); }, put: function (k, v) { kv[k] = copy(v); write(id, kv); }, delete: function (k) { delete kv[k]; write(id, kv); } }, deleteAll: async function () { kv = {}; clearTimeout(timer); write(id, null); delete all[id]; },
        getAlarm: async function () { return null; }, setAlarm: async function (t) { clearTimeout(timer); timer = setTimeout(function () { obj.alarm(); }, Math.max(0, Math.min(2e9, t - Date.now()))); } },
      acceptWebSocket: function (ws, tags) { ws.tags = tags || []; ws.home = socks; socks.add(ws); }, getWebSockets: function (t) { return Array.from(socks).filter(function (w) { return !t || w.tags.indexOf(t) >= 0; }); }, setWebSocketAutoResponse: function () {}, waitUntil: function () {}
    };
    obj = new (kind === 'race' ? M.race.Race : M.party.Party)(ctx, env); return all[id] = obj;
  }
  // games that wait for you: the crossword and Harbor & Hearth
  function waits(S) { var G = S && M.party.GAMES[S.g]; return !!G && S.phase === 'play' && !!(G.stay || G.keep); }
  A.local = {
    // like new WebSocket(...), but to the referee in this phone. g: the game, for a new table
    open: function (kind, me, code, g) {
      var line = { readyState: 0, onopen: null, onmessage: null, onclose: null }, ws = new Sock(line), obj = table(kind, code);
      line.send = function (m) { setTimeout(function () { if (ws.readyState === 1) obj.webSocketMessage(ws, m); }, 0); };
      line.close = function (c) { if (line.readyState > 1) return; line.readyState = 3; setTimeout(function () { if (ws.home) ws.home.delete(ws); if (ws.readyState !== 1) return; ws.readyState = 3; obj.webSocketClose(ws, c || 1000); }, 0); };
      pair = ws; obj.fetch({ url: 'http://local/' + kind + '?c=' + code + (g ? '&new=1&g=' + g : ''), headers: { get: function (h) { return h === 'x-player' ? me : null; } } }).then(function () { if (ws.readyState !== 1) return; line.readyState = 1; if (line.onopen) line.onopen(); }); return line;
    },
    has: function (code) { return !!all['party.' + code]; },
    drop: function (code) { var o = all['party.' + code]; if (!o) return; o.S = null; o.ctx.storage.deleteAll(); note(code, null); },
    // when the app starts: bring back the games that wait, tidy up the rest
    boot: function (f) {
      note = f; var L = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(KEY) === 0) L.push(k.slice(KEY.length)); }
      L.map(function (id) { return [id, read(id).S]; }).sort(function (a, b) { return ((b[1] || {}).due || 0) - ((a[1] || {}).due || 0); }).forEach(function (x, n) {
        if (n > 7 || x[0].indexOf('party.') || !waits(x[1])) return write(x[0], null); var o = table('party', x[0].slice(6)); o.S.P.forEach(function (p) { if (!p.bot) p.on = false; }); if (M.party.GAMES[o.S.g].pending && M.party.GAMES[o.S.g].pending(o.S)) o.save(); o.list();
      });
    }
  };
})();
