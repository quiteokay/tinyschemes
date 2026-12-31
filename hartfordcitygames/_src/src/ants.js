// Your own ant: a color, a background, a hat, a face and something to hold. The app, the shared games and Tram Dash all have this file.
// A player's picture travels as one short word. An animal or a ready drawing is its own name ('fox', 'tinychef', see /img/av-*.webp). An ant somebody made is 'ants' and one letter per part,
// in the order of PARTS: 'antsabcde'. Lower-case letters only and at most 10 of them, because that is what the server lets through.
// So: new parts go at the END of their list (26 at most), and nothing is ever taken out or moved, or people's ants would change. A letter this version doesn't know becomes the first of its list.
// The ant is Satia's drawing: only add things to it, don't redraw it. public/ants.py has the same ant for the cards and waiting rooms.
var Ants = (function () {
  'use strict';
  var K = '#1d1d1f', W = 'stroke="' + K + '" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"', LN = 'stroke-width="28" stroke-linecap="round" stroke-linejoin="round"';
  function p(d, f, x) { return '<path d="' + d + '" fill="' + (f || 'none') + '" ' + (x === undefined ? W : x) + '/>'; }
  function c(x, y, r, f, a) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '" ' + (a || '') + '/>'; }
  function thin(col, w) { return 'stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"'; }
  var HEART = 'M0 34C-58 0 -48 -44 -20 -44Q-4 -44 0 -26Q4 -44 20 -44C48 -44 58 0 0 34Z', STAR = 'M0 -40L12 -14L40 -11L19 8L25 37L0 22L-25 37L-19 8L-40 -11L-12 -14Z';
  function at(x, y, s, b, r) { return '<g transform="translate(' + x + ' ' + y + ')' + (r ? ' rotate(' + r + ')' : '') + (s !== 1 ? ' scale(' + s + ')' : '') + '">' + b + '</g>'; }

  var BODY = [['White', '#fff'], ['Yellow', '#ffd866'], ['Orange', '#ffb37a'], ['Red', '#ff8d83'], ['Pink', '#ffb8d2'], ['Purple', '#cdb6f6'], ['Blue', '#9fd3f8'], ['Green', '#a5e3bd'], ['Lime', '#d5e97a'], ['Brown', '#c79a72'], ['Gray', '#cbd3da'], ['Black', '#41444f']];
  var BACK = [['Yellow', '#ffc93c'], ['Orange', '#f7a35c'], ['Red', '#f2756b'], ['Pink', '#ffb3c7'], ['Purple', '#9d80dc'], ['Dark blue', '#5a74c4'], ['Blue', '#4c9fda'], ['Light blue', '#b4def5'], ['Teal', '#45b3ac'], ['Mint', '#a8dcc0'], ['Green', '#7fc36d'], ['Sand', '#e9c9a0']];

  // ---- hats. [name, in front, top edge, behind]
  function flower(x, y, r, col, mid) { var h = ''; for (var a = 0; a < 360; a += 72) h += '<circle cy="-19" r="15" transform="rotate(' + a + ')"/>'; return at(x, y, 1, '<g fill="' + col + '" stroke="' + K + '" stroke-width="9">' + h + '</g>' + c(0, 0, 13, mid, 'stroke="' + K + '" stroke-width="7"'), r); }
  var HAT = [['No hat', '', 35],
    ['Chef’s hat', p('M104 104L96 44Q40 26 66 -20Q92 -54 132 -36Q160 -78 212 -66Q262 -76 278 -36Q330 -46 342 -4Q346 36 304 46L296 104Q200 72 104 104Z', '#fff') + p('M160 60L156 16M240 60L244 16', '', thin('#d9ceb6', 10)) + p('M104 104Q200 70 296 104L298 76Q200 42 102 76Z', '#f3e7c9'), -70],
    ['Crown', p('M84 112L66 4L132 50L200 -22L268 50L334 4L316 112Q200 74 84 112Z', '#ffc93c') + c(66, 2, 13, '#d62e67', W) + c(200, -24, 13, '#1c63c7', W) + c(334, 2, 13, '#d62e67', W), -44],
    ['Felt hat', p('M112 92L124 6Q160 -22 200 0Q240 -22 276 6L288 92Z', '#5b616b') + p('M114 74Q200 50 286 74L290 104Q200 76 110 104Z', '#d62e67', '') + p('M34 122Q200 48 366 122Q300 140 200 118T34 122Z', '#5b616b'), -20],
    ['Pilot’s cap', p('M58 168Q48 66 200 62Q352 66 342 168Q300 118 200 116T58 168Z', '#8a5a33') + p('M50 118Q200 70 350 118', '', thin('#5b3a20', 22)) + c(140, 104, 44, '#a8dcf5', W) + c(260, 104, 44, '#a8dcf5', W) + p('M118 98q8 -20 26 -20M238 98q8 -20 26 -20', '', thin('#fff', 9)), 35],
    ['Bandana', p('M340 132L400 108L392 150ZM342 142L396 176L364 196Z', '#c8102e') + p('M52 150Q46 60 200 58T348 150Q200 92 52 150Z', '#c8102e') + c(128, 98, 10, '#fff') + c(200, 84, 10, '#fff') + c(272, 98, 10, '#fff'), 35],
    ['Space helmet', p('M96 116Q140 82 190 80', '', thin('#fff', 16) + ' opacity=".95"') + p('M66 158Q70 142 78 134', '', thin('#fff', 16) + ' opacity=".95"') + c(200, 212, 196, 'none', 'stroke="#e8edf4" stroke-width="22"') + c(200, 212, 208, 'none', 'stroke="' + K + '" stroke-width="9"') + p('M92 372Q200 440 308 372L324 418Q200 484 76 418Z', '#e8edf4') + c(160, 424, 11, '#d62e67') + c(200, 430, 11, '#ffc93c') + c(240, 424, 11, '#2fae73'), 0, c(200, 212, 196, '#cfe8fa', 'opacity=".75"')],
    ['Cowboy hat', p('M108 100Q104 -26 152 -30Q178 -32 200 -10Q222 -32 248 -30Q296 -26 292 100Z', '#a9713d') + p('M108 74Q200 44 292 74L292 102Q200 72 108 102Z', '#5b3a20', '') + p('M-6 74Q20 122 100 104Q200 78 300 104Q380 122 406 74Q396 158 300 144Q200 122 100 144Q4 158 -6 74Z', '#a9713d'), -38],
    ['Flower crown', p('M66 128Q200 52 334 128', '', thin('#3f8f4f', 20)) + flower(78, 122, 10, '#ffc93c', '#fff') + flower(138, 86, 40, '#fff', '#ffc93c') + flower(200, 74, 0, '#d62e67', '#ffc93c') + flower(262, 86, 20, '#fff', '#ffc93c') + flower(322, 122, 50, '#ffc93c', '#fff'), 30],
    ['Golf cap', p('M92 112C92 34 150 14 200 14S308 34 308 112Q200 78 92 112Z', '#d62e67') + p('M200 16V92', '', thin('#fff', 9) + ' opacity=".55"') + c(200, 12, 13, '#fff', W) + p('M92 112Q200 72 308 112Q372 116 394 142Q300 128 200 126T86 134Z', '#a3204c'), -8],
    ['Visor', p('M58 130Q200 62 342 130L336 92Q200 28 64 92Z', '#ffc93c') + p('M66 128Q200 74 334 128Q318 176 200 168T66 128Z', '#2fae73', W + ' fill-opacity=".86"'), 35],
    ['Conductor’s cap', p('M70 100Q48 30 120 14Q200 -8 280 14Q352 30 330 100Q200 62 70 100Z', '#2f5594') + p('M72 96Q200 56 328 96L324 132Q200 92 76 132Z', '#c8102e') + p('M88 130Q200 96 312 130Q300 160 200 152T88 130Z', K) + c(200, 52, 20, '#ffc93c', W), 0],
    ['Beret', p('M70 124Q64 30 196 22Q330 24 326 118Q312 96 200 90T70 124Z', '#d62e67') + p('M204 24q2 -26 22 -32', '', thin(K, 14)) + p('M112 86Q150 50 212 46', '', thin('#fff', 10) + ' opacity=".45"'), -12],
    ['Rain hat', p('M96 104Q92 -8 200 -8T304 104Z', '#ffc93c') + p('M200 -4V84M146 6Q128 40 130 92M254 6Q272 40 270 92', '', thin('#d99a16', 9)) + p('M30 146Q70 84 200 84T370 146Q300 118 200 118T30 146Z', '#ffc93c'), -16],
    ['Sun hat', p('M104 112Q100 16 200 16T296 112Z', '#ffe9ab') + p('M108 92Q200 70 292 92', '', 'stroke="#2fae73" stroke-width="18"') + p('M24 146Q60 92 200 92T376 146Q300 120 200 120T24 146Z', '#f2cf73') + at(262, 74, .62, flower(0, 0, 0, '#d62e67', '#ffc93c')), 8],
    ['Sailor’s cap', p('M92 108Q70 20 200 18T308 108Q200 74 92 108Z', '#fff') + p('M80 134Q74 96 92 92Q200 52 308 92Q326 96 320 134Q200 92 80 134Z', '#1d63c4') + p('M200 34V60M186 44H214M182 56Q200 74 218 56', '', thin('#1d63c4', 7)), 10],
    ['Band hat', p('M200 -24C150 -30 152 -76 200 -84C248 -76 250 -30 200 -24Z', '#fff') + p('M112 106L98 -4Q200 -36 302 -4L288 106Q200 74 112 106Z', '#d62e67') + p('M104 30Q200 92 296 30M108 60Q200 122 292 60', '', thin('#ffc93c', 10)) + c(200, 28, 22, '#ffc93c', W) + p('M92 108Q200 66 308 108Q322 128 318 146Q200 98 82 146Q78 128 92 108Z', K), -92],
    ['Woolly hat', p('M84 142Q86 20 200 18T316 142Q200 100 84 142Z', '#1d9c8c') + p('M96 96Q200 52 304 96M118 56Q200 24 282 56', '', thin('#fff', 14)) + p('M66 146Q62 114 80 110Q200 62 320 110Q338 114 334 146Q200 98 66 146Z', '#ffc93c') + c(200, 4, 30, '#fff', W), -30],
    ['Party hat', p('M112 106L200 -84L288 106Q200 74 112 106Z', '#4c9fda') + p('M150 24Q200 50 226 -28M124 80Q220 84 256 38', '', thin('#ffc93c', 16)) + p('M112 106L200 -84L288 106Q200 74 112 106Z', '') + c(200, -84, 26, '#d62e67', W), -110],
    ['Wizard’s hat', p('M104 96Q150 10 178 -84Q236 -110 282 -66Q244 -62 246 -34Q258 40 296 96Q200 66 104 96Z', '#5b3a94') + at(196, 30, .62, p(STAR, '#ffc93c', '')) + c(232, -22, 8, '#ffc93c') + c(156, 62, 7, '#ffc93c') + p('M18 130Q100 74 200 74T382 130Q300 146 200 118T18 130Z', '#5b3a94'), -100],
    ['Top hat', p('M116 96L104 -62Q200 -88 296 -62L284 96Z', '#33363f') + p('M112 52Q200 26 288 52L286 94Q200 70 114 94Z', '#d62e67', '') + p('M128 -34L134 26', '', thin('#fff', 9) + ' opacity=".4"') + p('M48 116Q200 48 352 116Q300 140 200 116T48 116Z', '#33363f'), -84],
    ['Bow', p('M200 62Q120 -10 96 22Q80 60 104 104Q140 116 200 62ZM200 62Q280 -10 304 22Q320 60 296 104Q260 116 200 62Z', '#d62e67') + p('M120 44Q144 50 160 62M280 44Q256 50 240 62', '', thin('#a3204c', 10)) + '<rect x="174" y="36" width="52" height="54" rx="18" fill="#f0447a" ' + W + '/>', 6],
    ['Headphones', p('M44 190Q36 34 200 34T356 190', '', 'stroke="' + K + '" stroke-width="40" stroke-linecap="round"') + p('M44 190Q36 34 200 34T356 190', '', 'stroke="#f0447a" stroke-width="16" stroke-linecap="round"') + '<rect x="6" y="150" width="62" height="118" rx="30" fill="#f0447a" ' + W + '/><rect x="332" y="150" width="62" height="118" rx="30" fill="#f0447a" ' + W + '/>', 12],
    ['Santa hat', p('M88 116Q112 -34 232 -46Q346 -40 366 74Q318 22 284 38Q306 70 312 116Q200 80 88 116Z', '#d6283c') + c(366, 88, 27, '#fff', W) + p('M74 140Q58 108 84 100Q200 62 316 100Q342 108 326 140Q200 100 74 140Z', '#fff'), -58]];

  // ---- faces. L is the color of the lines: white on a black ant
  function eyes(L) { return c(129, 205, 28, L) + c(271, 205, 28, L); }
  function smile(L) { return p('M172 262q28 30 56 0', '', thin(L, 15)); }
  function grin(L) { return p('M160 254q40 62 80 0z', '#d62e67', thin(L, 13)); }
  var FACE = [['Smile', function (L) { return eyes(L) + smile(L); }],
    ['Big grin', function (L) { return eyes(L) + grin(L); }],
    ['Happy', function (L) { return p('M100 212q29 -36 58 0M242 212q29 -36 58 0', '', thin(L, 16)) + grin(L); }],
    ['Wink', function (L) { return c(129, 205, 28, L) + p('M242 212q29 -34 58 0', '', thin(L, 16)) + p('M168 260q36 36 66 -6', '', thin(L, 15)); }],
    ['Sleepy', function (L) { return p('M98 204q31 26 62 0M240 204q31 26 62 0', '', thin(L, 16)) + '<ellipse cx="200" cy="270" rx="15" ry="18" fill="' + L + '"/>'; }],
    ['Surprised', function (L, D) { var w = D ? K : '#fff'; return c(129, 200, 36, L) + c(271, 200, 36, L) + c(118, 188, 12, w) + c(260, 188, 12, w) + '<ellipse cx="200" cy="278" rx="21" ry="26" fill="#d62e67" ' + thin(L, 12) + '/>'; }],
    ['Tongue out', function (L) { return eyes(L) + p('M186 268V292Q204 316 222 292V268Z', '#ff7fa3', thin(L, 11)) + p('M162 260q38 26 76 0', '', thin(L, 15)); }],
    ['Starry-eyed', function (L) { return at(129, 204, 1.12, p(STAR, '#ffc93c', thin(L, 9))) + at(271, 204, 1.12, p(STAR, '#ffc93c', thin(L, 9))) + grin(L); }],
    ['In love', function (L) { return at(129, 210, .98, p(HEART, '#d62e67', thin(L, 9))) + at(271, 210, .98, p(HEART, '#d62e67', thin(L, 9))) + smile(L); }],
    ['Glasses', function (L) { return smile(L) + '<g fill="#fff" fill-opacity=".25" stroke="' + (L === K ? '#1c63c7' : '#ffc93c') + '" stroke-width="16"><circle cx="129" cy="205" r="53"/><circle cx="271" cy="205" r="53"/><path d="M182 200Q200 186 218 200" fill="none"/></g>' + c(129, 205, 24, L) + c(271, 205, 24, L); }],
    ['Sunglasses', function (L) { return smile(L) + p('M74 178H182Q184 236 132 238Q82 238 74 178ZM218 178H326Q318 238 268 238Q216 236 218 178Z', K, L === K ? '' : thin('#fff', 9)) + p('M180 188Q200 178 220 188', '', thin(L, 13)) + p('M94 194L122 194M238 194L266 194', '', thin('#fff', 9) + ' opacity=".8"'); }],
    ['Eye patch', function (L) { return c(129, 205, 28, L) + p('M168 260q36 36 66 -6', '', thin(L, 15)) + p('M60 150L236 192M306 180L346 160', '', thin(L, 13)) + p('M226 180Q272 158 318 180Q316 246 272 248Q228 246 226 180Z', K, L === K ? '' : thin(L, 9)); }],
    ['Mustache', function (L) { return eyes(L) + p('M200 258Q176 232 150 250Q132 268 104 256Q122 298 160 290Q188 286 200 270Q212 286 240 290Q278 298 296 256Q268 268 250 250Q224 232 200 258Z', L === K ? '#6b3f1f' : '#e8c48a', thin(K, 8)); }],
    ['Monocle', function (L) { return c(271, 205, 50, '#fff', 'fill-opacity=".3" stroke="#e0a100" stroke-width="14"') + eyes(L) + p('M312 236Q334 290 318 330', '', thin('#e0a100', 8)) + p('M96 158L160 168', '', thin(L, 15)) + p('M158 266Q214 294 240 248', '', thin(L, 15)); }],
    ['Grumpy', function (L) { return eyes(L) + p('M88 160L166 184M312 160L234 184', '', thin(L, 18)) + p('M170 282q30 -30 60 0', '', thin(L, 15)); }],
    ['Lashes', function (L) { return eyes(L) + smile(L) + p('M106 186L84 174M100 206L74 204M294 186L316 174M300 206L326 204', '', thin(L, 11)); }]];

  // ---- something to hold: drawn around the hand at 0,0
  function stick(d, col, w) { return p(d, '', thin(K, w + 14)) + p(d, '', thin(col, w)); }
  var HOLD = [['Nothing', ''],
    ['Flower', stick('M0 60Q-8 0 2 -50', '#3f8f4f', 10) + at(4, -84, 1.7, flower(0, 0, 0, '#d62e67', '#ffc93c'))],
    ['Balloon', p('M0 40Q-14 -10 4 -52', '', thin(K, 7)) + p('M4 -46L-10 -30H18Z', '#f0447a') + '<ellipse cx="4" cy="-108" rx="54" ry="64" fill="#f0447a" ' + W + '/>' + p('M-22 -128Q-16 -148 2 -150', '', thin('#fff', 11) + ' opacity=".8"')],
    ['Ice cream', p('M-36 -34L0 62L36 -34Z', '#e0a25a') + p('M-20 -20L12 26M18 -20L-12 26', '', thin('#b87a36', 7)) + p('M-48 -32Q-60 -72 -28 -80Q-22 -124 10 -118Q38 -116 36 -80Q62 -66 48 -32Q24 -18 0 -30Q-24 -18 -48 -32Z', '#ffb8d2') + c(6, -124, 15, '#d62e67', W)],
    ['Magnifying glass', stick('M0 58L0 -20', '#d62e67', 20) + c(0, -76, 56, '#dff1fb', 'stroke="' + K + '" stroke-width="18"') + p('M-28 -86Q-22 -106 -2 -110', '', thin('#fff', 12))],
    ['Paintbrush', stick('M-6 66L4 -44', '#ffc93c', 16) + p('M-18 -42L24 -40L22 -72H-14Z', '#cbd3da') + p('M-20 -72Q-34 -112 14 -146Q44 -104 28 -72Z', '#4c9fda')],
    ['Cards', at(-20, -44, 1, '<rect x="-34" y="-52" width="72" height="104" rx="13" fill="#fff" ' + W + '/>' + at(0, 0, .55, p(HEART, '#d62e67', '')), -20) + at(26, -44, 1, '<rect x="-34" y="-52" width="72" height="104" rx="13" fill="#fff" ' + W + '/>' + at(2, 0, .7, p('M0 -44Q-12 -14 -44 0Q-48 34 -10 26L-16 44H16L10 26Q48 34 44 0Q12 -14 0 -44Z', K, '')), 12)],
    ['Flag', stick('M-24 66V-122', '#a9713d', 11) + p('M-18 -122L66 -88L-18 -52Z', '#d62e67')],
    ['Magic wand', stick('M-10 64L4 -36', '#5b3a94', 14) + at(8, -82, 1.45, p(STAR, '#ffc93c', 'stroke="' + K + '" stroke-width="11" stroke-linejoin="round"'))],
    ['Heart', at(4, -46, 1.35, p(HEART, '#d62e67', 'stroke="' + K + '" stroke-width="12" stroke-linejoin="round"')) + p('M-30 -78Q-26 -90 -14 -92', '', thin('#fff', 10) + ' opacity=".8"')],
    ['Coffee', p('M38 -50Q74 -52 70 -22Q66 6 34 2', '', 'stroke="' + K + '" stroke-width="16"') + p('M-46 -66H42L36 14Q-2 34 -40 14Z', '#fff') + p('M-42 -36H39L37 -10H-40Z', '#1d9c8c', '') + p('M-18 -92q-12 -16 0 -30t0 -28M16 -92q-12 -16 0 -30t0 -28', '', thin('#fff', 10))],
    ['Cake', p('M-56 -40L48 -66V10L-56 20Z', '#ffe2a8') + p('M-56 -10L48 -28', '', thin('#d62e67', 13)) + p('M-56 -40Q-20 -92 48 -66L48 -46L-56 -22Z', '#ffb8d2') + c(4, -92, 17, '#d62e67', W)],
    ['Leaf', stick('M0 62Q-2 20 4 -20', '#3f8f4f', 9) + p('M4 -14Q-60 -44 -38 -118Q-10 -146 34 -156Q76 -92 58 -46Q40 -12 4 -14Z', '#6cc05a') + p('M6 -24Q10 -70 24 -118M10 -62L-16 -82M14 -80L40 -92', '', thin('#3f8f4f', 9))],
    ['Pencil', at(0, -30, 1, p('M-22 -92H22V56L0 92L-22 56Z', '#ffc93c') + p('M-22 -92H22V-64H-22Z', '#ff9db5') + p('M-9 72H9L0 88Z', K, ''), 16)],
    ['Lemonade', stick('M10 -40L34 -128', '#d62e67', 9) + p('M-42 -70H44L34 40Q0 52 -32 40Z', '#ffe55c') + p('M-42 -70H44L41 -44H-39Z', '#fffbe0', '') + p('M-42 -70H44L34 40Q0 52 -32 40Z', '') + c(-42, -72, 25, '#ffd21f', W) + p('M-42 -86V-58M-56 -72H-28', '', thin('#fff', 6))],
    ['Book', at(4, -44, 1, p('M0 -34Q-30 -58 -66 -44V42Q-30 30 0 52Q30 30 66 42V-44Q30 -58 0 -34Z', '#1c63c7') + p('M0 -26Q-26 -44 -52 -36V26Q-24 18 0 36Q24 18 52 26V-36Q26 -44 0 -26Z', '#fff', '') + p('M0 -26V34', '', thin(K, 9)) + p('M-38 -14Q-26 -16 -16 -9M-38 6Q-26 4 -16 11M38 -14Q26 -16 16 -9M38 6Q26 4 16 11', '', thin('#9aa6ae', 6)))]];

  var PARTS = [BODY, BACK, HAT, FACE, HOLD], KEY = /^ants([a-z]{5})$/, memo = {};
  // ready to pick, and to go on from
  var READY = [['Classic', 'ahaaa'], ['Chef', 'bbbcl'], ['Royal', 'fjcaa'], ['Spy', 'kldke'], ['Pilot', 'ahebh'], ['Pirate', 'cgfla'], ['Astronaut', 'afgfa'], ['Cowboy', 'jkhma'], ['Flowers', 'ejipb'], ['Painter', 'gamgf'], ['Wizard', 'fithi'], ['Party ant', 'hcsbc'], ['Bookworm', 'ieajp'], ['Sleepyhead', 'lbrek'], ['Sailor', 'gdpda'], ['Sweetheart', 'ddvij']].map(function (r) { return [r[0], 'ants' + r[1]]; });
  // the drawings people could pick before, taken apart, so the builder goes on from what they have
  var OLD = { tinychef: 'abbaa', tinyroyal: 'aecaa', tinyspy: 'aldka', tinypilot: 'aceaa', tinypirate: 'agfla', tinyastro: 'afgaa', tinycowboy: 'akhaa', tinyflower: 'adiaa' };

  function is(a) { return KEY.test(a); }
  function parts(a) { var m = KEY.exec(a), s = m ? m[1] : Object.prototype.hasOwnProperty.call(OLD, a) ? OLD[a] : READY[0][1].slice(4); return PARTS.map(function (P, i) { var n = s.charCodeAt(i) - 97; return n < P.length ? n : 0; }); }
  function key(q) { return 'ants' + q.map(function (n) { return String.fromCharCode(97 + n); }).join(''); }
  function svg(a) {
    var q = parts(a), hat = HAT[q[2]], dark = q[0] === 11, L = dark ? '#fff' : K, hold = HOLD[q[4]][1], limb = 'fill="none" stroke="' + K + '" ' + LN;
    // everything fits in the circle the picture is cut to, and the face stays about as big whatever the hat
    var top = hat[2], h = 408 - top, s = Math.min(hold ? .63 : .68, 318 / h), x = 200 - 200 * s - (hold ? 26 : 0), y = 203 - (top + h / 2) * s + (top < 0 ? 0 : 4);
    if (q[2] === 6) { s = hold ? .58 : .62; x = 200 - 200 * s - (hold ? 22 : 0); y = 200 - 215 * s; }
    var b = (hat[3] || '') + (hold ? '<path d="M330 292L404 292L414 226" ' + limb + '/>' : '') +
      '<path d="M14 78Q72 68 115 35L150 82M386 78Q328 68 285 35L250 82M116 342L86 375L129 405M284 342L314 375L271 405" ' + limb + '/><path d="M200 92C293 92 357 106 357 190C357 288 282 362 200 362C118 362 43 288 43 190C43 106 107 92 200 92Z" fill="' + BODY[q[0]][1] + '" stroke="' + K + '" stroke-width="28"/>' +
      '<g fill="' + (dark ? '#e0708f' : q[0] > 1 && q[0] < 6 ? '#f2648b' : '#ff9db5') + '"><ellipse cx="106" cy="252" rx="22" ry="14"/><ellipse cx="294" cy="252" rx="22" ry="14"/></g>' + FACE[q[3]][1](L, dark) + hat[1] + (hold ? at(416, 206, 1.12, hold, 6) : '');
    return '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 400 400"><rect width="400" height="400" fill="' + BACK[q[1]][1] + '"/><g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + s.toFixed(3) + ')">' + b + '</g></svg>';
  }
  // the address of the picture: the drawing itself, so nothing has to be loaded. Safe inside src="…"
  function url(a) { return memo[a] = memo[a] || 'data:image/svg+xml,' + svg(a).replace(/"/g, "'").replace(/[#<>%]/g, encodeURIComponent); }
  // the games' canvases draw a face many times a second: a finished picture is lighter work for the phone than a drawing. im is swapped once it is ready
  function image(a, done) { var i = new Image(); i.onload = function () { try { var v = document.createElement('canvas'); v.width = v.height = 192; v.getContext('2d').drawImage(i, 0, 0, 192, 192); var o = new Image(); o.onload = function () { done(o); }; o.src = v.toDataURL('image/png'); } catch (e) {} }; i.src = url(a); return i; }
  function some() {
    var r = function (n) { return Math.random() * n | 0; }, q; // not the same color in front and behind, and not always all of it
    do q = [r(BODY.length), r(BACK.length), r(8) ? 1 + r(HAT.length - 1) : 0, r(FACE.length), r(5) < 3 ? 1 + r(HOLD.length - 1) : 0]; while (BODY[q[0]][0] === BACK[q[1]][0] || BODY[q[0]][0] === 'Blue' && q[1] === 7 || BODY[q[0]][0] === 'Green' && q[1] === 9);
    return key(q);
  }
  // the computer players of the public app. Their keys at a table are still the animals they were until v0.64, so older games go on. Each has its own body color, so no two look alike. New names also go into NAMES in i18n.js and lang/
  var BOTS = { dog: ['Pepper', 'dhbgl'], cat: ['Diva', 'eeoka'], bear: ['Grumps', 'fbrok'], rabbit: ['Zippy', 'igeba'], raccoon: ['Bandit', 'jlfba'], owl: ['Prof', 'kaunp'], fox: ['Rusty', 'cilch'], moose: ['Lucky', 'bkkdg'], penguin: ['Frosty', 'ahwfd'], panda: ['Domino', 'ljqac'], koala: ['Drizzle', 'glnem'], frog: ['Hopper', 'hdjgo'] };
  // its picture. L: the pictures of the people at the table. Should one have made the very same ant, the computer takes another background
  function bot(k, L) { if (!BOTS.hasOwnProperty(k)) return ''; var a = 'ants' + BOTS[k][1], q; while (L && L.indexOf(a) >= 0) { q = parts(a); q[1] = (q[1] + 1) % BACK.length; a = key(q); } return a; }
  var SERVER = { gma: 'Tiny', gpa: 'Schemer' }; // no quotes around these keys: public/build.py would change them
  // the players of a party game as the server sends them: the computers get their ants and names
  function cast(P) {
    var H = P.filter(function (p) { return !p.bot; }), L = H.map(function (p) { return p.a; });
    P.forEach(function (p) { if (!p.bot) return; var n = SERVER.hasOwnProperty(p.a) ? SERVER[p.a] : BOTS.hasOwnProperty(p.a) ? BOTS[p.a][0] : ''; if (!n) return; p.name = H.some(function (h) { return h.name === n; }) ? n + ' 2' : n; p.a = bot(p.a, L) || p.a; });
  }
  return { BOTS: BOTS, bot: bot, cast: cast, is: is, parts: parts, key: key, svg: svg, url: url, image: image, some: some, PARTS: PARTS, READY: READY };
})();
