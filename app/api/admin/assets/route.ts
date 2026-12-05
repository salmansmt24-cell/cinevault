import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
const validUrl=(value:unknown)=>{try{const u=new URL(String(value));return ["http:","https:"].includes(u.protocol)}catch{return false}};
export async function GET(req:Request){
 try{const user=await requireSession();assertPermission(user.role,"media:read");const id=new URL(req.url).searchParams.get("media_id");if(!id)return NextResponse.json({error:"media_id required"},{status:400});const r=await db.query("SELECT * FROM media_assets WHERE media_id=$1 ORDER BY asset_type,sort_order,created_at",[id]);return NextResponse.json({items:r.rows});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Request failed"},{status:403});}
}
export async function POST(req:Request){
 try{const user=await requireSession();assertPermission(user.role,"media:update");const b=await req.json();if(!b.media_id||!["trailer","screenshot"].includes(b.asset_type)||!validUrl(b.url))return NextResponse.json({error:"Choose a title, asset type and valid HTTP(S) URL."},{status:400});const r=await db.query("INSERT INTO media_assets(media_id,asset_type,title,url,sort_order,is_active) VALUES($1,$2,$3,$4,$5,true) RETURNING *",[b.media_id,b.asset_type,String(b.title||"").slice(0,160),b.url,Number(b.sort_order)||0]);return NextResponse.json({item:r.rows[0]},{status:201});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not save asset."},{status:400});}
}