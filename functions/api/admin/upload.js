import { json, requireAdmin } from "../../_lib/auth.js";
export async function onRequestPost({ request, env }) {
  const denied=await requireAdmin(request,env); if(denied)return denied;
  if(!env.PORTFOLIO_BUCKET)return json({error:"R2 binding PORTFOLIO_BUCKET is missing."},503);
  const form=await request.formData(), file=form.get("file");
  if(!(file instanceof File))return json({error:"Choose an image file."},400);
  const types={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif","application/pdf":"pdf"};
  const ext=types[file.type]; if(!ext)return json({error:"Only JPG, PNG, WEBP, AVIF images and PDF files are allowed."},415);
  const limit=ext==="pdf"?30*1024*1024:8*1024*1024;
  if(file.size>limit)return json({error:ext==="pdf"?"PDF files must be 30 MB or smaller.":"Each image must be 8 MB or smaller."},413);
  const key="projects-"+new Date().toISOString().slice(0,10)+"-"+crypto.randomUUID()+"."+ext;
  await env.PORTFOLIO_BUCKET.put(key,file.stream(),{httpMetadata:{contentType:file.type,cacheControl:"public, max-age=31536000, immutable"}});
  return json({ok:true,key,url:"/media/"+key,kind:ext==="pdf"?"pdf":"image"});
}