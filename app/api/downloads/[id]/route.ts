import {NextResponse} from "next/server";
import {db} from "@/lib/db";
export const dynamic="force-dynamic";
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
  try{
    const {id}=await params;
    const result=await db.query(
      "SELECT d.url FROM download_sources d JOIN media m ON m.id=d.media_id WHERE d.id=$1 AND d.is_active=true AND m.status='published' LIMIT 1",
      [id]
    );
    if(!result.rowCount)return NextResponse.json({error:"Download unavailable"},{status:404});
    // Download counting is best-effort: it must never prevent a valid link from opening.
    try{await db.query("UPDATE download_sources SET download_count=download_count+1 WHERE id=$1",[id]);}
    catch(error){console.error("Download count update failed:",error);}
    return NextResponse.redirect(result.rows[0].url,302);
  }catch(error){
    console.error("Download redirect failed:",error);
    return NextResponse.json({error:"Could not open this download link"},{status:503});
  }
}
