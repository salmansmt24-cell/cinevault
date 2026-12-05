"use client";
import {useEffect,useState} from "react";
type Media={id:string;title:string;media_type:string};
type Download={id:string;media_id:string;label:string;quality:string;format:string;file_size:string|null;url:string;priority:number;is_active:boolean;download_count:number};
const field="field";
export default function DownloadManager(){
 const [media,setMedia]=useState<Media[]>([]),[selected,setSelected]=useState(""),[items,setItems]=useState<Download[]>([]),[label,setLabel]=useState("Primary"),[quality,setQuality]=useState("1080p"),[format,setFormat]=useState("mp4"),[size,setSize]=useState(""),[url,setUrl]=useState(""),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
 async function loadMedia(){const r=await fetch("/api/admin/media");if(r.ok){const d=await r.json();setMedia(d.items||[]);if(!selected&&d.items?.length)setSelected(d.items[0].id);}}
 async function loadDownloads(id=selected){if(!id){setItems([]);return;}const r=await fetch("/api/admin/downloads?media_id="+id);if(r.ok)setItems((await r.json()).items||[]);}
 useEffect(()=>{void loadMedia();},[]);
 useEffect(()=>{void loadDownloads(selected);},[selected]);
 async function add(e:React.FormEvent){e.preventDefault();setBusy(true);try{const r=await fetch("/api/admin/downloads",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({media_id:selected,label,quality,format,file_size:size||null,url,priority:10})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not add link");setMsg("Download link added.");setUrl("");setSize("");await loadDownloads();}catch(e){setMsg(e instanceof Error?e.message:"Request failed");}finally{setBusy(false);}}
 async function toggle(x:Download){const r=await fetch("/api/admin/downloads/"+x.id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({is_active:!x.is_active})});if(r.ok)await loadDownloads();else setMsg("Could not update link.");}
 async function remove(x:Download){if(!confirm("Delete this download link?"))return;const r=await fetch("/api/admin/downloads/"+x.id,{method:"DELETE"});if(r.ok)await loadDownloads();else setMsg("Could not delete link.");}
 return <div className="admin-section"><div className="section-intro"><div><h2>Download manager</h2><p>Add multiple download servers and quality options for each title.</p></div><span className="count-chip">{items.length} links</span></div>
 <section className="panel form-panel"><div className="panel-heading"><div><h3>＋ Add download option</h3><p>Paste a direct file URL or an external download URL.</p></div></div><form onSubmit={add} className="form-grid">
 <label className="span-two">Movie / Drama / Series<select className={field} value={selected} onChange={e=>setSelected(e.target.value)} required><option value="">Choose title…</option>{media.map(m=><option key={m.id} value={m.id}>{m.title} · {m.media_type}</option>)}</select></label>
 <label>Server label<input className={field} value={label} onChange={e=>setLabel(e.target.value)} required placeholder="Google Drive / Server 1"/></label>
 <label>Quality<select className={field} value={quality} onChange={e=>setQuality(e.target.value)}><option>Original</option><option>360p</option><option>480p</option><option>720p</option><option>1080p</option><option>1440p</option><option>2160p / 4K</option><option>Audio</option><option>Other</option></select></label>
 <label>File format<select className={field} value={format} onChange={e=>setFormat(e.target.value)}>{["mp4","mkv","avi","webm","m3u8","zip","rar","mp3","auto","other"].map(x=><option key={x} value={x}>{x.toUpperCase()}</option>)}</select></label>
 <label>File size<input className={field} value={size} onChange={e=>setSize(e.target.value)} placeholder="1.4 GB"/></label>
 <label className="span-two">Download URL<input className={field} type="url" value={url} onChange={e=>setUrl(e.target.value)} required placeholder="https://…"/></label>
 <div className="form-submit"><button className="btn" disabled={busy||!selected}>{busy?"Saving…":"Add download link"}</button></div></form>{msg&&<p className="success-note" role="status">{msg}</p>}</section>
 <section className="panel"><div className="panel-heading"><div><h3>Download options</h3><p>Links for the selected title.</p></div><select className="field compact" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select title</option>{media.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}</select></div>
 {items.map(x=><div className="admin-list-row" key={x.id}><div className="stream-icon">⇩</div><div className="admin-list-main"><b>{x.label} · {x.quality}</b><small>{x.format.toUpperCase()} {x.file_size?"· "+x.file_size:""} · {Number(x.download_count||0).toLocaleString()} downloads</small><small className="url-truncate">{x.url}</small></div><span className={"status-dot "+(x.is_active?"good":"off")}>{x.is_active?"Active":"Disabled"}</span><button className="source-btn" onClick={()=>void toggle(x)}>{x.is_active?"Disable":"Enable"}</button><button className="source-btn danger-outline" onClick={()=>void remove(x)}>Delete</button></div>)}
 {items.length===0&&<div className="empty-state"><p>No download links for this title yet.</p></div>}</section></div>;
}
