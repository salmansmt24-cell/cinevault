import {NextResponse} from "next/server";
import {db} from "@/lib/db";
export const dynamic="force-dynamic";
export async function GET(_req:Request,{params}:{params:Promise<{slug:string}>}){
 try{
  const {slug}=await params;
  const m=await db.query("SELECT m.*,c.name AS category_name FROM media m LEFT JOIN categories c ON c.id=m.category_id WHERE m.slug=$1 AND m.status='published'",[slug]);
  if(!m.rowCount)return NextResponse.json({error:"Title not found"},{status:404});
  const seasons=await db.query("SELECT s.id,s.season_number,s.title,COALESCE(json_agg(json_build_object('id',e.id,'episode_number',e.episode_number,'title',e.title,'synopsis',e.synopsis) ORDER BY e.episode_number) FILTER(WHERE e.id IS NOT NULL),'[]') AS episodes FROM seasons s LEFT JOIN episodes e ON e.season_id=s.id WHERE s.media_id=$1 GROUP BY s.id ORDER BY s.season_number",[m.rows[0].id]);
  return NextResponse.json({item:m.rows[0],seasons:seasons.rows});
 }catch{return NextResponse.json({error:"Catalog temporarily unavailable"},{status:503});}
}
