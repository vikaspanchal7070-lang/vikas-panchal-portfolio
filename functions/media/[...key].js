export async function onRequestGet({ params, env }) {
  if(!env.PORTFOLIO_BUCKET)return new Response("Storage unavailable",{status:503});
  const key=String(params.key||"");
  if(!key.startsWith("projects/")||key.includes(".."))return new Response("Not found",{status:404});
  const object=await env.PORTFOLIO_BUCKET.get(key);
  if(!object)return new Response("Not found",{status:404});
  const headers=new Headers();
  object.writeHttpMetadata(headers); headers.set("etag",object.httpEtag); headers.set("Cache-Control","public, max-age=31536000, immutable");
  return new Response(object.body,{headers});
}