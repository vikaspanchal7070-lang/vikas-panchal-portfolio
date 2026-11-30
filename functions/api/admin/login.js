import { createSession, sessionCookie, json } from "../../_lib/auth.js";
export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) return json({ error: "Admin login is not configured yet." }, 503);
  let body; try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const supplied = String(body.password || "");
  const a = new TextEncoder().encode(supplied), b = new TextEncoder().encode(env.ADMIN_PASSWORD);
  let diff = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  if (diff !== 0) return json({ error: "Incorrect password." }, 401);
  const token = await createSession(env.ADMIN_SESSION_SECRET);
  return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(token) });
}