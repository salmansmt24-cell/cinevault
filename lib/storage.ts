import {S3Client} from "@aws-sdk/client-s3";
export const MEDIA_BUCKET="cinevault-media";
export const storage=new S3Client({region:process.env.AWS_REGION||"ap-southeast-1",endpoint:process.env.AWS_ENDPOINT_URL_S3,forcePathStyle:true,credentials:{accessKeyId:process.env.AWS_ACCESS_KEY_ID||"",secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY||""}});
export function publicMediaUrl(key:string){const endpoint=process.env.AWS_ENDPOINT_URL_S3;if(!endpoint)throw new Error("Object storage is not configured.");return endpoint.replace(/\/$/,"")+"/"+MEDIA_BUCKET+"/"+key.split("/").map(encodeURIComponent).join("/");}
