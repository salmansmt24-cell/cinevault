import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
const validUrl=(v:unknown)=>{try{const u=new URL(String(v));return ["http:","https:"].includes(u.protocol)}catch{return false}};
export async function GET(req:Request){
 try{const u=await requireSession();assertPermission(u.role,"media:read");const id=new URL(req.url).searchParams.get("media_id");if(!id)return NextResponse.json({error:"media_id required"},{status:400});const r=await db.query("SELECT * FROM download_sources WHERE media_id=$1 ORDER BY priority DESC,created_at",[id]);return NextResponse.json({items:r.rows});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Request failed"},{status:403});}
}
export async function POST(req:Request){
 try{const u=await requireSession();assertPermission(u.role,"streams:manage");const b=await req.json();if(!b.media_id||!b.label?.trim()||!b.quality?.trim()||!validUrl(b.url))return NextResponse.json({error:"Content, label, quality and valid HTTP(S) URL are required"},{status:400});
 const r=await db.query("INSERT INTO download_sources(media_id,label,quality,format,file_size,url,priority,is_active) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",[b.media_id,b.label.trim(),b.quality.trim(),b.format||"auto",b.file_size||null,b.url,Number(b.priority)||0,b.is_active!==false]);return NextResponse.json({item:r.rows[0]},{status:201});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Create failed"},{status:400});}
}
