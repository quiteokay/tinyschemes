// Café Spies: one-word clues for secret words. 2 or 3 play together, 4 to 8 in two teams. No clock: a game waits for days until somebody comes back.
// The secret words stay here. view() decides what each phone gets to see.
import { Names } from './rude.js';
const WORDS = `Acorn Album Anchor Angel Ankle Apple Apron Arrow Attic Autumn Badge Baker Balloon Bandage Banjo Bark Barn Barrel Basket Bath Battery Beach Bean Beard Bell Bench Berry Bicycle Blanket Blizzard Block Blossom Board Boot Bottle Bowl Branch Brass Bread Brick Bridge Broom Brush Bubble Bucket Bulb Button Cabin Cable Camel Camera Candle Cane Canoe Captain Carpet Carrot Cartoon Castle Ceiling Cellar Chain Chalk Cherry Chest Chicken Chimney Choir Church Circle Circus Clay Cliff Clock Cloud Clown Coach Coast Coat Coconut Comb Comet Compass Concert Cookie Copper Corn Costume Cottage Cotton Couch Cousin Cradle Crane Crayon Cream Cricket Crown Crumb Crystal Curtain Cushion Dance Dawn Desert Desk Diamond Diary Dice Dinner Dish Doctor Donkey Door Dragon Drawer Dream Drill Drum Duck Dust Eagle Earring Easel Echo Elbow Elevator Engine Envelope Eraser Factory Fairy Farmer Feather Fence Ferry Fiddle Finger Fire Flag Flame Flood Floor Flour Flute Foam Forest Fork Fossil Fountain Frame Freckle Freezer Frost Garage Garden Garlic Gate Ghost Giant Ginger Glacier Glass Glove Glue Goat Gold Grape Grass Guitar Hail Hammer Hammock Harbor Harvest Hawk Hedge Helmet Hero Hill Hive Honey Hook Horn Horse Hotel House Iceberg Icicle Igloo Island Ivory Jacket Jar Jelly Jewel Judge Juice Jungle Kettle Key Kick King Kiss Kitchen Kite Kitten Knee Knight Knot Ladder Lake Lamp Lantern Laundry Leaf Leather Lemon Letter Library Lion Lizard Locker Log Lobster Lunch Magnet Mailbox Map Marble Market Mask Mattress Meadow Medal Melon Mermaid Microbe Mirror Mitten Money Monkey Moon Moss Motor Mountain Mouse Mud Muffin Museum Nail Napkin Necklace Needle Nest Net Newspaper Night Noodle Nurse Oak Oar Ocean Olive Onion Orange Orchard Oven Paddle Page Paint Pajamas Palm Pancake Paper Parade Parrot Pastry Path Peach Peanut Pearl Pebble Pencil Pepper Perfume Photo Piano Pickle Picnic Pie Pigeon Pillow Pilot Pine Pipe Pirate Pitcher Pizza Planet Plate Plug Pocket Poem Pond Popcorn Porch Postcard Potato Pottery Powder Present Prince Pumpkin Puppet Puzzle Quilt Rabbit Radio Rain Rainbow Raisin Razor Recipe Ribbon Rice Ring River Robot Rocket Roof Root Rope Rose Rubber Ruler Saddle Sailor Salad Salt Sand Sandal Satin Saw Scarf School Scissors Scooter Seal Seed Shadow Shampoo Shark Shelf Shell Shoulder Shovel Shower Signal Silk Silver Sink Skate Skeleton Sled Sleeve Slipper Smoke Snail Sneeze Snow Soap Sock Soda Soup Spark Spider Spoon Spring Squirrel Stable Stadium Stamp Star Statue Steam Stick Sting Stone Storm Stove Straw Stream String Suitcase Sugar Sunset Swamp Swan Sweater Swing Sword Syrup Table Tail Tailor Tape Teacher Tear Teapot Tent Thread Throne Thunder Ticket Tiger Tire Toast Toe Tomato Tongue Tooth Torch Towel Tower Toy Tractor Trail Train Treasure Tree Triangle Trophy Trumpet Trunk Tulip Tunnel Turkey Turtle Twin Umbrella Uncle Uniform Valley Vase Vault Velvet Vest Village Violin Volcano Wagon Waiter Wallet Walnut Watch Water Wave Wax Wedding Whale Wheel Whistle Wig Willow Wind Window Wing Winter Wizard Wolf Wood Wool Worm Wreath Yarn Yogurt Zebra Zipper Zoo`.split(' ').filter(w => w.length < 9);
const HOME = 'Vienna Waltz Mozart Strudel Tram Opera Danube Palace Indiana Hartford Golf Joker Grandma Sausage Emperor Coffee Schnapps Cake'.split(' '); // two of these in every game
export const LIST = [WORDS, HOME];
const DAY = 864e5, mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const TURNS = { easy: 11, mid: 9, hard: 8 };
const bare = s => s.normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
// what's wrong with a clue, or ''
export function wrong(D, w) {
  if (Names.rude(w)) return 'Please pick another word';
  if (/\s/.test(w)) return 'Just one word, please'; if (!/^[\p{L}'’-]{2,20}$/u.test(w) || bare(w).length < 2) return 'Letters only, please'; const c = bare(w);
  for (let i = 0; i < 25; i++) if (!D.R[i]) { const b = bare(D.W[i]); if (b === c || (c.length > 2 && b.includes(c)) || c.includes(b)) return '“' + D.W[i] + '” is on the table, so that clue isn’t allowed'; } return '';
}
export function sides(S) { const P = S.P.filter(p => p.on || S.phase !== 'lobby'), n = t => P.filter(p => p.t === t).length; for (const p of P) if (p.t !== 0 && p.t !== 1) p.t = n(0) <= n(1) ? 0 : 1; }
const inn = S => S.P.filter(p => p.in), who = (S, k) => S.P.find(p => p.k === k);
export const team = (S, t) => inn(S).filter(p => p.t === t);
const giver = S => S.D.mode === 'co' ? S.D.giver : S.D.G[S.D.team];
export const guessers = S => S.D.mode === 'co' ? inn(S).filter(p => p.k !== S.D.giver) : team(S, S.D.team).filter(p => p.k !== S.D.G[S.D.team]);
export const up = S => S.phase !== 'play' ? [] : S.D.stage === 'clue' ? [giver(S)] : guessers(S).map(p => p.k); // who everybody is waiting for
const touch = S => { S.due = Date.now() + 3 * DAY; S.D.turn = S.D.stage === 'clue' ? giver(S) : ''; };
const over = (S, res) => { S.D.res = res; S.D.pick = {}; S.D.turn = ''; S.phase = 'done'; S.win = ''; S.due = Date.now() + 6e5; };
const open = (S, k) => S.D.K[k].some((x, i) => x === 'c' && !S.D.R[i]); // still has words to give clues for
export const found = (D, t) => Object.values(D.R).filter(r => t === undefined ? r.t === 'c' : r.t === t).length;
function next(S, free) { // the clue is over
  const D = S.D; D.pick = {}; D.clue = null; D.stage = 'clue'; D.n++;
  if (D.mode === 'vs') { D.team = 1 - D.team; return touch(S); }
  if (!free && --D.left <= 0) return over(S, { ok: false, why: 'turns' }); const P = inn(S), i = P.findIndex(p => p.k === D.giver); for (let j = 1; j <= P.length; j++) { const p = P[(i + j) % P.length]; if (open(S, p.k)) { D.giver = p.k; break; } } touch(S);
}
export const cafe = {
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
