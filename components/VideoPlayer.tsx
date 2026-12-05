"use client";
import {useEffect,useRef,useState} from "react";
import Hls from "hls.js";
type Source={id:string;label:string;url:string;source_type:string};type Subtitle={id:string;language:string;label:string;url:string;is_default:boolean};
export default function VideoPlayer({sources,subtitles=[],nextUrl}:{sources:Source[];subtitles?:Subtitle[];nextUrl?:string}){
 const video=useRef<HTMLVideoElement>(null);const [active,setActive]=useState(0);const [error,setError]=useState("");
 const source=sources[active];
 useEffect(()=>{
  const el=video.current;if(!el||!source)return;
  let hls:Hls|undefined;setError("");
  const isHls=/\.m3u8($|\?)/i.test(source.url);
  if(isHls&&Hls.isSupported()){hls=new Hls({enableWorker:true,lowLatencyMode:true,backBufferLength:30,maxBufferLength:60});hls.loadSource(source.url);hls.attachMedia(el);hls.on(Hls.Events.ERROR,(_event,data)=>{if(data.fatal)setError("This stream is unavailable or blocked by its provider.");});}
  else {el.src=source.url;el.load();}
  return ()=>{hls?.destroy();el.removeAttribute("src");el.load();};
 },[source]);
 if(!sources.length)return <div className="panel"><h2>Stream not available</h2><p className="muted">The admin team has not added an active stream source for this title yet.</p></div>;
 return <section><video ref={video} controls playsInline autoPlay onEnded={()=>{if(nextUrl)window.location.assign(nextUrl);}} className="video-frame">{subtitles.map(s=><track key={s.id} kind="subtitles" srcLang={s.language} label={s.label||s.language} src={s.url} default={s.is_default}/>)}</video>{error&&<p className="danger">{error}</p>}{sources.length>1&&<div className="source-list"><span className="muted">Source:</span>{sources.map((s,i)=><button key={s.id} className={i===active?"btn":"source-btn"} onClick={()=>setActive(i)}>{s.label||`Source ${i+1}`}</button>)}</div>}</section>;
}
