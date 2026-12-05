import {NextResponse} from "next/server";
import {db} from "@/lib/db";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 try{
  const p=new URL(req.url).searchParams;const q=(p.get("q")||"").trim();const type=p.get("type");const category=p.get("category");
  const r=await db.query(`SELECT m.id,m.title,m.slug,m.media_type,m.release_year,m.poster_url,m.backdrop_url,m.rating,m.language,m.country,m.is_pinned,m.is_featured,c.name AS category_name
   FROM media m LEFT JOIN categories c ON c.id=m.category_id
   WHERE m.status='published' AND ($1='' OR m.title ILIKE '%'||$1||'%' OR m.synopsis ILIKE '%'||$1||'%')
   AND ($2::text IS NULL OR m.media_type=$2) AND ($3::uuid IS NULL OR m.category_id=$3::uuid)
   ORDER BY m.is_pinned DESC,m.is_featured DESC,m.published_at DESC NULLS LAST,m.created_at DESC LIMIT 100`,[q,type||null,category||null]);
  const cats=await db.query("SELECT id,name,slug FROM categories WHERE is_active=true ORDER BY sort_order,name");
  return NextResponse.json({items:r.rows,categories:cats.rows});
 }catch{return NextResponse.json({error:"Catalog temporarily unavailable"},{status:503});}
}
