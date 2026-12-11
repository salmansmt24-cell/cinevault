import {NextResponse} from "next/server";
import {HeadObjectCommand} from "@aws-sdk/client-s3";
import {db} from "@/lib/db";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
import {MEDIA_BUCKET,storage,publicMediaUrl} from "@/lib/storage";
export async function POST(req:Request){
 let client:any;
 try{
  const user=await requireSession();assertPermission(user.role,"media:update");
  const b=await req.json();const mediaId=String(b.media_id||""),key=String(b.key||""),kind=String(b.kind||"");
  if(!mediaId||!key.startsWith("media/"+mediaId+"/")||!["video","image"].includes(kind))return NextResponse.json({error:"Invalid upload reference."},{status:400});
  const head=await storage.send(new HeadObjectCommand({Bucket:MEDIA_BUCKET,Key:key}));
  const contentType=String(head.ContentType||"");const size=Number(head.ContentLength||0);
  const isVideo=contentType==="video/mp4"||contentType==="video/webm";
  const isImage=["image/jpeg","image/png","image/webp","image/gif"].includes(contentType);
  if((kind==="video"&&!isVideo)||(kind==="image"&&!isImage)||size<1||size>1024*1024*1024)return NextResponse.json({error:"Uploaded file type or size is not allowed."},{status:415});
  const url=publicMediaUrl(key);const label=String(b.label||"").trim().slice(0,160)||String(b.file_name||"Uploaded file").slice(0,160);
  client=await db.connect();await client.query("BEGIN");
  const media=await client.query("SELECT id FROM media WHERE id=$1",[mediaId]);
  if(!media.rowCount){await client.query("ROLLBACK");return NextResponse.json({error:"Title not found."},{status:404});}
  let item;
  if(kind==="video"){
   const stream=await client.query("SELECT id FROM stream_sources WHERE media_id=$1 AND url=$2 LIMIT 1",[mediaId,url]);
   const s=stream.rowCount?stream:await client.query("INSERT INTO stream_sources(media_id,label,url,source_type,priority,is_active) VALUES($1,$2,$3,'direct',10,true) RETURNING id",[mediaId,label,url]);
   const download=await client.query("SELECT id FROM download_sources WHERE media_id=$1 AND url=$2 LIMIT 1",[mediaId,url]);
   const d=download.rowCount?download:await client.query("INSERT INTO download_sources(media_id,label,quality,format,file_size,url,priority,is_active) VALUES($1,$2,'Original',$3,$4,$5,10,true) RETURNING id",[mediaId,label,contentType==="video/webm"?"webm":"mp4",String(size),url]);
   item={kind:"video",stream_id:s.rows[0]?.id,download_id:d.rows[0]?.id,url};
  }else{
   const a=await client.query("INSERT INTO media_assets(media_id,asset_type,title,url,sort_order,is_active) VALUES($1,'screenshot',$2,$3,0,true) RETURNING id",[mediaId,label,url]);
   item={kind:"image",asset_id:a.rows[0].id,url};
  }
  await client.query("INSERT INTO audit_logs(actor_id,action,entity_type,entity_id,details) VALUES($1,'upload','media',$2,$3)",[user.id,mediaId,{key,kind,contentType,size}]);
  await client.query("COMMIT");return NextResponse.json({success:true,item,message:kind==="video"?"Video uploaded and connected to Watch and Download.":"Image uploaded to this title's gallery."},{status:201});
 }catch(e){if(client)try{await client.query("ROLLBACK");}catch{}return NextResponse.json({error:e instanceof Error?e.message:"Could not save uploaded file."},{status:400});}
 finally{client?.release();}
}
