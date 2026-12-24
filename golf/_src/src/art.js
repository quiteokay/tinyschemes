// All artwork is drawn here as SVG, then rendered to small images by render.py
const OUT = '#3b2a2a';
function curls(list, fill, st) { return list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${st ? `stroke="${st}" stroke-width="2.4"` : ''}/>`).join(''); }
function mouth(o) {
  const y = o.my || 126;
  return `<path d="M79 ${y - 4} Q100 ${y + 2} 121 ${y - 4} Q117 ${y + 15} 100 ${y + 16} Q83 ${y + 15} 79 ${y - 4}Z" fill="#8d2f35" stroke="${o.lip || '#b9565a'}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M81 ${y - 2.6} Q100 ${y + 3} 119 ${y - 2.6} Q116 ${y + 7} 100 ${y + 8} Q84 ${y + 7} 81 ${y - 2.6}Z" fill="#fff"/>`;
}
function eyes(o) {
  if (o.shades) return `<g><path d="M55 86 H96 Q97 108 78 110 Q56 109 55 86Z" fill="#20242c"/><path d="M104 86 H145 Q144 109 122 110 Q103 108 104 86Z" fill="#20242c"/><path d="M94 90 Q100 86 106 90" fill="none" stroke="#20242c" stroke-width="4"/><path d="M50 88 L57 90 M150 88 L143 90" stroke="#20242c" stroke-width="4"/><path d="M62 91 L74 91 L66 103Z M111 91 L123 91 L115 103Z" fill="#fff" opacity=".28"/></g>`;
  const e = o.eye || '#5b3b23';
  return [78, 122].map(x => `<ellipse cx="${x}" cy="97" rx="8.2" ry="8.8" fill="#fff"/><circle cx="${x}" cy="97.5" r="5.9" fill="${e}"/><circle cx="${x}" cy="97.5" r="3.2" fill="#1d1512"/><circle cx="${x + 2}" cy="95" r="1.9" fill="#fff"/><path d="M${x - 10} 95 Q${x} 84 ${x + 10} 95" fill="none" stroke="${OUT}" stroke-width="${o.fem ? 3.4 : 2.6}" stroke-linecap="round"/>${o.fem ? `<path d="M${x < 100 ? x - 9 : x + 9} 93 l${x < 100 ? -4 : 4} -3.5" stroke="${OUT}" stroke-width="2.6" stroke-linecap="round"/>` : ''}`).join('');
}
function person(o) {
  const sk = o.skin || '#f4c6a5', sh = o.shade || '#e2a582';
  const face = o.kid ? 'M52 92 Q50 46 100 46 Q150 46 148 92 Q148 126 124 141 Q100 152 76 141 Q52 126 52 92Z' : o.fem ? 'M54 90 Q52 46 100 46 Q148 46 146 90 Q146 122 126 141 Q100 160 74 141 Q54 122 54 90Z' : 'M53 88 Q52 44 100 44 Q148 44 147 88 Q148 120 132 140 Q100 162 68 140 Q52 120 53 88Z';
  return `${o.back || ''}
  <path d="M84 132 H116 V166 Q100 178 84 166Z" fill="${sh}"/>
  ${o.body}
  ${o.noEars ? '' : `<ellipse cx="51" cy="98" rx="8.5" ry="12" fill="${sk}" stroke="${sh}" stroke-width="2"/><ellipse cx="149" cy="98" rx="8.5" ry="12" fill="${sk}" stroke="${sh}" stroke-width="2"/>`}
  <path d="${face}" fill="${sk}" stroke="${sh}" stroke-width="2.2"/>
  <ellipse cx="68" cy="114" rx="10" ry="6.5" fill="${o.blush || '#f08e85'}" opacity="${o.fem ? .36 : .28}"/><ellipse cx="132" cy="114" rx="10" ry="6.5" fill="${o.blush || '#f08e85'}" opacity="${o.fem ? .36 : .28}"/>
  ${o.beard || ''}
  ${mouth(o)}
  <path d="M100 99 Q94 111 96.500 113 Q100 116.500 104 113" fill="none" stroke="${o.shade2 || '#cf8d6b'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  ${eyes(o)}
  ${o.shades ? '' : `<path d="M65 81 Q77 74 90 80 M110 80 Q123 74 135 81" fill="none" stroke="${o.brow || o.hair}" stroke-width="${o.bw || 4.6}" stroke-linecap="round"/>`}
  ${o.front || ''}${o.extra || ''}`;
}
const shoulders = (fill, st) => `<path d="M14 204 Q16 166 58 158 L84 150 Q100 168 116 150 L142 158 Q184 166 186 204Z" fill="${fill}" stroke="${st}" stroke-width="2.4"/>`;
const pearls = (y = 160) => [-22, -16, -9.5, -3.2, 3.2, 9.5, 16, 22].map(d => `<circle cx="${100 + d}" cy="${y + 11 - d * d * .022}" r="3.5" fill="#fffaf0" stroke="#d9cdb8" stroke-width=".9"/>`).join('');
const earring = `<circle cx="51" cy="113" r="4.2" fill="#fffaf0" stroke="#d9cdb8"/><circle cx="149" cy="113" r="4.2" fill="#fffaf0" stroke="#d9cdb8"/>`;
const specs = (c, r = 15, w = 4) => `<g fill="rgba(255,255,255,.16)" stroke="${c}" stroke-width="${w}"><rect x="${77 - r - 2}" y="${97 - r + 2}" width="${2 * r + 4}" height="${2 * r - 3}" rx="9"/><rect x="${123 - r - 2}" y="${97 - r + 2}" width="${2 * r + 4}" height="${2 * r - 3}" rx="9"/></g><path d="M94 94 Q100 89.500 106 94 M60 92 L51 90 M140 92 L149 90" fill="none" stroke="${c}" stroke-width="${w}"/>`;

function anthony(v = {}) {
  const H = '#46301f';
  return person({ hair: H, brow: '#3a281b', bw: 5.6, eye: '#5a3a22', lip: '#c06f63', shades: v.shades,
    body: v.shades ? shoulders('#27405f', '#1b2d45') + '<path d="M82 152 L100 182 L118 152 L128 158 L106 190 L100 184 L94 190 L72 158Z" fill="#1b2d45"/><path d="M88 154 Q100 170 112 154 L100 180Z" fill="#e2a582"/>'
      : shoulders('#7b7480', '#565059') + '<path d="M80 150 Q100 172 120 150 L120 204 H80Z" fill="#26252a"/><path d="M80 148 L66 158 L88 196 L97 172Z M120 148 L134 158 L112 196 L103 172Z" fill="#48434b"/><path d="M100 172 V204" stroke="#6b6670" stroke-width="2.5"/>',
    beard: `<path d="M54 100 Q58 116 72 112 Q88 107 100 113 Q112 107 128 112 Q142 116 146 100 Q149 122 132 140 Q100 162 68 140 Q51 122 54 100Z" fill="#6d4c37" opacity=".5"/>`,
    front: `<path d="M50 88 Q42 32 100 27 Q158 32 150 88 L144 86 Q145 66 136 57 Q122 61 112 54 Q100 50 88 54 Q76 61 64 57 Q55 66 56 86Z" fill="${H}" stroke="#2e1f14" stroke-width="2"/><path d="M72 41 Q88 33 104 36 M98 43 Q114 38 128 46" stroke="#6d4d35" stroke-width="3.2" fill="none" stroke-linecap="round"/>` });
}
function heidi(v = {}) {
  const H = '#3a241c';
  return person({ fem: 1, hair: H, eye: '#4a2d1a', lip: '#d0596b', shades: v.shades, noEars: 0,
    back: `<path d="M44 96 Q34 22 100 20 Q166 22 157 96 Q160 140 172 172 Q150 190 128 176 L72 176 Q50 190 30 172 Q41 140 44 96Z" fill="${H}" stroke="#25150f" stroke-width="2.4"/>`,
    body: v.shades ? shoulders('#ee4b78', '#c22e58') + '<path d="M80 152 Q100 178 120 152" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 4"/>'
      : shoulders('#fdfdfb', '#c9ccd6') + '<g stroke="#2b3a66" stroke-width="4.5" fill="none"><path d="M26 180 Q100 192 174 180"/><path d="M18 194 Q100 206 182 194"/></g><path d="M32 170 Q50 176 66 176 M168 170 Q150 176 134 176" stroke="#ee7a78" stroke-width="4.5" fill="none"/><path d="M82 151 L100 178 L118 151 L128 157 L108 184 H92 L72 157Z" fill="#33436f"/>',
    front: `<path d="M51 100 Q46 60 70 46 Q84 68 128 62 Q144 66 149 100 Q158 74 148 48 Q130 24 98 25 Q60 26 48 54 Q42 78 51 100Z" fill="${H}" stroke="#25150f" stroke-width="2"/><path d="M50 92 Q42 128 50 162 Q34 166 32 160 Q44 128 44 92Z M150 92 Q158 128 150 162 Q166 166 168 160 Q156 128 156 92Z" fill="${H}"/><path d="M78 40 Q104 54 132 50 M60 50 Q54 62 52 76" stroke="#6b4636" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
    extra: earring });
}
function mom(v = {}) {
  if (v.young) {
    const H = '#2f1f1b';
    return person({ fem: 1, hair: H, lip: '#d65468', shades: 1,
      back: curls([[48, 60, 24], [40, 88, 21], [38, 116, 20], [40, 142, 19], [152, 60, 24], [160, 88, 21], [162, 116, 20], [160, 142, 19], [70, 38, 25], [100, 30, 26], [130, 38, 25], [56, 160, 17], [144, 160, 17]], H, '#1d110e'),
      body: shoulders('#fff', '#e0b9c4') + '<g stroke="#ee6f92" stroke-width="6" fill="none"><path d="M36 166 Q100 186 164 166"/><path d="M22 180 Q100 199 178 180"/><path d="M16 196 Q100 212 184 196"/></g><path d="M80 150 Q100 172 120 150 L126 157 Q100 186 74 157Z" fill="#fff" stroke="#e0b9c4" stroke-width="2"/>',
      front: curls([[66, 53, 13], [82, 46, 13.5], [100, 43, 14], [118, 46, 13.5], [134, 53, 13]], H, '#1d110e') + '<path d="M62 50 q6 -8 14 -5 M92 38 q8 -5 16 0 M122 46 q8 -2 12 6" stroke="#5e423a" stroke-width="3" fill="none" stroke-linecap="round"/>', extra: earring });
  }
  const A = v.shades ? '#7b4c2e' : '#a3a6ad', D = v.shades ? '#55321d' : '#777b84', L = v.shades ? '#a56e45' : '#d3d6db';
  return person({ fem: 1, hair: D, brow: v.shades ? D : '#6d6a6b', bw: 4, eye: '#6b4a2c', lip: '#d4566c', shades: v.shades, noEars: 0,
    back: curls([[47, 66, 19], [42, 88, 17], [44, 110, 14], [153, 66, 19], [158, 88, 17], [156, 110, 14], [62, 42, 22], [138, 42, 22], [100, 28, 24], [80, 31, 20], [121, 31, 20], [50, 125, 10], [150, 125, 10]], A, D),
    body: v.shades ? shoulders('#f29a83', '#cf735f') + '<path d="M80 150 L100 184 L120 150 L134 158 L112 194 L100 186 L88 194 L66 158Z" fill="#f7b8a4" stroke="#cf735f" stroke-width="2"/><path d="M86 153 Q100 170 114 153 L100 181Z" fill="#e2a582"/>' + pearls()
      : shoulders('#2b2a31', '#16151a') + '<path d="M78 151 Q100 176 122 151 L114 204 H86Z" fill="#f0568f"/><path d="M80 148 L62 157 L82 204 H92Z M120 148 L138 157 L118 204 H108Z" fill="#3c3a44"/>' + pearls(),
    front: curls([[64, 57, 12], [77, 49, 13], [92, 45, 13.5], [108, 45, 13.5], [123, 49, 13], [136, 57, 12]], A, D) + `<g fill="none" stroke="${L}" stroke-width="3.4" stroke-linecap="round"><path d="M58 38 q8 -12 20 -8 M88 20 q12 -7 23 1 M122 30 q13 0 18 12 M40 66 q-3 12 4 20 M160 66 q3 12 -4 20 M70 47 q6 -6 13 -2 M100 40 q8 -3 14 3 M126 48 q7 1 9 8"/></g>`,
    extra: earring + (v.shades ? '' : specs('#23212a')) });
}
function satia() {
  const H = '#2a1d1c', W = 'M48 92 Q34 24 100 18 Q166 24 152 92 Q160 104 156 118 Q168 128 161 142 Q170 156 156 170 Q140 182 124 170 L76 170 Q60 182 44 170 Q30 156 39 142 Q32 128 44 118 Q40 104 48 92Z';
  return person({ fem: 1, hair: H, brow: '#2a1a15', bw: 4.2, eye: '#3d2415', lip: '#a94a55', skin: '#a86a45', shade: '#874f31', shade2: '#7a4529', blush: '#c4513f',
    back: `<path d="${W}" fill="#150d0c" stroke="#150d0c" stroke-width="17"/><path d="${W}" fill="${H}" stroke="${H}" stroke-width="12"/>`,
    body: shoulders('#a86a45', '#874f31') + '<path d="M50 204 L62 160 L82 152 Q100 164 118 152 L138 160 L150 204Z" fill="#33303a" stroke="#1d1b22" stroke-width="2"/><path d="M80 147 Q100 160 120 147 L122 157 Q100 172 78 157Z" fill="#33303a" stroke="#1d1b22" stroke-width="2"/>',
    front: `<path d="M56 100 Q50 62 84 46 Q102 42 118 47 Q150 62 144 100 Q158 74 146 46 Q128 22 100 22 Q66 24 54 48 Q42 76 56 100Z" fill="${H}" stroke="#150d0c" stroke-width="2"/><path d="M53 92 Q42 108 50 122 Q38 136 48 150 Q42 162 50 172 Q36 168 37 154 Q30 142 40 130 Q34 116 44 104Z M147 92 Q158 108 150 122 Q162 136 152 150 Q158 162 150 172 Q164 168 163 154 Q170 142 160 130 Q166 116 156 104Z" fill="${H}"/><path d="M72 40 Q82 30 98 30 M112 32 Q130 36 138 50 M48 116 q-7 10 1 20 M152 116 q7 10 -1 20 M62 54 Q54 66 54 80" stroke="#5a413b" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    extra: '<g fill="none" stroke="#8d949e" stroke-width="5.6"><ellipse cx="50" cy="123" rx="8" ry="14"/><ellipse cx="150" cy="123" rx="8" ry="14"/></g><g fill="none" stroke="#e8ecf1" stroke-width="3.2"><ellipse cx="50" cy="123" rx="8" ry="14"/><ellipse cx="150" cy="123" rx="8" ry="14"/></g>' });
}
function ayman() {
  const A = '#7f8389', D = '#54575d';
  return person({ hair: '#3a332f', brow: '#33292a', bw: 6.6, eye: '#4a2f1c', lip: '#b9625a', skin: '#e3ae86', shade: '#c78c63', shade2: '#b67a52',
    back: curls([[54, 62, 11], [50, 76, 9], [146, 62, 11], [150, 76, 9]], A, D),
    body: shoulders('#2f5a48', '#1e3d30') + '<path d="M80 151 Q100 176 120 151" fill="none" stroke="#1e3d30" stroke-width="6"/>',
    beard: '<path d="M53 98 Q56 114 70 112 Q86 106 100 112 Q114 106 130 112 Q144 114 147 98 Q150 124 133 143 Q100 166 67 143 Q50 124 53 98Z" fill="#5d5450" opacity=".82"/><g stroke="#c9c6c2" stroke-width="2.2" stroke-linecap="round" opacity=".85"><path d="M78 146 l2 6 M87 149 l1 6 M96 150 v6 M105 150 v6 M114 149 l-1 6 M122 146 l-2 6 M66 134 l3 5 M134 134 l-3 5 M60 118 l2 6 M140 118 l-2 6"/></g>',
    front: curls([[62, 50, 11], [73, 41, 11.5], [86, 35, 12], [100, 33, 12], [114, 35, 12], [127, 41, 11.5], [138, 50, 11], [80, 48, 8], [94, 45, 8.5], [108, 45, 8.5], [121, 48, 8]], A, D) + '<g stroke="#c5c8cd" stroke-width="2.8" fill="none" stroke-linecap="round"><path d="M58 46 q5 -6 10 -3 M78 32 q6 -5 12 -1 M98 28 q6 -3 11 2 M118 36 q7 -1 10 5 M88 44 q5 -3 9 0 M134 50 q5 1 6 6"/></g>' });
}
function lena() {
  const H = '#8a5836', D = '#5f3a20', L = '#b98253';
  return person({ fem: 1, hair: H, brow: '#744a2e', bw: 3.8, eye: '#6d6a3a', lip: '#cf6470', skin: '#f8d0b6', shade: '#e4a88c', shade2: '#d39478',
    back: curls([[100, 17, 15], [87, 22, 11], [113, 22, 11], [100, 28, 13]], H, D) + `<path d="M48 98 Q38 30 100 26 Q162 30 152 98 Q150 112 144 116 H56 Q50 112 48 98Z" fill="${H}" stroke="${D}" stroke-width="2.4"/><path d="M52 108 q-7 12 -1 22 M148 108 q7 12 1 22" stroke="${H}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    body: shoulders('#4f83cf', '#3563a8') + '<path d="M82 151 L100 186 L118 151Z" fill="#f8d0b6" stroke="#3563a8" stroke-width="2"/><g fill="#fff"><circle cx="40" cy="180" r="4"/><circle cx="58" cy="172" r="3"/><circle cx="62" cy="190" r="4"/><circle cx="82" cy="188" r="3"/><circle cx="118" cy="188" r="3"/><circle cx="138" cy="190" r="4"/><circle cx="142" cy="172" r="3"/><circle cx="160" cy="180" r="4"/><circle cx="28" cy="194" r="3"/><circle cx="172" cy="194" r="3"/></g><path d="M86 157 Q100 174 114 157" fill="none" stroke="#e0b24a" stroke-width="1.6"/><circle cx="100" cy="167" r="2.6" fill="#e0b24a"/>',
    front: `<path d="M52 96 Q48 58 78 49 Q100 43 122 49 Q152 58 148 96 Q160 60 140 38 Q122 24 100 24 Q78 24 60 38 Q40 60 52 96Z" fill="${H}" stroke="${D}" stroke-width="2"/><path d="M66 48 Q78 34 96 31 M134 48 Q122 34 106 31 M57 66 Q58 56 64 50 M143 66 Q142 56 136 50 M92 14 q8 -6 16 0" stroke="${L}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
    extra: '<circle cx="50" cy="112" r="3" fill="#fff7e0" stroke="#d9b24a"/><circle cx="150" cy="112" r="3" fill="#fff7e0" stroke="#d9b24a"/>' });
}
function grandma() {
  const A = '#e9e6ee', D = '#b9b3c4';
  return person({ fem: 1, hair: D, brow: '#a39cae', bw: 3.6, eye: '#4f7fa8', lip: '#d2607a', skin: '#f6cdb4', shade: '#e3a98d',
    back: curls([[100, 18, 20], [58, 52, 20], [142, 52, 20], [48, 78, 15], [152, 78, 15], [78, 36, 21], [122, 36, 21]], A, D),
    body: shoulders('#b79be0', '#8d70bb') + '<path d="M80 151 Q100 176 120 151 L112 204 H88Z" fill="#fff"/><g fill="#fff" stroke="#8d70bb"><circle cx="78" cy="186" r="3.5"/><circle cx="122" cy="186" r="3.5"/></g>' + pearls(),
    front: `<path d="M53 84 Q56 50 100 44 Q144 50 147 84 Q134 62 100 60 Q66 62 53 84Z" fill="${A}" stroke="${D}" stroke-width="2.4"/><path d="M66 60 Q82 50 98 50 M106 50 Q122 52 134 62 M88 12 q12 -7 22 2" stroke="${D}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M62 78 l-4 5 M138 78 l4 5" stroke="#e3a98d" stroke-width="2"/>`,
    extra: `<g fill="rgba(255,255,255,.18)" stroke="#c99a35" stroke-width="3.2"><circle cx="77" cy="98" r="16.5"/><circle cx="123" cy="98" r="16.5"/><path d="M93.500 95 Q100 90 106.500 95" fill="none"/></g>` + earring });
}
function grandpa() {
  return person({ hair: '#d8d8d8', brow: '#d5d3d0', bw: 6.4, eye: '#5d87a6', lip: '#b9655f', skin: '#f3c0a2', shade: '#dd9c7c', my: 124,
    body: shoulders('#fff', '#c9ccd6') + '<path d="M44 163 L82 151 L100 186 L118 151 L156 163 L160 204 H40Z" fill="#2f7a4f" stroke="#1f5a38" stroke-width="2.4"/><g fill="#f4c94e"><path d="M62 178 l9 -11 l9 11 l-9 11Z M120 178 l9 -11 l9 11 l-9 11Z"/></g><path d="M84 151 L100 184 L116 151" fill="#fff" stroke="#c9ccd6" stroke-width="2"/>',
    beard: `<path d="M50 96 Q52 112 66 114 Q84 104 100 112 Q116 104 134 114 Q148 112 150 96 Q156 134 136 152 Q100 180 64 152 Q44 134 50 96Z" fill="#eceae6" stroke="#c4c0ba" stroke-width="2.4"/><path d="M62 134 q4 12 12 17 M86 152 q4 7 9 9 M114 152 q-4 7 -9 9 M138 134 q-4 12 -12 17" stroke="#c4c0ba" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    front: `<path d="M50 90 Q46 76 52 66 L60 68 Q55 78 57 90Z M150 90 Q154 76 148 66 L140 68 Q145 78 143 90Z" fill="#dcdad6"/><path d="M40 68 Q38 24 100 20 Q162 24 160 68 Q130 56 100 57 Q70 56 40 68Z" fill="#c0392f" stroke="#8c241d" stroke-width="2.6"/><path d="M36 70 Q66 48 122 58 Q100 72 36 70Z" fill="#9c2a22" stroke="#741b15" stroke-width="2.4"/><circle cx="100" cy="21" r="5" fill="#9c2a22"/><path d="M70 28 Q62 42 60 56 M130 28 Q138 42 140 56 M46 48 Q100 32 154 48" stroke="#e36c5f" stroke-width="2.2" fill="none" opacity=".8"/>` });
}
function kidA() {
  const H = '#6a4a30';
  return person({ kid: 1, hair: H, brow: '#5a3e28', bw: 4, eye: '#5a3a22', lip: '#c87267', body: shoulders('#e5372c', '#b0241b') + '<path d="M80 152 Q100 176 120 152" fill="none" stroke="#b0241b" stroke-width="5"/>',
    front: `<path d="M50 90 Q42 30 100 26 Q158 30 150 90 Q148 70 140 64 L128 72 L116 63 L102 72 L88 63 L74 72 L60 64 Q52 70 50 90Z" fill="${H}" stroke="#4b321e" stroke-width="2"/>` });
}
function kidH() {
  const H = '#3a241c';
  return person({ kid: 1, fem: 1, hair: H, eye: '#4a2d1a', lip: '#c9515f', back: `<path d="M42 98 Q34 22 100 20 Q166 22 158 98 Q162 138 146 146 H54 Q38 138 42 98Z" fill="${H}" stroke="#25150f" stroke-width="2.4"/>`,
    body: shoulders('#f4eef8', '#cdbfdc') + '<rect x="78" y="176" width="19" height="19" fill="#6db7e6"/><rect x="102" y="176" width="19" height="19" fill="#ff9ec0"/>',
    front: `<path d="M50 96 Q48 60 74 48 Q100 66 126 48 Q152 60 150 96 Q162 60 140 38 Q100 10 60 38 Q38 60 50 96Z" fill="${H}" stroke="#25150f" stroke-width="2"/><g fill="#ff4f77" stroke="#c62b52" stroke-width="1.5"><rect x="46" y="46" width="24" height="8" rx="4" transform="rotate(-48 58 50)"/><rect x="130" y="46" width="24" height="8" rx="4" transform="rotate(48 142 50)"/></g>` });
}
function ballBody(cx, cy, r) { let d = ''; const st = r / 4.4; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const px = (x + (y & 1 ? .5 : 0)) * st, py = y * st * .88, q = Math.hypot(px, py) / r; if (q < .86) d += `<ellipse cx="${cx + px}" cy="${cy + py}" rx="${st * .27}" ry="${st * .27}" fill="#dfe6ee"/>`; } return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#b9c4d2" stroke-width="${r * .035}"/><path d="M${cx - r * .72} ${cy + r * .68} A${r} ${r} 0 0 0 ${cx + r * .97} ${cy + r * .18} A${r * 1.05} ${r * 1.05} 0 0 1 ${cx - r * .72} ${cy + r * .68}Z" fill="#cfd9e6" opacity=".75"/>${d}`; }
function ballFace(cx, cy, r) { const k = r / 60; return `<g transform="translate(${cx} ${cy}) scale(${k})"><ellipse cx="-21" cy="-2" rx="7.5" ry="10" fill="#33282a"/><ellipse cx="21" cy="-2" rx="7.5" ry="10" fill="#33282a"/><circle cx="-18.5" cy="-6" r="3" fill="#fff"/><circle cx="23.5" cy="-6" r="3" fill="#fff"/><path d="M-13 12 Q0 29 13 12Z" fill="#8d2f35" stroke="#33282a" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="-34" cy="12" rx="8" ry="5.5" fill="#ff9aa8" opacity=".85"/><ellipse cx="34" cy="12" rx="8" ry="5.5" fill="#ff9aa8" opacity=".85"/></g>`; }
const guest = () => ballBody(100, 108, 78) + ballFace(100, 108, 78);
// animal faces for players without a personal link
function animal(o) {
  const L = o.line, eye = (x) => `<ellipse cx="${x}" cy="${o.ey || 104}" rx="9.5" ry="12" fill="#2b2326"/><circle cx="${x + 3}" cy="${(o.ey || 104) - 5}" r="3.8" fill="#fff"/><circle cx="${x - 3}" cy="${(o.ey || 104) + 5}" r="1.8" fill="#fff"/>`;
  return `${o.back || ''}<path d="M34 206 Q36 160 100 158 Q164 160 166 206Z" fill="${o.shirt}" stroke="${o.shirt2}" stroke-width="3"/><path d="M78 160 L100 184 L122 160" fill="#fff" stroke="${o.shirt2}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M100 36 C152 36 172 74 170 110 C168 148 136 168 100 168 C64 168 32 148 30 110 C28 74 48 36 100 36Z" fill="${o.fur}" stroke="${L}" stroke-width="3.5"/>${o.mark || ''}${eye(o.ex ? 100 - o.ex : 66)}${eye(o.ex ? 100 + o.ex : 134)}
  <ellipse cx="50" cy="128" rx="11" ry="7" fill="${o.blush || '#ff9aa8'}" opacity=".7"/><ellipse cx="150" cy="128" rx="11" ry="7" fill="${o.blush || '#ff9aa8'}" opacity=".7"/>${o.nose}
  ${o.nomouth ? '' : `<path d="M84 133 Q92 143 100 133 Q108 143 116 133" fill="none" stroke="${o.mc || '#2b2326'}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`}${o.top || ''}`;
}
const nose = (c, y = 124) => `<path d="M90 ${y - 5} Q100 ${y - 9} 110 ${y - 5} Q109 ${y + 4} 100 ${y + 8} Q91 ${y + 4} 90 ${y - 5}Z" fill="${c}"/>`;
const ears = (d, a, b, L) => [1, -1].map(m => `<g transform="translate(100 0) scale(${m} 1)"><path d="${d}" fill="${a}" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>${b}</g>`).join('');
const visor = (c, d) => `<path d="M40 70 Q100 30 160 70 L156 52 Q100 14 44 52Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><path d="M36 72 Q100 34 164 72 Q134 84 100 80 Q66 84 36 72Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>`;
const bow = (x, y, c, d) => `<g transform="translate(${x} ${y}) rotate(14)" fill="${c}" stroke="${d}" stroke-width="2.5" stroke-linejoin="round"><path d="M0 0 L-22 -13 Q-27 0 -22 13Z M0 0 L22 -13 Q27 0 22 13Z"/><circle r="6.5"/></g>`;
const animals = {
  fox: () => animal({ fur: '#f08a3c', line: '#b85a1c', shirt: '#3d9bdc', shirt2: '#2769a5', back: ears('M22 70 L64 8 L72 74Z', '#f08a3c', '<path d="M38 60 L60 26 L62 62Z" fill="#5a3322"/>', '#b85a1c'), mark: '<path d="M32 118 Q58 112 78 126 Q92 112 100 112 Q108 112 122 126 Q142 112 168 118 Q160 166 100 166 Q40 166 32 118Z" fill="#fff5e8"/>', nose: nose('#3a2420') }),
  bunny: () => animal({ fur: '#fdf6f2', line: '#cdb6ae', shirt: '#b79be0', shirt2: '#8d70bb', back: ears('M14 56 Q8 -4 34 0 Q58 4 52 62Z', '#fdf6f2', '<path d="M24 50 Q20 12 33 13 Q46 16 42 54Z" fill="#ffc2cf"/>', '#cdb6ae'), nose: nose('#f27c93') + '<rect x="93" y="137" width="7" height="11" rx="2" fill="#fff" stroke="#cdb6ae" stroke-width="1.5"/><rect x="100" y="137" width="7" height="11" rx="2" fill="#fff" stroke="#cdb6ae" stroke-width="1.5"/>', top: bow(140, 46, '#f0447a', '#b52457') }),
  panda: () => animal({ fur: '#fff', line: '#3a3a42', shirt: '#4fc47a', shirt2: '#2f8a4f', back: ears('M34 58 Q20 20 52 14 Q84 14 80 52Z', '#34343c', '', '#22222a'), mark: '<ellipse cx="64" cy="103" rx="21" ry="25" fill="#34343c" transform="rotate(20 64 103)"/><ellipse cx="136" cy="103" rx="21" ry="25" fill="#34343c" transform="rotate(-20 136 103)"/><circle cx="66" cy="104" r="14" fill="#fff"/><circle cx="134" cy="104" r="14" fill="#fff"/>', nose: nose('#34343c') }),
  koala: () => animal({ fur: '#a9b4c0', line: '#6f7b89', shirt: '#ffc93c', shirt2: '#d99a10', back: ears('M52 84 Q30 20 70 24 Q104 34 92 84 Q80 104 52 84Z', '#a9b4c0', '<ellipse cx="74" cy="60" rx="14" ry="19" fill="#f3d3da"/>', '#6f7b89'), nose: '<ellipse cx="100" cy="114" rx="13" ry="18" fill="#3a3f4a"/><ellipse cx="96" cy="106" rx="4" ry="5" fill="#7b8494"/>', nomouth: 0, mc: '#3a3f4a' }),
  frog: () => animal({ fur: '#7ccf6b', line: '#43923a', shirt: '#f0447a', shirt2: '#b52457', ey: 58, ex: 42, back: '<circle cx="58" cy="54" r="27" fill="#7ccf6b" stroke="#43923a" stroke-width="3.5"/><circle cx="142" cy="54" r="27" fill="#7ccf6b" stroke="#43923a" stroke-width="3.5"/>', mark: '<circle cx="58" cy="57" r="19" fill="#fff"/><circle cx="142" cy="57" r="19" fill="#fff"/><path d="M42 134 Q100 178 158 134 Q150 166 100 166 Q50 166 42 134Z" fill="#c9efb4"/>', nose: '<circle cx="92" cy="104" r="3" fill="#43923a"/><circle cx="108" cy="104" r="3" fill="#43923a"/><path d="M62 122 Q100 152 138 122" fill="none" stroke="#2f6b2a" stroke-width="4.5" stroke-linecap="round"/>', nomouth: 1 }),
  penguin: () => animal({ fur: '#3d4b63', line: '#232d3f', shirt: '#ff7b54', shirt2: '#cf5532', mark: '<path d="M100 72 Q112 54 134 62 Q160 78 152 118 Q140 160 100 160 Q60 160 48 118 Q40 78 66 62 Q88 54 100 72Z" fill="#fff"/>', ex: 30, nose: '<path d="M80 120 Q100 108 120 120 Q110 138 100 140 Q90 138 80 120Z" fill="#ffb02e" stroke="#d9861a" stroke-width="2.5" stroke-linejoin="round"/><path d="M82 121 Q100 128 118 121" stroke="#d9861a" stroke-width="2.5" fill="none"/>', nomouth: 1, top: visor('#e5372c', '#a81f17') }),
  cat: () => animal({ fur: '#f6c177', line: '#bd8238', shirt: '#2faa62', shirt2: '#1c7b49', back: ears('M26 74 L58 14 L78 70Z', '#f6c177', '<path d="M42 62 L58 32 L66 62Z" fill="#ff9aa8"/>', '#bd8238'), mark: '<path d="M100 38 V64 M82 42 L86 62 M118 42 L114 62" stroke="#d99544" stroke-width="7" stroke-linecap="round"/><ellipse cx="100" cy="136" rx="32" ry="22" fill="#fff3dd"/>', nose: nose('#e8697f') + '<path d="M20 116 L46 120 M18 134 L46 131 M180 116 L154 120 M182 134 L154 131" stroke="#bd8238" stroke-width="2.8" stroke-linecap="round"/>' }),
  bear: () => animal({ fur: '#b07a4c', line: '#7a4f2b', shirt: '#25507e', shirt2: '#183859', back: ears('M34 60 Q18 20 52 14 Q84 14 80 52Z', '#b07a4c', '<circle cx="54" cy="36" r="13" fill="#e8c9a4"/>', '#7a4f2b'), mark: '<ellipse cx="100" cy="134" rx="35" ry="26" fill="#ecd2b0"/>', nose: nose('#3a2420'), top: visor('#fff', '#b9c4d2') })
};
const inner = (x, y, w, s) => `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 200 200">${s}</svg>`;
const heart = (x, y, s, f) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-12 -3 -8 -13 -1.500 -10 Q0 -9 0 -7 Q0 -9 1.500 -10 C8 -13 12 -3 0 6Z" fill="${f}"/>`;
const flag = (x, y, h, c, hrt) => `<path d="M${x} ${y} V${y - h}" stroke="#f7f3e8" stroke-width="${h * .05}" stroke-linecap="round"/><path d="M${x} ${y - h} L${x + h * .5} ${y - h * .82} L${x} ${y - h * .62}Z" fill="${c}"/>`;
const frame = (c) => `<rect x="4" y="4" width="192" height="272" rx="20" fill="none" stroke="${c}" stroke-width="5"/>`;
const backs = {
  family: () => `<rect width="200" height="280" fill="#2f8a57"/>${Array.from({ length: 24 }, (_, i) => { const x = (i % 4) * 66, y = (i / 4 | 0) * 56; return `<path d="M${x} ${y - 28} l33 28 l-33 28 l-33 -28Z" fill="#287a4c"/>`; }).join('')}<ellipse cx="100" cy="146" rx="88" ry="96" fill="#fff6e3"/><ellipse cx="100" cy="146" rx="82" ry="90" fill="#a9ddf3"/><path d="M18 146 A82 90 0 0 0 182 146 Q140 118 100 132 Q60 118 18 146Z" fill="#7cc86a"/>${inner(6, 108, 92, anthony())}${inner(102, 108, 92, heidi())}${inner(46, 128, 108, mom())}${heart(100, 34, 2.3, '#ff6f8f')}<text x="100" y="262" text-anchor="middle" font-family="&quot;Baloo 2&quot;" font-weight="800" font-size="22" fill="#fff6e3">FAMILY GOLF</text>${frame('#fff6e3')}`,
  egypt: () => `<rect width="200" height="280" fill="#4aa3df"/><circle cx="160" cy="46" r="20" fill="#ffe08a"/><path d="M-14 190 L92 44 L198 190Z" fill="#e2b56a"/><path d="M92 44 L198 190 H118Z" fill="#c9984f"/><g stroke="#b98641" stroke-width="2" opacity=".7"><path d="M12 154 H172 M28 132 H156 M44 110 H140 M60 88 H124 M76 66 H108"/></g>${flag(92, 46, 34, '#ff4f77')}<rect y="184" width="200" height="96" fill="#f3d08a"/>${inner(4, 136, 88, heidi({ shades: 1 }))}${inner(108, 128, 92, anthony({ shades: 1 }))}${inner(50, 142, 100, mom({ shades: 1 }))}<rect y="236" width="200" height="44" fill="#d69a45"/><text x="100" y="264" text-anchor="middle" font-family="&quot;Baloo 2&quot;" font-weight="800" font-size="19" fill="#fff6e3">SAND TRAP</text>${frame('#fff6e3')}`,
  throwback: () => `<defs><linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a3fc0"/><stop offset=".55" stop-color="#e06a92"/><stop offset="1" stop-color="#f6a95a"/></linearGradient></defs><rect width="200" height="280" fill="url(#tb)"/>${heart(36, 46, 2, '#ffd0dc')}${heart(164, 60, 1.5, '#ffe3a8')}${heart(100, 34, 2.4, '#fff')}${inner(36, 62, 128, mom({ young: 1 }))}${inner(4, 142, 96, kidH())}${inner(100, 142, 96, kidA())}<rect y="230" width="200" height="50" fill="#fff" opacity=".93"/><text x="100" y="262" text-anchor="middle" font-family="&quot;Baloo 2&quot;" font-weight="800" font-size="22" fill="#d24178">LOVE YOU MOM</text>${frame('#fff')}`,
  mom: () => `<rect width="200" height="280" fill="#f7a8c4"/>${[[30, 40], [100, 28], [170, 40], [24, 238], [176, 238], [66, 254], [134, 254]].map(([x, y], i) => heart(x, y, 1.7, i % 2 ? '#fff' : '#ec5f8f')).join('')}<circle cx="100" cy="142" r="84" fill="#fff"/><circle cx="100" cy="142" r="78" fill="#cfeefa"/><svg x="22" y="64" width="156" height="156" viewBox="0 0 200 200" style="border-radius:50%">${mom()}</svg>${frame('#fff')}`,
  classic: () => `<rect width="200" height="280" fill="#25507e"/>${Array.from({ length: 40 }, (_, i) => { const x = (i % 5) * 50, y = (i / 5 | 0) * 40; return `<path d="M${x} ${y - 20} l25 20 l-25 20 l-25 -20Z" fill="${(i + (i / 5 | 0)) % 2 ? '#2e6197' : '#1f4570'}"/>`; }).join('')}<circle cx="100" cy="140" r="60" fill="#fff6e3"/>${ballBody(100, 140, 50)}${ballFace(100, 140, 50)}${frame('#fff6e3')}`
};
const g = (s) => s; // card face pictures, 100x100
const hill = (c = '#6cc26a') => `<path d="M0 78 Q50 58 100 78 V100 H0Z" fill="${c}"/>`;
const bl = (x, y, r = 9) => ballBody(x, y, r);
const faces = {
  '-5': `${hill('#4fb26a')}<ellipse cx="50" cy="82" rx="25" ry="7" fill="#23473a"/>${`<path d="M50 82 V14" stroke="#fff" stroke-width="4"/><path d="M52 13 L88 26 L52 39Z" fill="#ff4f77"/>`}${bl(50, 74, 14)}<path d="M22 40 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3Z M80 52 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2Z" fill="#ffc928"/>`,
  0: `<path d="M50 14 A36 36 0 1 1 17 36" fill="none" stroke="#37a169" stroke-width="10" stroke-linecap="round"/><path d="M50 0 L50 28 L30 14Z" fill="#37a169"/>${ballBody(50, 50, 21)}${ballFace(50, 50, 21)}`,
  1: `${hill()}<ellipse cx="66" cy="82" rx="15" ry="4.5" fill="#23473a"/>${bl(38, 76, 12)}<path d="M8 72 h12 M4 80 h13" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M66 82 V22" stroke="#fff" stroke-width="3.5"/><path d="M67 21 L94 31 L67 42Z" fill="#ff4f77"/>`,
  2: `${hill()}<path d="M36 52 H64 L54 62 V88 H46 V62Z" fill="#ff7b54" stroke="#cf5532" stroke-width="2"/>${bl(50, 34, 19)}`,
  3: `${hill()}<path d="M78 6 L42 72" stroke="#59606e" stroke-width="5" stroke-linecap="round"/><path d="M82 0 L70 20" stroke="#2d3340" stroke-width="8" stroke-linecap="round"/><path d="M48 66 Q42 84 20 82 Q14 74 24 70 Q36 68 40 60Z" fill="#aab4c4" stroke="#6b7586" stroke-width="2.5"/>${bl(74, 78, 9)}`,
  4: `<path d="M26 40 Q22 20 31 20 Q37 20 38 36 L38 14 Q44 6 50 14 L51 34 L55 13 Q62 8 66 16 L64 38 L70 24 Q78 20 80 28 L73 62 Q70 88 48 90 Q26 88 24 64 Q12 50 16 44 Q22 40 28 52Z" fill="#fff" stroke="#8fa0b5" stroke-width="3" stroke-linejoin="round"/><path d="M32 74 Q48 82 68 74 L66 84 Q48 94 32 84Z" fill="#3d8fd6"/>`,
  5: `${hill()}<path d="M20 26 Q50 14 82 26 L80 32 H22Z" fill="#fff" stroke="#9fb0c0" stroke-width="2"/><path d="M27 32 L22 58 M74 32 L78 56" stroke="#8b98a8" stroke-width="4"/><path d="M12 58 Q14 50 28 52 L36 60 H58 L62 48 H70 L74 58 H88 V74 H12Z" fill="#3d8fd6" stroke="#2769a5" stroke-width="2"/><circle cx="28" cy="77" r="10" fill="#2d3340"/><circle cx="74" cy="77" r="10" fill="#2d3340"/><circle cx="28" cy="77" r="4" fill="#cfd6df"/><circle cx="74" cy="77" r="4" fill="#cfd6df"/>`,
  6: `<path d="M0 72 Q25 64 50 72 T100 72 V100 H0Z" fill="#6cc0ea"/><path d="M16 62 Q8 44 20 42 Q28 54 46 50 Q52 48 52 38 A17 17 0 1 1 78 47 Q86 66 72 76 Q40 88 16 62Z" fill="#ffd34d" stroke="#d9a51d" stroke-width="2.5"/><path d="M82 32 L97 37 L82 43Z" fill="#ff8b3d"/><circle cx="72" cy="32" r="3.5" fill="#33282a"/><path d="M34 60 Q48 72 62 58" fill="none" stroke="#d9a51d" stroke-width="3.5" stroke-linecap="round"/>`,
  7: `<path d="M20 54 A17 17 0 0 1 26 22 A21 21 0 0 1 66 20 A17 17 0 0 1 74 54Z" fill="#fff" stroke="#9fb7cc" stroke-width="2.5"/><circle cx="38" cy="36" r="3" fill="#33282a"/><circle cx="56" cy="36" r="3" fill="#33282a"/><circle cx="47" cy="45" r="4" fill="#8fa6bb"/><path d="M8 68 H58 Q70 68 66 60 M20 80 H78 Q92 80 87 71 M8 91 H44" fill="none" stroke="#7fa8cc" stroke-width="5" stroke-linecap="round"/>${bl(82, 92, 7)}`,
  8: `<path d="M0 86 H100 V100 H0Z" fill="#3f8f45"/>${bl(50, 70, 17)}<g fill="#4ea352" stroke="#2f7a38" stroke-width="1.5">${[4, 15, 26, 37, 48, 59, 70, 81, 92].map((x, i) => `<path d="M${x - 6} 98 Q${x - 2} 66 ${x + (i % 2 ? 9 : -8)} ${44 + (i * 7) % 16} Q${x + 5} 70 ${x + 6} 98Z"/>`).join('')}</g>`,
  9: `${hill()}<path d="M10 74 Q20 56 46 62 Q78 52 90 74 Q84 92 50 91 Q16 92 10 74Z" fill="#f3d79a" stroke="#d1ab5f" stroke-width="2.5"/>${bl(44, 72, 12)}<path d="M28 80 q8 4 17 3 M58 80 q9 0 15 -4" stroke="#d1ab5f" stroke-width="2.5" fill="none"/><path d="M84 12 L64 66" stroke="#8a5a34" stroke-width="4.5"/><path d="M52 60 L74 69" stroke="#6a4326" stroke-width="5"/><path d="M54 63 l-2 7 M60 65 l-2 7 M66 68 l-2 7 M71 70 l-2 7" stroke="#6a4326" stroke-width="2.5"/>`,
  10: `${hill()}<path d="M42 90 L45 52 H57 L60 90Z" fill="#8a5a34" stroke="#6a4326" stroke-width="2"/><g fill="#3f9a50" stroke="#2c7439" stroke-width="2.5"><circle cx="32" cy="42" r="19"/><circle cx="68" cy="42" r="19"/><circle cx="50" cy="24" r="21"/></g><circle cx="50" cy="42" r="18" fill="#3f9a50"/>${bl(76, 84, 9)}<path d="M34 28 q5 -8 13 -9 M62 32 q8 0 12 8" stroke="#7cc886" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  11: `<ellipse cx="50" cy="84" rx="42" ry="12" fill="#6cc26a"/><ellipse cx="50" cy="82" rx="28" ry="7" fill="#4b2f1d"/><path d="M28 82 V46 Q28 20 50 20 Q72 20 72 46 V82Z" fill="#a96f42" stroke="#7a4b28" stroke-width="2.5"/><circle cx="31" cy="28" r="7" fill="#a96f42" stroke="#7a4b28" stroke-width="2.5"/><circle cx="69" cy="28" r="7" fill="#a96f42" stroke="#7a4b28" stroke-width="2.5"/><circle cx="41" cy="40" r="4" fill="#2b1a12"/><circle cx="59" cy="40" r="4" fill="#2b1a12"/><ellipse cx="50" cy="53" rx="14" ry="10" fill="#e8c9a4"/><ellipse cx="50" cy="48" rx="5" ry="3.5" fill="#2b1a12"/><rect x="45" y="56" width="10" height="9" rx="1.5" fill="#fff" stroke="#c9b59a"/><path d="M50 56 V65" stroke="#c9b59a"/>${bl(70, 72, 10)}`,
  12: `<path d="M0 60 Q12 52 25 60 T50 60 T75 60 T100 60 V100 H0Z" fill="#3f9bdc"/><path d="M0 76 Q12 69 25 76 T50 76 T75 76 T100 76" fill="none" stroke="#a7dcf8" stroke-width="4"/><path d="M50 62 Q30 58 24 28 Q38 34 42 46 Q42 20 50 6 Q58 20 58 46 Q62 34 76 28 Q70 58 50 62Z" fill="#8fd0f5" stroke="#3f9bdc" stroke-width="2.5"/>${bl(50, 60, 11)}<circle cx="16" cy="38" r="4" fill="#8fd0f5"/><circle cx="85" cy="40" r="4" fill="#8fd0f5"/>`
};
function icon() { return `<rect width="200" height="200" fill="#8bd3f7"/><circle cx="40" cy="46" r="17" fill="#fff" opacity=".9"/><circle cx="60" cy="42" r="21" fill="#fff" opacity=".9"/><circle cx="80" cy="48" r="15" fill="#fff" opacity=".9"/><path d="M0 132 Q60 100 122 118 Q170 104 200 122 V200 H0Z" fill="#5fc067"/><path d="M0 166 Q80 140 200 160 V200 H0Z" fill="#48ab57"/><path d="M152 150 V30" stroke="#fff" stroke-width="7" stroke-linecap="round"/>${heart(152, 58, 3.6, '#ff4f77')}<ellipse cx="152" cy="152" rx="20" ry="6" fill="#2c6b3a"/><ellipse cx="84" cy="180" rx="52" ry="9" fill="#2f8a43" opacity=".6"/>${ballBody(84, 122, 60)}${ballFace(84, 122, 60)}`; }
function og() { return `<rect width="1200" height="630" fill="#8bd3f7"/><g fill="#fff" opacity=".85"><circle cx="150" cy="120" r="50"/><circle cx="215" cy="105" r="65"/><circle cx="285" cy="125" r="48"/><circle cx="960" cy="90" r="42"/><circle cx="1015" cy="78" r="54"/><circle cx="1070" cy="96" r="38"/></g><path d="M0 420 Q300 330 640 390 Q950 320 1200 400 V630 H0Z" fill="#5fc067"/><path d="M0 540 Q500 470 1200 530 V630 H0Z" fill="#48ab57"/><path d="M1080 520 V210" stroke="#fff" stroke-width="11" stroke-linecap="round"/>${heart(1080, 268, 7, '#ff4f77')}${inner(215, 260, 300, anthony())}${inner(665, 260, 300, heidi())}${inner(420, 250, 340, mom())}<path d="M0 560 Q500 520 1200 556 V630 H0Z" fill="#3b9a4b"/>${ballBody(130, 540, 48)}${ballFace(130, 540, 48)}<text x="590" y="205" text-anchor="middle" font-family="&quot;Baloo 2&quot;" font-weight="800" font-size="190" fill="#fff" stroke="#2f7a46" stroke-width="16" paint-order="stroke">Golf</text>`; }
const ART = {};
const av = { anthony: anthony(), heidi: heidi(), mom: mom(), satia: satia(), ayman: ayman(), lena: lena(), gma: grandma(), gpa: grandpa(), guest: guest() };
for (const k in animals) av[k] = `<g transform="translate(14 22) scale(.86)">${animals[k]()}</g><path d="M43 196 H157 V206 H43Z" fill="none"/>`;
for (const k in av) ART['av-' + k] = [200, 200, av[k]];
for (const k in backs) ART['back-' + k] = [200, 280, backs[k]()];
for (const k in faces) ART['f' + k] = [100, 100, faces[k]];
ART.icon = [200, 200, icon()]; ART.og = [1200, 630, og()];
if (typeof window !== 'undefined') window.ART = ART;
