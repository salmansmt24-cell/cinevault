import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
export type Role = "super_admin" | "admin" | "editor" | "manager";
export type SessionUser = { id:string; email:string; name:string; role:Role };
const cookieName = "cinevault_session";
function secret(){ const s=process.env.SESSION_SECRET; if(!s || s.length<32) throw new Error("SESSION_SECRET must be at least 32 characters"); return new TextEncoder().encode(s); }
export async function createSession(user:SessionUser){ const token=await new SignJWT(user).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("8h").sign(secret()); const jar=await cookies(); jar.set(cookieName,token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:8*60*60}); }
export async function getSession():Promise<SessionUser|null>{ try { const jar=await cookies(); const token=jar.get(cookieName)?.value; if(!token)return null; const {payload}=await jwtVerify(token,secret()); if(!payload.id||!payload.email||!payload.role)return null; const q=await db.query("SELECT id,email,name,role,status FROM users WHERE id=$1",[payload.id]); const u=q.rows[0]; if(!u||u.status!=="active")return null; return {id:u.id,email:u.email,name:u.name,role:u.role}; } catch { return null; } }
export async function requireSession(){ const user=await getSession(); if(!user) throw new Error("UNAUTHENTICATED"); return user; }
export async function clearSession(){ const jar=await cookies(); jar.delete(cookieName); }
