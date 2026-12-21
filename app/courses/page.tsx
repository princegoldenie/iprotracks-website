import Link from "next/link";
import {createClient} from "@/lib/supabase/server";

export const metadata={title:"Courses",description:"Explore IPPN Global Academy core courses, short courses and upcoming learning pathways."};

const upcomingPathways=[
 {number:"03",title:"Future Academic Programmes",tag:"COMING SOON",description:"A future pathway for deeper academic study, structured programmes and progressive qualifications.",examples:["Advanced study","Stackable programmes","Academic pathways"]},
 {number:"04",title:"Practical Vocational Training",tag:"COMING SOON",description:"Hands-on skills training delivered through approved physical centres and training partners.",examples:["Hairdressing & beauty","Baking & catering","Tailoring & fashion","Keyboard & guitar"]}
];

export default async function CoursesPage(){
 const supabase=await createClient();
 const {data:courses,error}=await supabase.from("courses").select("id,title,description,image,category,level,duration_hours,price,currency").eq("status","published").order("created_at",{ascending:false});
 return <main className="catalog-page"><header className="catalog-header"><Link className="brand" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span></Link><nav><Link href="/">Home</Link><Link href="/login">Sign in</Link><Link className="header-cta" href="/signup">Join iProTracks ↗</Link></nav></header><section className="catalog-hero"><div className="eyebrow">IPPN GLOBAL ACADEMY · COURSE CATALOG</div><h1>Choose a path.<br/><em>Build real capability.</em></h1><p>Learn practical skills, build evidence of your capability and prepare for meaningful opportunities.</p></section>
 <section className="catalog-content">
  <div className="catalog-pathway-heading"><div><div className="eyebrow eyebrow-dark">LEARN WITH IPROTRACKS</div><h2>Our learning pathways</h2></div><p>Two course categories are open now. Two more are being prepared for a future release.</p></div>
  <div className="catalog-pathway-grid">
   <article className="catalog-pathway-card catalog-pathway-available"><div className="catalog-pathway-number">01</div><span className="catalog-pathway-status">AVAILABLE NOW</span><h3>Core Courses</h3><p>Our main structured learning tracks, built around practical lessons, assessments and demonstrable outcomes.</p><span className="catalog-pathway-note">Explore published courses below</span></article>
   <article className="catalog-pathway-card catalog-pathway-available"><div className="catalog-pathway-number">02</div><span className="catalog-pathway-status">AVAILABLE NOW</span><h3>Short Courses</h3><p>Focused learning experiences designed to help learners develop targeted skills in a shorter timeframe.</p><span className="catalog-pathway-note">Explore published courses below</span></article>
   {upcomingPathways.map(pathway=><article className="catalog-pathway-card catalog-pathway-upcoming" key={pathway.number}><div className="catalog-pathway-number">{pathway.number}</div><span className="catalog-pathway-status">{pathway.tag}</span><h3>{pathway.title}</h3><p>{pathway.description}</p><div className="catalog-pathway-tags">{pathway.examples.map(item=><span key={item}>{item}</span>)}</div></article>)}
  </div>
 </section>
 <section className="catalog-content catalog-available-section"><div className="catalog-pathway-heading"><div><div className="eyebrow eyebrow-dark">ENROLMENT CATALOG</div><h2>Available courses</h2></div><p>Published Core Courses and Short Courses approved by the IPPN academic team appear here.</p></div>
 {error?<div className="catalog-empty"><h2>Courses are temporarily unavailable.</h2><p>Please try again shortly.</p></div>:courses?.length?<div className="catalog-grid">{courses.map(course=><article className="catalog-card" key={course.id}><div className="catalog-card-top"><span>{course.category||"PRACTICAL TRACK"}</span><span className="catalog-arrow">↗</span></div><h2>{course.title}</h2><p>{course.description||"A structured learning pathway from IPPN Global Academy."}</p><div className="catalog-meta">{course.level&&<span>{course.level}</span>}{course.duration_hours&&<span>{course.duration_hours} hours</span>}</div><div className="catalog-card-bottom"><strong>{course.price===0?"Free":`${course.currency||"NGN"} ${Number(course.price).toLocaleString("en-NG")}`}</strong><Link href={`/courses/${course.id}`}>View course <span>→</span></Link></div></article>)}</div>:<div className="catalog-empty"><div className="empty-mark">IP</div><h2>Our first courses are being prepared.</h2><p>Approved Core Courses and Short Courses will appear here once they pass academic review and are published. Create a learner account to get ready.</p><Link className="button-primary" href="/signup">Create learner account <span>↗</span></Link></div>}
 </section><footer className="site-footer"><Link className="brand brand-footer" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span></Link><span>© 2026 IPPN Global Academy Ltd.</span><span className="footer-motto">Blazing The Trail.</span></footer></main>;
}
