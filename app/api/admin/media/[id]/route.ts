import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
const slugOk=(s:unknown)=>typeof s==="string"&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){
 try{
  const u=await requireSession();assertPermission(u.role,"media:update");
  const {id}=await params;const b=await req.json();
  const allowed=["title","slug","synopsis","media_type","category_id","release_year","poster_url","backdrop_url","language","country","rating","status","is_pinned","is_featured","is_trending","runtime_minutes","seo_title","seo_description"];
  const keys=Object.keys(b).filter(k=>allowed.includes(k));
  if(!keys.length)return NextResponse.json({error:"No valid fields supplied"},{status:400});
  if(b.slug!==undefined&&!slugOk(b.slug))return NextResponse.json({error:"Invalid slug"},{status:400});
  if(b.media_type!==undefined&&!["movie","drama","series","anime","documentary","tv_show","short_film","reality_show","web_series","other"].includes(b.media_type))return NextResponse.json({error:"Invalid media type"},{status:400});
  if(b.status!==undefined&&!["draft","review","published","scheduled","archived"].includes(b.status))return NextResponse.json({error:"Invalid status"},{status:400});
  if(b.status==="published")assertPermission(u.role,"media:publish");
  if((b.is_pinned!==undefined||b.is_featured!==undefined||b.is_trending!==undefined)&&!["super_admin","admin","manager"].includes(u.role))return NextResponse.json({error:"Forbidden"},{status:403});
  const sets:string[]=[];const vals:unknown[]=[];
  for(const k of keys){vals.push(b[k]);sets.push(k+"=$"+vals.length);}
  if(b.status==="published")sets.push("published_at=COALESCE(published_at,now())");
  vals.push(u.id);sets.push("updated_by=$"+vals.length);sets.push("updated_at=now()");
  vals.push(id);
  const q=await db.query("UPDATE media SET "+sets.join(",")+" WHERE id=$"+vals.length+" RETURNING *",vals);
  if(!q.rowCount)return NextResponse.json({error:"Media not found"},{status:404});
  await db.query("INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,details) VALUES($1,'update','media',$2,$3)",[u.id,id,b]);
  return NextResponse.json({item:q.rows[0]});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Update failed"},{status:403});}
}
export async function DELETE(_req:Request,{params}:{params:Promise<{id:string}>}){
 try{const u=await requireSession();assertPermission(u.role,"media:delete");const {id}=await params;
  const q=await db.query("DELETE FROM media WHERE id=$1 RETURNING id",[id]);if(!q.rowCount)return NextResponse.json({error:"Media not found"},{status:404});
  await db.query("INSERT INTO audit_logs(actor_id,action,entity_type,entity_id) VALUES($1,'delete','media',$2)",[u.id,id]);return NextResponse.json({ok:true});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Delete failed"},{status:403});}
}
