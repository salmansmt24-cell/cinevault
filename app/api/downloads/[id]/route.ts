import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {resolveDownloadSource} from "@/lib/download-links";
export const dynamic="force-dynamic";
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 try{
  const {id}=await params;
  const result=await db.query(
   "SELECT d.url FROM download_sources d JOIN media m ON m.id=d.media_id WHERE d.id=$1 AND d.is_active=true AND m.status='published' LIMIT 1",
   [id]
  );
  if(!result.rowCount)return NextResponse.json({error:"Download unavailable"},{status:404});
  let destination:string;
  try{
   const source=resolveDownloadSource(result.rows[0].url);
   destination=source.url;
   if(source.provider==="youtube")return NextResponse.json({error:"YouTube playback is available on its provider. A direct download is not offered."},{status:409});
  }catch{return NextResponse.json({error:"This source URL is invalid."},{status:422});}
  try{await db.query("UPDATE download_sources SET download_count=download_count+1 WHERE id=$1",[id]);}
  catch(error){console.error("Download count update failed:",error);}
  return NextResponse.redirect(destination,302);
 }catch(error){
  console.error("Download redirect failed:",error);
  return NextResponse.json({error:"Could not open this download link"},{status:503});
 }
}
