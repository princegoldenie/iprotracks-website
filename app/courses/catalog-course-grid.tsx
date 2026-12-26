"use client";

import {useMemo,useState} from "react";
import Link from "next/link";

type Course={id:string;title:string;description:string|null;image:string|null;category:string|null;level:string|null;duration_hours:number|null;price:number|null;currency:string|null};

export default function CatalogCourseGrid({courses}:{courses:Course[]}){
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState("all");
 const categories=useMemo(()=>Array.from(new Set(courses.map(c=>c.category||"Practical Track"))).sort(),[courses]);
 const filtered=useMemo(()=>courses.filter(c=>{
  const q=query.trim().toLowerCase();
  const matchesText=!q||[c.title,c.description,c.category,c.level].some(v=>v?.toLowerCase().includes(q));
  const matchesCategory=category==="all"||(c.category||"Practical Track")===category;
  return matchesText&&matchesCategory;
 }),[courses,query,category]);
 return <><div className="catalog-tools"><label className="catalog-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search courses, skills or level" aria-label="Search published courses"/></label><label className="catalog-filter"><span className="sr-only">Filter by category</span><select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{categories.map(c=><option value={c} key={c}>{c}</option>)}</select></label><span className="catalog-results">{filtered.length} {filtered.length===1?"course":"courses"}</span></div>
 {filtered.length?<div className="catalog-grid">{filtered.map(course=><article className="catalog-card" key={course.id}>{course.image ? <img className="catalog-card-image" src={course.image} alt={`${course.title} course cover`} loading="lazy" onError={(event)=>{event.current.currentTarget.style.display="none";}} /> : <div className="catalog-card-image-placeholder" aria-hidden="true">IPPN GLOBAL ACADEMY</div>}<div className="catalog-card-top"><span>{course.category||"PRACTICAL TRACK"}</span><span className="catalog-arrow" aria-hidden="true">↗</span></div><h2>{course.title}</h2><p>{course.description||"A structured learning pathway from IPPN Global Academy."}</p><div className="catalog-meta">{course.level&&<span>{course.level}</span>}{course.duration_hours&&<span>{course.duration_hours} hours</span>}</div><div className="catalog-card-bottom"><strong>{course.price===0?"Free":`${course.currency||"NGN"} ${Number(course.price).toLocaleString("en-NG")}`}</strong><Link href={`/courses/${course.id}`}>View course <span>→</span></Link></div></article>)}</div>:<div className="catalog-empty"><h2>No matching courses</h2><p>Try another search phrase or choose a different category.</p><button type="button" className="catalog-reset" onClick={()=>{setQuery("");setCategory("all")}}>Clear filters</button></div>}</>;
}
