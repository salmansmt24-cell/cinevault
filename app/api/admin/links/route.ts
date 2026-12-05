import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
import {resolveDownloadSource} from "@/lib/download-links";

export async function POST(req:Request){
 try{
  const user=await requireSession();
  assertPermission(user.role,"streams:manage");
  const body=await req.json();
  if(!body.media_id||typeof body.url!=="string"||!body.url.trim()){
   return NextResponse.json({error:"Choose a title and provide one source URL."},{status:400});
  }
  let source;
  try{source=resolveDownloadSource(body.url.trim());}
  catch{return NextResponse.json({error:"Please provide a valid HTTP(S) URL."},{status:400});}
  const label=(typeof body.label==="string"&&body.label.trim())?body.label.trim():(
   {youtube:"YouTube",google_drive:"Google Drive",mega:"MEGA",direct:"Direct link"} as const
  )[source.provider];
  const result=await db.query(
   `WITH stream AS (
      INSERT INTO stream_sources(media_id,label,url,source_type,priority,is_active)
      VALUES($1,$2,$3,'auto',10,true) RETURNING id
    ), download AS (
      INSERT INTO download_sources(media_id,label,quality,format,file_size,url,priority,is_active)
      SELECT $1,$2,$4,'auto',NULL,$5,10,true
      WHERE $6 <> 'youtube'
      RETURNING id
    )
    SELECT (SELECT id FROM stream LIMIT 1) AS stream_id,
           (SELECT id FROM download LIMIT 1) AS download_id`,
   [body.media_id,label,body.url.trim(),source.provider==="youtube"?"YouTube managed":"Auto detected",source.url,source.provider]
  );
  return NextResponse.json({
   success:true,
   stream_id:result.rows[0]?.stream_id,
   download_id:result.rows[0]?.download_id??null,
   provider:source.provider,
   message:source.provider==="youtube"
    ?"Link synced to public watch servers. YouTube manages playback; no separate download link was created."
    :"Link synced to public watch and download options."
  },{status:201});
 }catch(error){
  return NextResponse.json({error:error instanceof Error?error.message:"Could not sync source link."},{status:400});
 }
}
