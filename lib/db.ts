import {Pool} from "pg";
const globalForPg=globalThis as unknown as {pgPool?:Pool};
const raw=process.env.DATABASE_URL;
const connectionString=raw?.replace(/([?&])sslmode=(require|prefer|verify-ca)(?=&|$)/i,"$1sslmode=verify-full");
export const db=globalForPg.pgPool??new Pool({connectionString,ssl:process.env.NODE_ENV==="production"?{rejectUnauthorized:true}:undefined,max:5,idleTimeoutMillis:30000,connectionTimeoutMillis:10000});
if(process.env.NODE_ENV!=="production")globalForPg.pgPool=db;
