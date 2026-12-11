"use client";
import {useEffect,useRef,useState} from "react";
import Hls from "hls.js";
type Source={id:string;label:string;url:string;source_type:string};type Subtitle={id:string;language:string;label:string;url:string;is_default:boolean};
function providerView(raw:string){
 try{
  const u=new URL(raw),host=u.hostname.toLowerCase().replace(/^www\\./,"");
  if(host==="youtu.be"||host==="youtube.com"||host.endsWith(".youtube.com")){
   const id=u.searchParams.get("v")||u.pathname.split("/").filter(Boolean).pop();
   if(id&&id!=="watch")return {kind:"embed" as const,url:"https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id)};
  }
  if(host==="drive.google.com"||host==="docs.google.com"){
   const id=u.pathname.match(/\\/(?:file|document|presentation|spreadsheets)\\/d\\/([a-zA-Z0-9_-]+)/)?.[1]||u.searchParams.get("id");
   if(id)return {kind:"embed" as const,url:"https://drive.google.com/file/d/"+encodeURIComponent(id)+"/preview"};
  }
  if(host==="mega.nz"||host==="mega.co.nz"||host.endsWith(".mega.nz"))return {kind:"external" as const,url:raw};
 }catch{}
 return {kind:"video" as const,url:raw};
}
export default function VideoPlayer({sources,subtitles=[],nextUrl}:{sources:Source[];subtitles?:Subtitle[];nextUrl?:string}){
 const video=useRef<HTMLVideoElement>(null);const [active,setActive]=useState(0);const [error,setError]=useState("");
 const source=sources[active];const view=source?providerView(source.url):null;
 useEffect(()=>{
  const el=video.current;if(!el||!source||view?.kind!=="video")return;
  let hls:Hls|undefined;setError("");
  const isHls=/\\.m3u8($|\\?)/i.test(view.url);
  if(isHls&&Hls.isSupported()){hls=new Hls({enableWorker:true,lowLatencyMode:true,backBufferLength:30,maxBufferLength:60});hls.loadSource(view.url);hls.attachMedia(el);hls.on(Hls.Events.ERROR,(_event,data)=>{if(data.fatal)setError("This stream is unavailable or blocked by its provider.");});}
  else {el.src=view.url;el.load();}
  return ()=>{hls?.destroy();el.removeAttribute("src");el.load();};
 },[source,view?.kind,view?.url]);
 if(!sources.length)return <div className="panel"><h2>Stream not available</h2><p className="muted">The admin team has not added an active stream source for this title yet.</p></div>;
 return <section>
  {view?.kind==="embed"&&<iframe key={source.id} src={view.url} title={source.label||"Video player"} className="video-frame" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}
  {view?.kind==="external"&&<div className="panel"><h2>{source.label||"External provider"}</h2><p className="muted">This provider manages playback and downloads on its own service.</p><a className="cv-primary" href={view.url} target="_blank" rel="noopener noreferrer">Open source ↗</a></div>}
  {view?.kind==="video"&&<video ref={video} controls playsInline autoPlay onEnded={()=>{if(nextUrl)window.location.assign(nextUrl);}} className="video-frame">{subtitles.map(s=><track key={s.id} kind="subtitles" srcLang={s.language} label={s.label||s.language} src={s.url} default={s.is_default}/>)}</video>}
  {error&&<p className="danger">{error}</p>}
  {sources.length>1&&<div className="source-list"><span className="muted">Source:</span>{sources.map((s,i)=><button key={s.id} className={i===active?"btn":"source-btn"} onClick={()=>setActive(i)}>{s.label||`Source ${i+1}`}</button>)}</div>}
 </section>;
}
