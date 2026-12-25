"use client";
import {useEffect} from "react";
const validFont=["sans","serif","system"],validSize=["small","normal","large","larger"],validTheme=["light","dark","system"];
export default function GlobalPreferences(){
 useEffect(()=>{
  const root=document.documentElement;
  const apply=()=>{try{const raw=localStorage.getItem("iprotracks-preferences");const p=raw?JSON.parse(raw):{};root.dataset.ipFont=validFont.includes(p.font)?p.font:"sans";root.dataset.ipSize=validSize.includes(p.size)?p.size:"normal";const theme=validTheme.includes(p.theme)?p.theme:"light";root.dataset.ipTheme=theme==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):theme;}catch{root.dataset.ipFont="sans";root.dataset.ipSize="normal";root.dataset.ipTheme="light";}};
  apply();window.addEventListener("storage",apply);const media=window.matchMedia("(prefers-color-scheme: dark)");media.addEventListener("change",apply);return()=>{window.removeEventListener("storage",apply);media.removeEventListener("change",apply)};
 },[]);return null;
}
