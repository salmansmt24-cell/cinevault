import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
const validUrl=(s:unknown)=>{try{const u=new URL(String(s));return ["http:","https:"].includes(u.protocol)}catch{return false}};
export async function GET(req:Request){
 try{const u=await requireSession();assertPermission(u.role,"media:read");const p=new URL(req.url).searchParams;const media=p.get("media_id"),episode=p.get("episode_id");
  if(!media&&!episode)return NextResponse.json({error:"media_id or episode_id required"},{status:400});
  const r=media?await db.query("SELECT * FROM stream_sources WHERE media_id=$1 ORDER BY priority DESC,created_at",[media]):await db.query("SELECT * FROM stream_sources WHERE episode_id=$1 ORDER BY priority DESC,created_at",[episode]);
  return NextResponse.json({items:r.rows});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Request failed"},{status:403});}
}
export async function POST(req:Request){
 try{const u=await requireSession();assertPermission(u.role,"streams:manage");const b=await req.json();if(!validUrl(b.url)||typeof b.label!=="string"||!b.label.trim()||(!b.media_id&&!b.episode_id)||(b.media_id&&b.episode_id))return NextResponse.json({error:"A valid HTTP(S) stream URL, label and exactly one media or episode target are required"},{status:400});
  const r=await db.query("INSERT INTO stream_sources(media_id,episode_id,label,url,source_type,priority,is_active) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",[b.media_id||null,b.episode_id||null,b.label.trim(),b.url,b.source_type||"auto",Number(b.priority)||0,b.is_active!==false]);return NextResponse.json({item:r.rows[0]},{status:201});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Create failed"},{status:400});}
}
