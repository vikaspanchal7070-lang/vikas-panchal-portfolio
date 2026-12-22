export async function onRequestGet({ params, env }) {
  if(!env.PORTFOLIO_BUCKET)return new Response("Storage unavailable",{status:503});
  const key=String(params.key||"");
  if(!/^projects-[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-f0-9-]+\.(jpg|png|webp|avif|pdf)$/.test(key))return new Response("Not found",{status:404});
  const object=await env.PORTFOLIO_BUCKET.get(key);
  if(!object)return new Response("Not found",{status:404});
  const headers=new Headers(); object.writeHttpMetadata(headers); headers.set("etag",object.httpEtag); headers.set("Cache-Control","public, max-age=31536000, immutable"); headers.set("X-Content-Type-Options","nosniff"); if(key.endsWith(".pdf")) headers.set("Content-Disposition","inline; filename=brochure.pdf");
  return new Response(object.body,{headers});
}