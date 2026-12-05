import Link from "next/link";
import {notFound} from "next/navigation";
import {db} from "@/lib/db";
import VideoPlayer from "@/components/VideoPlayer";
export const dynamic="force-dynamic";
export default async function WatchPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{episode?:string}>}){
 const {slug}=await params;const {episode}=await searchParams;
 const m=await db.query("SELECT id,title,slug FROM media WHERE slug=$1 AND status='published'",[slug]);if(!m.rowCount)notFound();
 let sources;
 if(episode){sources=await db.query("SELECT ss.id,ss.label,ss.url,ss.source_type FROM stream_sources ss JOIN episodes e ON e.id=ss.episode_id JOIN seasons s ON s.id=e.season_id WHERE s.media_id=$1 AND e.id=$2 AND ss.is_active=true ORDER BY ss.priority DESC,ss.created_at",[m.rows[0].id,episode]);}
 else{sources=await db.query("SELECT id,label,url,source_type FROM stream_sources WHERE media_id=$1 AND is_active=true ORDER BY priority DESC,created_at",[m.rows[0].id]);}
 return <><header className="nav"><Link href={`/title/${slug}`}>← Back to details</Link><strong style={{margin:"auto"}}>CineVault Player</strong></header><main className="shell"><h1>{m.rows[0].title}</h1><VideoPlayer sources={sources.rows}/><p className="muted" style={{marginTop:16}}>Only use stream sources you own or are authorized to distribute.</p></main></>;
}
