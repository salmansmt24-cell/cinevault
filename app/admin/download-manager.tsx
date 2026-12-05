"use client";
import {useEffect,useState} from "react";
type Media={id:string;title:string;media_type:string};
type Download={id:string;media_id:string;label:string;quality:string;format:string;file_size:string|null;url:string;priority:number;is_active:boolean;download_count:number};
const field="field";
export default function DownloadManager(){
 const [media,setMedia]=useState<Media[]>([]),[selected,setSelected]=useState(""),[items,setItems]=useState<Download[]>([]),[label,setLabel]=useState(""),[url,setUrl]=useState(""),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
 async function loadMedia(){const r=await fetch("/api/admin/media");if(r.ok){const d=await r.json();setMedia(d.items||[]);if(!selected&&d.items?.length)setSelected(d.items[0].id);}}
 async function loadDownloads(id=selected){if(!id){setItems([]);return;}const r=await fetch("/api/admin/downloads?media_id="+id);if(r.ok)setItems((await r.json()).items||[]);}
 useEffect(()=>{void loadMedia();},[]);
 useEffect(()=>{void loadDownloads(selected);},[selected]);
 async function add(e:React.FormEvent){
  e.preventDefault();setBusy(true);setMsg("");
  try{
   const r=await fetch("/api/admin/links",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({media_id:selected,label,url})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not sync link");
   setMsg(d.message||"Link synced to public pages.");setUrl("");setLabel("");await loadDownloads();
  }catch(e){setMsg(e instanceof Error?e.message:"Request failed");}
  finally{setBusy(false);}
 }
 async function toggle(x:Download){const r=await fetch("/api/admin/downloads/"+x.id,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({is_active:!x.is_active})});if(r.ok)await loadDownloads();else setMsg("Could not update link.");}
 async function remove(x:Download){if(!confirm("Delete this download link?"))return;const r=await fetch("/api/admin/downloads/"+x.id,{method:"DELETE"});if(r.ok)await loadDownloads();else setMsg("Could not delete link.");}
 return <div className="admin-section">
  <div className="section-intro"><div><h2>Automatic Link Sync</h2><p>Add a source once. CineVault automatically publishes it to the public Watch Servers list and, where supported, Download Options.</p></div><span className="count-chip">{items.length} download links</span></div>
  <section className="panel form-panel"><div className="panel-heading"><div><h3>＋ Add one source link</h3><p>Provider, server label and available actions are detected automatically.</p></div></div>
   <form onSubmit={add} className="form-grid">
    <label className="span-two">Movie / Drama / Series<select className={field} value={selected} onChange={e=>setSelected(e.target.value)} required><option value="">Choose title…</option>{media.map(m=><option key={m.id} value={m.id}>{m.title} · {m.media_type}</option>)}</select></label>
    <label className="span-two">Source URL<input className={field} type="url" value={url} onChange={e=>setUrl(e.target.value)} required placeholder="Paste one YouTube / Drive / MEGA / MP4 / HLS / other HTTP(S) link"/></label>
    <label className="span-two">Server name <span className="muted">(optional — auto detected if empty)</span><input className={field} value={label} onChange={e=>setLabel(e.target.value)} placeholder="Auto detect"/></label>
    <div className="span-two muted">After saving, the same source is added to public Watch Servers. Download Options are also created for supported providers. YouTube appears as a watch link only.</div>
    <div className="form-submit"><button className="btn" disabled={busy||!selected||!url.trim()}>{busy?"Syncing…":"Save & Auto Sync"}</button></div>
   </form>{msg&&<p className="success-note" role="status">{msg}</p>}
  </section>
  <section className="panel"><div className="panel-heading"><div><h3>Synced download options</h3><p>Manage public download availability here. Stream links are synced automatically too.</p></div><select className="field compact" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select title</option>{media.map(m=><option key={m.id} value={m.id}>{m.title}</option>)}</select></div>
   {items.map(x=><div className="admin-list-row" key={x.id}><div className="stream-icon">⇩</div><div className="admin-list-main"><b>{x.label} · {x.quality}</b><small>{x.format.toUpperCase()} {x.file_size?"· "+x.file_size:""} · {Number(x.download_count||0).toLocaleString()} clicks</small><small className="url-truncate">{x.url}</small></div><span className={"status-dot "+(x.is_active?"good":"off")}>{x.is_active?"Active":"Disabled"}</span><button className="source-btn" onClick={()=>void toggle(x)}>{x.is_active?"Disable":"Enable"}</button><button className="source-btn danger-outline" onClick={()=>void remove(x)}>Delete</button></div>)}
   {items.length===0&&<div className="empty-state"><p>No downloadable links synced for this title yet.</p></div>}
  </section>
 </div>;
}
