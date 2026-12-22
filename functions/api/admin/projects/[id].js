import { json, requireAdmin } from "../../../_lib/auth.js";
export async function onRequestPut({ request, env, params }) {
  const denied = await requireAdmin(request, env); if (denied) return denied;
  let body; try { body = await request.json(); } catch { return json({error:"Invalid JSON."},400); }
  const id = Number(params.id); if (!Number.isInteger(id)) return json({error:"Invalid project ID."},400);
  const title=String(body.title||"").trim().slice(0,120), category=String(body.category||"");
  const allowed=["social-media","website-banner","poster","packaging","brochure","logo","event-branding","web-design","other"];
  if(!title||!allowed.includes(category)) return json({error:"Title and valid category are required."},400);
  const images=Array.isArray(body.images)?body.images.filter(x=>typeof x==="string"&&x.startsWith("/media/")&&!x.toLowerCase().endsWith(".pdf")).slice(0,20):[];
  const pdfUrl=category==="brochure"&&typeof body.pdfUrl==="string"&&/^\/media\/projects-[0-9]{4}-[0-9]{2}-[0-9a-f-]+\.pdf$/.test(body.pdfUrl)?body.pdfUrl:"";
  await env.CONTACTS.prepare("UPDATE projects SET title=?,category=?,description=?,client=?,year=?,featured=?,status=?,images=?,pdf_url=?,updated_at=datetime('now') WHERE id=?")
    .bind(title,category,String(body.description||"").slice(0,4000),String(body.client||"").slice(0,120),String(body.year||"").slice(0,4),body.featured?1:0,body.status==="published"?"published":"draft",JSON.stringify(images),pdfUrl,id).run();
  return json({ok:true});
}
export async function onRequestDelete({ request, env, params }) {
  const denied=await requireAdmin(request,env); if(denied)return denied;
  const id=Number(params.id); if(!Number.isInteger(id))return json({error:"Invalid project ID."},400);
  await env.CONTACTS.prepare("DELETE FROM projects WHERE id=?").bind(id).run();
  return json({ok:true});
}