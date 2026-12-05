import Link from "next/link";
import {notFound} from "next/navigation";
import {db} from "@/lib/db";
import {resolveDownloadSource} from "@/lib/download-links";
import VideoPlayer from "@/components/VideoPlayer";
import SiteHeader from "@/components/SiteHeader";
export const dynamic="force-dynamic";
export default async function WatchPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{episode?:string}>}){
 const {slug}=await params;const {episode}=await searchParams;
 const m=await db.query("SELECT id,title,slug FROM media WHERE slug=$1 AND status='published'",[slug]);if(!m.rowCount)notFound();
 const downloads=await db.query("SELECT id,label,quality,format,file_size,download_count,url FROM download_sources WHERE media_id=$1 AND is_active=true ORDER BY priority DESC,quality",[m.rows[0].id]);
 let sources;
 if(episode){sources=await db.query("SELECT ss.id,ss.label,ss.url,ss.source_type FROM stream_sources ss JOIN episodes e ON e.id=ss.episode_id JOIN seasons s ON s.id=e.season_id WHERE s.media_id=$1 AND e.id=$2 AND ss.is_active=true ORDER BY ss.priority DESC,ss.created_at",[m.rows[0].id,episode]);}
 else{sources=await db.query("SELECT id,label,url,source_type FROM stream_sources WHERE media_id=$1 AND is_active=true ORDER BY priority DESC,created_at",[m.rows[0].id]);}
 return <div className="cv-app"><SiteHeader/><main className="cv-watch-shell"><Link href={`/title/${slug}`} className="cv-crumb">← Back to title details</Link><div className="cv-watch-heading"><div className="cv-kicker">NOW PLAYING ON CINEVAULT</div><h1>{m.rows[0].title}</h1><p>Choose an available server and enjoy the show.</p></div><div className="cv-player-wrap"><VideoPlayer sources={sources.rows}/></div>{downloads.rows.length>0&&<section className="cv-content-section"><div className="cv-section-head"><div><div className="cv-kicker">OFFLINE VIEWING</div><h2>Download this title</h2></div></div><div className="cv-download-list">{downloads.rows.map((d:any)=>{const action=resolveDownloadSource(d.url).action;return <div className="cv-download-row" key={d.id}><div className="cv-download-quality">{d.quality}</div><div className="cv-download-info"><b>{d.label}</b><small>{String(d.format).toUpperCase()} {d.file_size?"· "+d.file_size:""}</small></div><Link className="cv-primary cv-download-btn" href={"/api/downloads/"+d.id}>⇩ {action}</Link></div>})}</div></section>}<p className="cv-authorized-note">Only use stream sources you own or are authorized to distribute.</p></main><footer className="cv-footer"><Link href="/" className="cv-brand"><span className="cv-brand-mark">▶</span><span>Cine<span>Vault</span></span></Link><p>Discover stories worth watching.</p><small>© {new Date().getFullYear()} CineVault.</small></footer></div>;
}