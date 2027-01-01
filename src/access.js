// Confirms that a request really came through Cloudflare Access.
// The Worker checks this itself because its workers.dev address does not pass through the login.
let cache = { team: '', keys: [], at: 0 };

async function findKey(team, kid) {
  const hit = () => cache.team === team && cache.keys.find(k => k.kid === kid);
  const age = Date.now() - cache.at;
  if (hit() && age < 3600000) return hit();
  if (cache.team === team && age < 10000) return null; // unknown key ids can't force constant refetching
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) return null;
  cache = { team, keys: (await res.json()).keys, at: Date.now() };
  return hit();
}

const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const part = s => JSON.parse(new TextDecoder().decode(bytes(s)));

export async function checkAccess(request, env) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion'), team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD;
  if (!token || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team || '') || !aud) return false;
  const pieces = token.split('.');
  if (pieces.length !== 3) return false;
  let head, claims, signature;
  try { head = part(pieces[0]); claims = part(pieces[1]); signature = bytes(pieces[2]); } catch { return false; }
  if (head.alg !== 'RS256') return false;
  const jwk = await findKey(team, head.kid);
  if (!jwk) return false;
  const rsa = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, rsa, false, ['verify']);
  if (!await crypto.subtle.verify(rsa.name, key, signature, new TextEncoder().encode(pieces[0] + '.' + pieces[1]))) return false;
  const now = Date.now() / 1000;
  return claims.iss === `https://${team}` && [claims.aud].flat().includes(aud) && claims.exp > now && !(claims.nbf > now + 30);
}
