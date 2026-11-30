import { json } from "../_lib/auth.js";
export async function onRequestPost({request,env}) {
  if(!env.CONTACTS)return json({error:"Contact service is not configured."},503);
  let body;try{body=await request.json();}catch{return json({error:"Invalid request."},400);}
  const name=String(body.name||"").trim().slice(0,100),email=String(body.email||"").trim().slice(0,180),message=String(body.message||"").trim().slice(0,3000);
  if(!name||!/^\S+@\S+\.\S+$/.test(email)||!message)return json({error:"Please complete all fields with a valid email."},400);
  await env.CONTACTS.prepare("INSERT INTO enquiries(name,email,message,created_at) VALUES(?,?,?,datetime('now'))").bind(name,email,message).run();
  return json({ok:true});
}