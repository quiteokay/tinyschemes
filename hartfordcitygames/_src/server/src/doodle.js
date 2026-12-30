// Doodle Post: everybody draws a secret word at the same time, then guesses the others' drawings whenever they come by. No clock:
// a round waits until every drawing is posted and everybody has had their guesses, so it works live or across time zones over days.
// The secret words stay here. view() decides what each phone is told: your own word, and the others' only once you're done guessing it.
export const WORDS = `Acorn Airplane Alligator Anchor Ant Apple Arrow Avocado Axe Backpack Balloon Banana Bandage Barn Basket Bat Bathtub Beach Bear Beard Bed Bee Bell Bench Bicycle Bird Blanket Boat Bone Book Boot Bottle Bow Bowl Box Bread Bridge Broom Brush Bubble Bucket Bus Butterfly Cactus Cake Camel Camera Candle Candy Cannon Car Carrot Castle Cat Caterpillar Chair Cheese Cherry Chicken Chimney Cloud Clock Clown Coat Coconut Comb Cookie Corn Cow Crab Crayon Crown Cupcake Deer Desk Diamond Dice Dinosaur Doctor Dog Dolphin Donkey Donut Door Dragon Drum Duck Eagle Ear Egg Elephant Envelope Eye Fan Feather Fence Fire Fish Flag Flower Fork Fox Frog Ghost Gift Giraffe Glasses Glove Goat Grapes Guitar Hammer Hand Hat Heart Hedgehog Helicopter Helmet Hippo Honey Horse House Iceberg Igloo Island Jacket Jellyfish Kangaroo Kettle Key King Kite Kitten Knife Ladder Ladybug Lamp Leaf Lemon Lighthouse Lion Lips Lizard Lobster Lock Map Mermaid Microphone Mitten Monkey Moon Mountain Mouse Mushroom Nest Nose Octopus Onion Orange Owl Paintbrush Palm Pancake Panda Parachute Parrot Peanut Pear Pencil Penguin Piano Pig Pillow Pineapple Pirate Pizza Planet Popcorn Potato Pumpkin Puppet Queen Rabbit Rain Rainbow Robot Rocket Rose Sailboat Sandwich Saw Scarf Scissors Shark Sheep Shell Ship Shoe Shovel Skateboard Skeleton Skunk Sled Snail Snake Snowman Sock Spider Spoon Squirrel Star Strawberry Submarine Sun Sunflower Swan Swing Sword Table Teapot Teddy Telephone Tent Tiger Toaster Tomato Toothbrush Tractor Train Treasure Tree Truck Trumpet Turtle Umbrella Unicorn Vase Violin Volcano Wagon Waterfall Watermelon Whale Wheel Window Witch Wizard Worm Zebra Zipper`.split(' ');
import { Names } from './rude.js';
const DAY = 864e5, TRIES = 3, ROUNDS = { 1: 1, 2: 2, 3: 3 }, INK = 24000, STROKES = 400;
export { TRIES, INK };
const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bare = s => String(s || '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
const forms = s => s.length < 4 ? [s] : [s, ...(/[^S]S$/.test(s) ? [s.slice(0, -1)] : []), ...(/ES$/.test(s) ? [s.slice(0, -2)] : [])]; // cats, boxes, roses: the same as cat, box, rose
function near(a, b) { // at most one letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i === a.length && i === b.length) return true;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}
// is the guess the word? Forgiving: any case, a plural, one typo in a long word, or the word somewhere in a few words ("a big castle")
export function right(word, guess) {
  const w = bare(word); return String(guess || '').split(/[\s,.!?]+/).concat([guess]).some(g => { g = bare(g); if (!g) return false; if (forms(g).some(x => forms(w).includes(x))) return true; return w.length >= 5 && near(g, w); });
}
// a stroke: color 0-9 (9 is the eraser), size 0-3, then points as 4 characters each (x and y, 0 to 1023 in two base-64 digits)
export const STROKE = /^[0-9][0-3](?:[A-Za-z0-9_-]{4}){1,400}$/;
const inn = S => S.P.filter(p => p.in), who = (S, k) => S.P.find(p => p.k === k);
const art = (S, k) => S.D.A[k];
// has guesser g finished with drawing k: got it, gave up or out of tries
export const fin = (a, g) => { const x = a.G[g]; return !!x && (x.ok > 0 || x.up || x.t.length >= TRIES); };
// who everybody is waiting for: whoever hasn't posted their drawing, and whoever has guessing left to do
export const up = S => S.phase !== 'play' ? [] : inn(S).filter(p => { const a = art(S, p.k); if (a && !a.done) return true; return Object.keys(S.D.A).some(k => k !== p.k && S.D.A[k].L.length && !fin(S.D.A[k], p.k)); }).map(p => p.k);
const touch = S => { S.due = Date.now() + 3 * DAY; S.D.turn = ''; };
function deal(S) { // a new round: three words to choose from for everybody
  const D = S.D, used = new Set(S.used || []); let L = mix(WORDS.filter(w => !used.has(w))); if (L.length < inn(S).length * 3) L = mix(WORDS); D.A = {};
  inn(S).forEach((p, i) => { D.A[p.k] = { ch: L.slice(i * 3, i * 3 + 3), w: '', L: [], ink: 0, done: false, at: 0, G: {} }; }); S.used = [...(S.used || []), ...L.slice(0, inn(S).length * 3)].slice(-150); D.n++;
}
const pts = t => [0, 3, 2, 1][t] || 0;
function score(S) { for (const p of S.P) p.w = 0; for (const R of [...S.D.past, S.D.A]) for (const k in R) { const a = R[k]; for (const g in a.G) if (a.G[g].ok) { const q = who(S, g), d = who(S, k); if (q) q.w += pts(a.G[g].ok); if (d) d.w += 1; } } }
function check(S) { // is the round over? Then the next one, or the end
  const D = S.D; for (const k in D.A) { const a = D.A[k]; if (!a.done && a.L.length && inn(S).filter(p => p.k !== k).every(p => fin(a, p.k))) a.done = true; } // all of them have it: nothing more to draw
  score(S); if (up(S).length) return touch(S);
  D.past.push(Object.fromEntries(Object.entries(D.A).filter(([, a]) => a.done && a.L.length).map(([k, a]) => [k, { w: a.w, L: a.L, G: a.G }]))); D.rd++;
  if (D.rd > D.of) { D.A = {}; const b = Math.max(...S.P.map(p => p.w)), B = S.P.filter(p => p.in && p.w === b); S.phase = 'done'; S.win = b > 0 && B.length === 1 ? B[0].k : ''; S.due = Date.now() + 2 * DAY; D.turn = ''; return; } // two days, so everybody far away can still see how it ended
  deal(S); touch(S);
}
function guess(S, p, k, w) { // -> 'ok', 'no', or undefined if it doesn't count
  const a = art(S, k); if (!a || k === p.k || !a.w || !a.L.length || fin(a, p.k)) return; const g = String(w || '').trim().slice(0, 30); if (!bare(g)) return;
  const x = a.G[p.k] ||= { t: [], ok: 0, up: false }; if (right(a.w, g)) { x.ok = x.t.length + 1; return 'ok'; } if (x.t.some(t => bare(t) === bare(g))) return; x.t.push(g); return 'no';
}
export const doodle = {
  stay: true, min: 2,
  start(S, o) {
    if (S.P.length < 2) return false; for (const p of S.P) { p.in = true; p.w = 0; } S.D = { of: ROUNDS[o] || 2, rd: 1, n: 0, A: {}, past: [], last: null, turn: '' }; deal(S); S.phase = 'play'; touch(S);
  },
  // what player k may see: the words they chose from and drew, and someone else's word once they've finished guessing it. After the game, everything
  view(S, k) {
    const { used, ...T } = S; if (S.phase !== 'play') return S.phase === 'done' ? T : S; const D = S.D, A = {};
    for (const q in D.A) { const a = D.A[q], mine = q === k, open = mine || fin(a, k); A[q] = { ...a, ch: mine ? a.ch : [], w: open ? a.w : '', n: a.w.length, G: Object.fromEntries(Object.entries(a.G).map(([g, x]) => [g, { t: x.t, ok: x.ok, up: x.up }])) }; }
    return { ...T, D: { ...D, A, past: D.past.map(R => Object.fromEntries(Object.entries(R).map(([q, a]) => [q, { w: a.w, G: a.G, L: [] }]))) } }; // earlier rounds without their drawings, to keep it small; they all come back at the end
  },
  up,
  msg(S, p, m, api) {
    const D = S.D; if (S.phase !== 'play' || !p.in) return; const a = art(S, p.k);
    if (m.op === 'pick') { if (!a || a.done || a.L.length || !Number.isInteger(m.i) || !a.ch[m.i]) return; a.w = a.ch[m.i]; touch(S); return true; }
    if (m.op === 'ink') { // a stroke, passed straight on so everybody can watch it being drawn
      if (!a || a.done || !a.w || typeof m.s !== 'string' || !STROKE.test(m.s) || a.ink + m.s.length > INK || a.L.length >= STROKES) return api.say({ op: 'full' });
      a.L.push(m.s); a.ink += m.s.length; touch(S); api.save(); api.tell({ op: 'ink', k: p.k, s: m.s, i: a.L.length - 1 }, true); return;
    }
    if (m.op === 'undo' || m.op === 'clear') { if (!a || a.done || !a.L.length) return; if (m.op === 'undo') a.ink -= a.L.pop().length; else { a.L = []; a.ink = 0; } return true; }
    if (m.op === 'post') { if (!a || a.done || !a.L.length) return; a.done = true; a.at = Date.now(); check(S); return true; }
    // everybody sees the wrong guesses, so none that are rude
    if (m.op === 'guess') { if (Names.rude(String(m.w || '').trim())) return api.say({ op: 'bad', t: 'Please pick another word' }); const r = guess(S, p, m.k, m.w); if (!r) return; D.last = { k: p.k, of: m.k, r, n: ++D.n }; if (r === 'ok' || fin(art(S, m.k), p.k)) check(S); else touch(S); return true; }
    if (m.op === 'pass') { const b = art(S, m.k); if (!b || m.k === p.k || !b.w || !b.L.length || fin(b, p.k)) return; (b.G[p.k] ||= { t: [], ok: 0, up: false }).up = true; D.last = { k: p.k, of: m.k, r: 'up', n: ++D.n }; check(S); return true; }
    // everybody the round waits for is away: go on without them. Their drawing is left out if it isn't posted, and their guesses are over
    if (m.op === 'skip') {
      const U = up(S); if (!U.length || U.includes(p.k) || U.some(k => who(S, k).on)) return;
      for (const k of U) { const b = art(S, k); if (b && !b.done) { if (b.L.length && b.w) b.done = true; else delete D.A[k]; } for (const q in D.A) if (q !== k && !fin(D.A[q], k) && D.A[q].w) (D.A[q].G[k] ||= { t: [], ok: 0, up: false }).up = true; }
      check(S); return true;
    }
  }
};
