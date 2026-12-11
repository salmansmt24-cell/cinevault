import {NextResponse} from "next/server";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
import {resolveDownloadSource} from "@/lib/download-links";

const validHttpUrl=(value:unknown)=>{try{const u=new URL(String(value));return (u.protocol==="http:"||u.protocol==="https:")&&Boolean(u.hostname);}catch{return false;}};

export async function POST(req:Request){
 let client;
 try{
  const user=await requireSession();
  assertPermission(user.role,"streams:manage");
  const body=await req.json();
  const mediaId=String(body.media_id||"");
  const originalUrl=String(body.url||"").trim();
  if(!mediaId||!validHttpUrl(originalUrl))return NextResponse.json({error:"Choose a title and provide one valid HTTP(S) source URL."},{status:400});
  const source=resolveDownloadSource(originalUrl);
  const label=(typeof body.label==="string"&&body.label.trim())?body.label.trim():({youtube:"YouTube",google_drive:"Google Drive",mega:"MEGA",direct:"Direct link"} as const)[source.provider];
  client=await db.connect();
  await client.query("BEGIN");
  // Serialize identical submissions for the same title so double-clicks/retries cannot create duplicate rows.
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))",[mediaId,originalUrl]);
  const media=await client.query("SELECT id FROM media WHERE id=$1",[mediaId]);
  if(!media.rowCount){await client.query("ROLLBACK");return NextResponse.json({error:"Selected title was not found."},{status:404});}
  let stream=await client.query("SELECT id FROM stream_sources WHERE media_id=$1 AND url=$2 ORDER BY created_at LIMIT 1",[mediaId,originalUrl]);
  let streamCreated=false;
  if(!stream.rowCount){
   stream=await client.query("INSERT INTO stream_sources(media_id,label,url,source_type,priority,is_active) VALUES($1,$2,$3,'auto',10,true) RETURNING id",[mediaId,label,originalUrl]);
   streamCreated=true;
  }
  let downloadId:string|null=null,downloadCreated=false;
  if(source.downloadable){
   let download=await client.query("SELECT id FROM download_sources WHERE media_id=$1 AND url=$2 ORDER BY created_at LIMIT 1",[mediaId,originalUrl]);
   if(!download.rowCount){
    download=await client.query("INSERT INTO download_sources(media_id,label,quality,format,file_size,url,priority,is_active) VALUES($1,$2,$3,'auto',NULL,$4,10,true) RETURNING id",[mediaId,label,source.provider==="youtube"?"YouTube managed":"Original",originalUrl]);
    downloadCreated=true;
   }
   downloadId=download.rows[0]?.id??null;
  }
  await client.query("COMMIT");
  return NextResponse.json({
   success:true,stream_id:stream.rows[0]?.id??null,download_id:downloadId,
   provider:source.provider,stream_created:streamCreated,download_created:downloadCreated,
   message:streamCreated||downloadCreated
    ?(source.downloadable?"One source synced to Watch and Download.":"One source synced to Watch. This provider does not expose a supported direct download.")
    :"This exact source is already added for this title. No duplicate was created."
  },{status:streamCreated||downloadCreated?201:200});
 }catch(error){
  if(client)try{await client.query("ROLLBACK");}catch{}
  return NextResponse.json({error:error instanceof Error?error.message:"Could not sync source link."},{status:400});
 }finally{client?.release();}
}
