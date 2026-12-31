// The ants on the jacks, queens and kings of the public app, in the color of their suit, and the ant on the lobby's button.
// Run by hand after a change: cd public; node court.js (needs @napi-rs/canvas). Makes ../../img/av-{jack,queen,king}{a,b,c,d}.webp and av-lucky.webp from src/ants.js
const fs = require('fs'), { createCanvas, loadImage } = require('@napi-rs/canvas'), Ants = (0, eval)('(function(){' + fs.readFileSync(__dirname + '/../src/ants.js', 'utf8') + ';return Ants})()');
const SUIT = { a: 'l', b: 'd', c: 'e', d: 'g' }, L = { lucky: Ants.bot('moose') }; // spades black, hearts red, diamonds pink, clubs blue
for (const s in SUIT) { L['jack' + s] = 'ants' + SUIT[s] + 'hmam'; L['queen' + s] = 'ants' + SUIT[s] + 'aipb'; L['king' + s] = 'ants' + SUIT[s] + 'lcma'; }
(async () => { for (const n in L) { const c = createCanvas(256, 256); c.getContext('2d').drawImage(await loadImage(Buffer.from(Ants.svg(L[n]).replace(/(width|height)="256"/g, '$1="1024"'))), 0, 0, 256, 256); fs.writeFileSync(__dirname + '/../../img/av-' + n + '.webp', await c.encode('webp', 90)); } })();
