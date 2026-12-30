"use client";

import {useMemo,useState} from "react";
import Link from "next/link";

type Course={id:string;title:string;description:string|null;image:string|null;category:string|null;level:string|null;course_code:string|null;duration_value:number|null;duration_unit:string|null;duration_hours:number|null;price:number|null;currency:string|null};
const pathwayOf=(category:string|null)=>{const value=(category||"").toLowerCase();if(value.includes("core"))return "Core Course";if(value.includes("short"))return "Short Course";return "Other";};
const priceOf=(price:number|null)=>price===0?"Free":"Paid";

export default function CatalogCourseGrid({courses}:{courses:Course[]}){
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState("all");
 const [priceType,setPriceType]=useState("all");
 const [pathway,setPathway]=useState("all");
 const categories=useMemo(()=>Array.from(new Set(courses.map(c=>c.category||"Other"))).sort(),[courses]);
 const filtered=useMemo(()=>courses.filter(c=>{
  const q=query.trim().toLowerCase();
  const matchesText=!q||[c.title,c.course_code,c.description,c.category,c.level].some(v=>v?.toLowerCase().includes(q));
  const matchesCategory=category==="all"||(c.category||"Other")===category;
  const matchesPrice=priceType==="all"||priceOf(c.price)===priceType;
  const matchesPathway=pathway==="all"||pathwayOf(c.category)===pathway;
  return matchesText&&matchesCategory&&matchesPrice&&matchesPathway;
 }),[courses,query,category,priceType,pathway]);
 const clear=()=>{setQuery("");setCategory("all");setPriceType("all");setPathway("all");};
 return <><div className="catalog-tools"><label className="catalog-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search courses, skills or level" aria-label="Search published courses"/></label><label className="catalog-filter"><span className="sr-only">Filter by enrolment price</span><select value={priceType} onChange={e=>setPriceType(e.target.value)}><option value="all">Free & paid</option><option value="Free">Free courses</option><option value="Paid">Paid courses</option></select></label><label className="catalog-filter"><span className="sr-only">Filter by course pathway</span><select value={pathway} onChange={e=>setPathway(e.target.value)}><option value="all">All pathways</option><option value="Core Course">Core Courses</option><option value="Short Course">Short Courses</option><option value="Other">Other courses</option></select></label><label className="catalog-filter"><span className="sr-only">Filter by course category</span><select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">All categories</option>{categories.map(c=><option value={c} key={c}>{c}</option>)}</select></label><span className="catalog-results">{filtered.length} {filtered.length===1?"course":"courses"}</span></div>
 {filtered.length?<div className="catalog-grid">{filtered.map(course=><article className="catalog-card" key={course.id}>{course.image ? <img className="catalog-card-image" src={course.image} alt={`${course.title} course cover`} loading="lazy" onError={(event)=>{event.currentTarget.style.display="none";}} /> : <div className="catalog-card-image-placeholder" aria-hidden="true">IPPN GLOBAL ACADEMY</div>}<div className="catalog-card-top"><span>{course.category||"OTHER COURSE"}</span><span className="catalog-arrow" aria-hidden="true">↗</span></div><div className="catalog-course-badges"><span className={course.price===0?"catalog-badge-free":"catalog-badge-paid"}>{course.price===0?"FREE TO ENROL":"PAYMENT REQUIRED"}</span><span className="catalog-badge-pathway">{pathwayOf(course.category).toUpperCase()}</span></div><h2>{course.title}</h2><p>{course.description||"A structured learning pathway from IPPN Global Academy."}</p><div className="catalog-meta">{course.level&&<span>{course.level}</span>}{(course.duration_value??course.duration_hours)&&<span>{Number(course.duration_value??course.duration_hours)} {course.duration_unit||"hours"}</span>}{course.course_code&&<span>{course.course_code}</span>}</div><div className="catalog-card-bottom"><strong>{course.price===0?"Free":course.price===null?"Price to be confirmed":`${course.currency||"NGN"} ${Number(course.price).toLocaleString("en-NG")}`}</strong><Link href={`/courses/${course.id}`}>View course <span>→</span></Link></div></article>)}</div>:<div className="catalog-empty"><h2>No matching courses</h2><p>Try another search phrase or choose a different category.</p><button type="button" className="catalog-reset" onClick={clear}>Clear filters</button></div>}</>;
}
