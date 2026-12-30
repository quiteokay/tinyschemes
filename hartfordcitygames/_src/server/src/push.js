// "It's your turn" on an iPhone that has the app closed. Apple's service (APNs) wants a signed token; the key is a secret in Cloudflare: APNS_KEY (the text of the .p8 file), APNS_KEY_ID, APNS_TEAM_ID.
// Without them nothing is sent, and the app doesn't offer notifications
const TOPIC = 'com.tinyschemes.app', enc = new TextEncoder(), b64 = x => btoa(typeof x === 'string' ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const canPush = env => !!(env.APNS_KEY && env.APNS_KEY_ID && env.APNS_TEAM_ID);
let made = null; // the signed token works for an hour and shouldn't be renewed more than every 20 minutes
export async function token(env, now = Date.now()) {
  if (made && made.id === env.APNS_KEY_ID && now - made.ts < 40 * 6e4) return made.t;
  const der = Uint8Array.from(atob(env.APNS_KEY.replace(/-----[^-]+-----|\\n|\s/g, '')), c => c.charCodeAt(0)), key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const s = b64(JSON.stringify({ alg: 'ES256', kid: env.APNS_KEY_ID })) + '.' + b64(JSON.stringify({ iss: env.APNS_TEAM_ID, iat: Math.floor(now / 1000) }));
  made = { id: env.APNS_KEY_ID, ts: now, t: s + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(s))) }; return made.t;
}
const TURN = { en: 'It’s your turn', de: 'Du bist dran', es: 'Es tu turno', zh: '轮到你了', ar: 'إجا دورك' };
const JOIN = { en: '% is at your table', de: '% ist an deinem Tisch', es: '% está en tu mesa', zh: '% 来到你的牌桌', ar: '% على طاولتك' };
const GAME = { golf: { en: 'Golf', zh: '高尔夫', ar: 'غولف' }, shanghai: { en: 'Shanghai', zh: '上海', ar: 'شنغهاي' }, cafe: { en: 'Café Spies', de: 'Café-Spione', es: 'Espías del café', zh: '咖啡馆间谍', ar: 'جواسيس الكافيه' }, harbor: { en: 'Harbor & Hearth', de: 'Hafen & Herd', es: 'Puerto y Hogar', zh: '海港与家园', ar: 'المرفأ والبيت' } };
export const words = (g, lang, who) => { const L = Object.hasOwn(TURN, lang) ? lang : 'en', G = GAME[g] || { en: 'TinySchemes' }; return { title: G[L] || G.en, body: who ? JOIN[L].replace('%', () => who) : TURN[L] }; };
// one device. Answers false if Apple says this device doesn't have the app any more
export async function send(env, d, code, g, who) { // who: somebody sat down at their table
  const url = (env.APNS_URL || (d.env === 'dev' ? 'https://api.sandbox.push.apple.com' : 'https://api.push.apple.com')) + '/3/device/' + d.tok;
  try {
    const r = await fetch(url, { method: 'POST', headers: { authorization: 'bearer ' + await token(env), 'apns-topic': TOPIC, 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + 86400), 'apns-collapse-id': code }, body: JSON.stringify({ aps: { alert: words(g, d.lang, who), sound: 'default', badge: 1, 'thread-id': code }, t: code, g }) });
    if (r.ok) return true; const why = (await r.json().catch(() => ({}))).reason || ''; console.error('push', r.status, why); return !(r.status === 410 || why === 'BadDeviceToken' || why === 'DeviceTokenNotForTopic');
  } catch (e) { console.error('push', String(e)); return true; }
}
// who a card table is waiting for: the one whose turn it is, or everybody who still has to do something between two holes
export function ups(S) {
  const P = Array.isArray(S.seats) ? S.seats : [], gone = i => !P[i] || P[i].ai || (((S.meta || {}).cover || {})[i] || {}).on, bits = n => { let c = 0; for (; n; n &= n - 1) c++; return c; };
  if (S.meta && S.meta.pause && S.meta.pause.on) return []; if (S.phase === 'play') return gone(S.turn) ? [] : [P[S.turn].k];
  const left = S.phase === 'tee' ? P.map((p, i) => i).filter(i => bits((S.up || [])[i] | 0) < 2) : S.phase === 'holeend' ? P.map((p, i) => i).filter(i => !(S.ready || {})[i]) : [], who = left.filter(i => !gone(i)); return who.map(i => P[i].k);
}
// and who gets a message about it: between two holes only the very last one
export const waiting = S => { const L = ups(S); return L.length === 1 ? L : []; };
