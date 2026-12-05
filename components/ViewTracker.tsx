"use client";
import {useEffect} from "react";
export default function ViewTracker({mediaId}:{mediaId:string}){useEffect(()=>{let key=localStorage.getItem("cv_session_key");if(!key){key=crypto.randomUUID().replaceAll("-","");localStorage.setItem("cv_session_key",key);}void fetch("/api/engagement",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({media_id:mediaId,session_key:key,event:"view"})});},[mediaId]);return null;}
