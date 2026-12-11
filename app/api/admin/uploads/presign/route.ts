import {NextResponse} from "next/server";
import {PutObjectCommand} from "@aws-sdk/client-s3";
import {getSignedUrl} from "@aws-sdk/s3-request-presigner";
import {randomUUID} from "node:crypto";
import {requireSession} from "@/lib/auth";
import {assertPermission} from "@/lib/rbac";
import {MEDIA_BUCKET,storage,publicMediaUrl} from "@/lib/storage";
const MAX_BYTES=1024*1024*1024;
const types:Record<string,{kind:"video"|"image";ext:string}>={
 "video/mp4":{kind:"video",ext:"mp4"},"video/webm":{kind:"video",ext:"webm"},
 "image/jpeg":{kind:"image",ext:"jpg"},"image/png":{kind:"image",ext:"png"},
 "image/webp":{kind:"image",ext:"webp"},"image/gif":{kind:"image",ext:"gif"}
};
export async function POST(req:Request){
 try{
  const user=await requireSession();assertPermission(user.role,"media:update");
  const b=await req.json();const type=types[String(b.content_type||"").toLowerCase()];
  const size=Number(b.size);const mediaId=String(b.media_id||"");
  if(!mediaId||!type||!Number.isSafeInteger(size)||size<1||size>MAX_BYTES)return NextResponse.json({error:"Choose a title and a supported file up to 1 GB (MP4/WebM video or JPG/PNG/WebP/GIF image)."},{"status":400});
  const name=String(b.file_name||"upload").normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g,"-").slice(-100)||"upload";
  const key="media/"+mediaId+"/"+randomUUID()+"-"+name.replace(/\.[^.]+$/,"")+"."+type.ext;
  const command=new PutObjectCommand({Bucket:MEDIA_BUCKET,Key:key,ContentType:String(b.content_type),CacheControl:"public, max-age=31536000, immutable"});
  const uploadUrl=await getSignedUrl(storage,command,{expiresIn:900});
  return NextResponse.json({upload_url:uploadUrl,public_url:publicMediaUrl(key),key,kind:type.kind,expires_in:900});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Could not prepare upload."},{status:400});}
}
