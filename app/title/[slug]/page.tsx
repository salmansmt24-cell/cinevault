import Link from "next/link";
import {notFound} from "next/navigation";
import {db} from "@/lib/db";
export const dynamic="force-dynamic";
export default async function TitlePage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const r=await db.query("SELECT m.*,c.name AS category_name FROM media m LEFT JOIN categories c ON c.id=m.category_id WHERE m.slug=$1 AND m.status='published'",[slug]);
 if(!r.rowCount)notFound();const m=r.rows[0];
 const seasons=await db.query("SELECT s.id,s.season_number,s.title,e.id AS episode_id,e.episode_number,e.title AS episode_title FROM seasons s LEFT JOIN episodes e ON e.season_id=s.id WHERE s.media_id=$1 ORDER BY s.season_number,e.episode_number",[m.id]);
 return <><header className="nav"><Link href="/">← CineVault</Link><span style={{marginLeft:"auto"}}><Link href="/login">Admin Login</Link></span></header><main className="shell"><div className="detail-layout">{m.poster_url&&<img className="poster-large" src={m.poster_url} alt={m.title}/>}<section><p className="muted">{m.category_name||m.media_type} · {m.release_year||"—"} · {m.language||"—"} · ★ {m.rating}</p><h1>{m.title}</h1><p className="synopsis">{m.synopsis||"No description available."}</p><Link className="btn" href={`/watch/${m.slug}`}>▶ Watch now</Link></section></div>{seasons.rows.length>0&&<section className="panel" style={{marginTop:28}}><h2>Episodes</h2>{seasons.rows.map((e:any)=><div className="episode-row" key={e.episode_id||e.id}><span>Season {e.season_number} · Episode {e.episode_number||"—"} — {e.episode_title||e.title||"Season"}</span>{e.episode_id&&<Link href={`/watch/${m.slug}?episode=${e.episode_id}`}>Watch</Link>}</div>)}</section>}</main></>;
}
