const COOKIE = "vp_admin_session";
const SESSION_SECONDS = 60 * 60 * 8;

function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromB64url(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}
async function hmac(secret, value) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
export async function createSession(secret) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })));
  return payload + "." + b64url(await hmac(secret, payload));
}
export async function isAdmin(request, env) {
  if (!env.ADMIN_SESSION_SECRET) return false;
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.split(";").map(v => v.trim()).find(v => v.startsWith(COOKIE + "="));
  if (!match) return false;
  const token = match.slice(COOKIE.length + 1);
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const expected = await hmac(env.ADMIN_SESSION_SECRET, parts[0]);
  const supplied = fromB64url(parts[1]);
  if (expected.length !== supplied.length || !crypto.subtle.timingSafeEqual) {
    let diff = 0; for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ (supplied[i] || 0);
    if (diff !== 0) return false;
  } else if (!crypto.subtle.timingSafeEqual(expected, supplied)) return false;
  try {
    const data = JSON.parse(new TextDecoder().decode(fromB64url(parts[0])));
    return data.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}
export function sessionCookie(token) {
  return COOKIE + "=" + token + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + SESSION_SECONDS;
}
export function clearSessionCookie() {
  return COOKIE + "=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}
export async function requireAdmin(request, env) {
  if (!(await isAdmin(request, env))) return json({ error: "Unauthorized" }, 401);
  return null;
}
