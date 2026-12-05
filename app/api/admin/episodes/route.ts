import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
export async function GET(req:Request){
 try{const u=await requireSession();assertPermission(u.role,"media:read");const p=new URL(req.url).searchParams;const season=p.get("season_id"),media=p.get("media_id");
  if(season){const r=await db.query("SELECT * FROM episodes WHERE season_id=$1 ORDER BY episode_number",[season]);return NextResponse.json({items:r.rows});}
  if(media){const r=await db.query("SELECT e.*,s.season_number,m.title AS media_title FROM episodes e JOIN seasons s ON s.id=e.season_id JOIN media m ON m.id=s.media_id WHERE s.media_id=$1 ORDER BY s.season_number,e.episode_number",[media]);return NextResponse.json({items:r.rows});}
  return NextResponse.json({error:"season_id or media_id required"},{status:400});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Request failed"},{status:403});}
}
export async function POST(req:Request){
 try{const u=await requireSession();assertPermission(u.role,"media:create");const b=await req.json();if(!b.season_id||!b.title||!Number.isInteger(Number(b.episode_number))||Number(b.episode_number)<1)return NextResponse.json({error:"season_id, title and positive episode_number required"},{status:400});const r=await db.query("INSERT INTO episodes(season_id,episode_number,title,synopsis,duration_minutes) VALUES($1,$2,$3,$4,$5) RETURNING *",[b.season_id,Number(b.episode_number),b.title.trim(),b.synopsis||null,b.duration_minutes||null]);return NextResponse.json({item:r.rows[0]},{status:201});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Create failed"},{status:400});}
}
