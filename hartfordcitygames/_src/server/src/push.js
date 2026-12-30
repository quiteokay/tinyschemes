// "It's your turn" on the iPhone app. Only for people who switched it on there and aren't at the table right now.
// Needs three secrets in Cloudflare: APNS_KEY (the .p8 file's text), APNS_KEY_ID and APNS_TEAM_ID. Without them nothing is sent and everything else works.
// The texts are in the app, in the phone's language. Apple only gets: which game, whose turn (a player's name at that table) and the table code.
const at = (ns, name) => ns.get(ns.idFromName(name)), b64 = s => btoa(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
export const canPush = env => !!(env.APNS_KEY && env.APNS_KEY_ID && env.APNS_TEAM_ID);

// Apple wants a signed pass that is between 20 and 60 minutes old. One record makes it for all tables (Code 'apns', in index.js)
export async function pass(env, now = Date.now()) {
  const der = Uint8Array.from(atob(env.APNS_KEY.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const text = b64(JSON.stringify({ alg: 'ES256', kid: env.APNS_KEY_ID })) + '.' + b64(JSON.stringify({ iss: env.APNS_TEAM_ID, iat: Math.floor(now / 1000) }));
  return text + '.' + b64(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(text)))));
}

const KNOWN = ['golf', 'shanghai', 'tram', 'xw', 'stack', 'says', 'spot', 'flap', 'cafe', 'harbor'], word = g => KNOWN.includes(g) ? g : 'any'; // the app has a text for each of these
// what: { kind: 'turn' | 'join', g: game, code: table, name: who joined }
export const note = what => ({ aps: { alert: what.kind === 'join' ? { 'title-loc-key': 'push.join.title', 'loc-key': 'push.join.' + word(what.g), 'loc-args': [what.name] } : { 'title-loc-key': 'push.turn.title', 'loc-key': 'push.turn.' + word(what.g) }, sound: 'default', 'thread-id': what.code }, code: what.code, g: what.g });

export async function nudge(env, k, what) {
  if (!canPush(env)) return 0; let sent = 0;
  try {
    const id = await at(env.CODE, 'player:' + k).owner(); if (!id) return 0; const acct = at(env.ACCOUNT, id), phones = await acct.phones(what.kind + what.code); if (!phones.length) return 0;
    const jwt = await at(env.CODE, 'apns').jwt(), body = JSON.stringify(note(what));
    for (const p of phones) {
      const r = await fetch((env.APNS_URL || 'https://api.' + (p.dev ? 'sandbox.' : '') + 'push.apple.com') + '/3/device/' + p.t, { method: 'POST', body, headers: { authorization: 'bearer ' + jwt, 'apns-topic': env.APNS_TOPIC || 'com.tinyschemes.app', 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + 86400), 'apns-collapse-id': what.kind + '-' + what.code } });
      if (r.ok) { sent++; continue; } const why = await r.text().catch(() => ''); if (r.status === 410 || /BadDeviceToken|Unregistered|DeviceTokenNotForTopic/.test(why)) await acct.phone({ t: p.t }, false); else console.error('apns', r.status, why.slice(0, 200));
    }
  } catch (e) { console.error('apns', e); } return sent;
}

// Golf and Shanghai: who is everybody waiting for? The game itself runs on the phones, this only reads it
const bits = n => { let c = 0; for (; n; n >>= 1) c += n & 1; return c; };
export function waits(S) {
  try {
    if (!S || (S.meta && S.meta.pause && S.meta.pause.on)) return []; const cover = (S.meta && S.meta.cover) || {}, all = S.seats.map((_, i) => i);
    const L = S.phase === 'tee' ? all.filter(i => bits(S.up[i]) < 2) : S.phase === 'play' ? [S.turn] : S.phase === 'holeend' ? all.filter(i => !(S.ready || {})[i]) : [];
    return L.filter(i => S.seats[i] && !S.seats[i].ai && !(cover[i] && cover[i].on)).map(i => S.seats[i].k);
  } catch (e) { return []; }
}
