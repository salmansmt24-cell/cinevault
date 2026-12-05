import {NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import bcrypt from "bcryptjs";
import {db} from "@/lib/db";
export const runtime="nodejs";
export async function POST(req:Request){
 try{
  const supplied=req.headers.get("x-admin-setup-key")?.trim()||"";
  const expected=process.env.ADMIN_SETUP_KEY?.trim()||"";
  const a=Buffer.from(supplied),b=Buffer.from(expected);
  if(!expected||a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({error:"Setup key does not match the ADMIN_SETUP_KEY configured in Vercel."},{status:403});
  const body=await req.json();const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
  if(email!==(process.env.SUPER_ADMIN_EMAIL||"").trim().toLowerCase())return NextResponse.json({error:"Use the configured Super Admin email."},{status:403});
  if(typeof body.password!=="string"||body.password.length<12)return NextResponse.json({error:"Password must be at least 12 characters."},{status:400});
  if(typeof body.name!=="string"||!body.name.trim())return NextResponse.json({error:"Your display name is required."},{status:400});
  const hash=await bcrypt.hash(body.password,12);
  const result=await db.query("INSERT INTO users(email,name,password_hash,role) SELECT $1,$2,$3,'super_admin' WHERE NOT EXISTS (SELECT 1 FROM users) RETURNING id,email,name,role",[email,body.name.trim(),hash]);
  if(!result.rowCount)return NextResponse.json({error:"Initial setup has already been completed."},{status:409});
  return NextResponse.json({ok:true,message:"Super Admin account created. You can sign in now."});
 }catch(e){
  const message=e instanceof Error?e.message:"Unknown error";
  if(message.includes("users_single_super_admin_idx")||message.includes("duplicate key"))return NextResponse.json({error:"A Super Admin account already exists."},{status:409});
  return NextResponse.json({error:"Setup failed. Verify the Neon database connection and users table migration."},{status:500});
 }
}
