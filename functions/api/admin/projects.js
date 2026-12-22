import { json, requireAdmin } from "../../_lib/auth.js";
const CATEGORIES = new Set(["social-media","website-banner","poster","packaging","brochure","logo","event-branding","web-design","other"]);
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const admin = url.searchParams.get("admin") === "1";
  if (admin) { const denied = await requireAdmin(request, env); if (denied) return denied; }
  if (!env.CONTACTS) return json({ error: "D1 binding CONTACTS is missing." }, 503);
  const query = admin
    ? await env.CONTACTS.prepare("SELECT id,title,category,description,client,year,featured,status,images,pdf_url,created_at,updated_at FROM projects ORDER BY created_at DESC").all()
    : await env.CONTACTS.prepare("SELECT id,title,category,description,client,year,featured,status,images,pdf_url,created_at FROM projects WHERE status='published' ORDER BY featured DESC, created_at DESC").all();
  return json({ projects: query.results || [] });
}
export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env); if (denied) return denied;
  if (!env.CONTACTS) return json({ error: "D1 binding CONTACTS is missing." }, 503);
  let body; try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
  const title = String(body.title || "").trim().slice(0,120), category = String(body.category || "");
  const description = String(body.description || "").trim().slice(0,4000);
  const client = String(body.client || "").trim().slice(0,120), year = String(body.year || "").trim().slice(0,4);
  const status = body.status === "published" ? "published" : "draft";
  const featured = body.featured ? 1 : 0;
  const images = Array.isArray(body.images) ? body.images.filter(x => typeof x === "string" && x.startsWith("/media/") && !x.toLowerCase().endsWith(".pdf")).slice(0,20) : [];
  const pdfUrl = category === "brochure" && typeof body.pdfUrl === "string" && /^\/media\/projects-[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-f0-9-]+\.pdf$/.test(body.pdfUrl) ? body.pdfUrl : "";
  if (!title || !CATEGORIES.has(category)) return json({ error: "Title and a valid category are required." }, 400);
  const result = await env.CONTACTS.prepare("INSERT INTO projects (title,category,description,client,year,featured,status,images,pdf_url,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,datetime('now'),datetime('now'))")
    .bind(title,category,description,client,year,featured,status,JSON.stringify(images),pdfUrl).run();
  return json({ ok:true, id:result.meta.last_row_id });
}