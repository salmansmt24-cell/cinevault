import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
export async function GET(req:Request){
 try{const u=await requireSession();assertPermission(u.role,"media:read");const season=new URL(req.url).searchParams.get("season_id");if(!season)return NextResponse.json({error:"season_id required"},{status:400});const r=await db.query("SELECT * FROM episodes WHERE season_id=$1 ORDER BY episode_number",[season]);return NextResponse.json({items:r.rows});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Request failed"},{status:403});}
}
export async function POST(req:Request){
 try{const u=await requireSession();assertPermission(u.role,"media:create");const b=await req.json();if(!b.season_id||!b.title||!Number.isInteger(Number(b.episode_number)))return NextResponse.json({error:"season_id, title and episode_number required"},{status:400});const r=await db.query("INSERT INTO episodes(season_id,episode_number,title,synopsis,duration_minutes) VALUES($1,$2,$3,$4,$5) RETURNING *",[b.season_id,Number(b.episode_number),b.title,b.synopsis||null,b.duration_minutes||null]);return NextResponse.json({item:r.rows[0]},{status:201});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Create failed"},{status:400});}
}