import Link from "next/link";
import TypewriterTagline from "./typewriter-tagline";

const pathways = [
  { number: "01", title: "Career-focused tracks", detail: "Build in-demand capabilities through structured, guided learning.", tags: ["Technology", "Business", "Creative skills"] },
  { number: "02", title: "Short courses", detail: "Learn a focused skill in a practical, flexible learning experience.", tags: ["Professional growth", "Digital skills", "Leadership"] },
  { number: "03", title: "Learn by doing", detail: "Turn lessons into projects, evidence of competence, and a portfolio.", tags: ["Practical projects", "Feedback", "Portfolio"] },
];

const learningSteps = [
  { number: "01", title: "Choose your track", detail: "Explore published courses and select a learning path that matches your goals." },
  { number: "02", title: "Learn module by module", detail: "Study lessons in sequence, then complete the quiz or practical for each module." },
  { number: "03", title: "Demonstrate your skills", detail: "Complete your final project and receive academic feedback on your work." },
  { number: "04", title: "Earn recognition", detail: "Meet the academic requirements and receive a verifiable IPPN certificate." },
];

export default function HomePage() {
  return (
    <main className="home-page">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="IPPN iProTracks home">
          <span className="brand-mark">IP</span>
          <span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="#pathways">Learning tracks</Link>
          <Link href="/courses">Course catalogue</Link>
          <Link href="#how-it-works">How it works</Link>
          <Link href="#about">About IPPN</Link>
        </nav>
        <div className="header-actions">
          <Link className="header-signin" href="/login">Sign in</Link>
          <Link className="header-cta" href="/courses">Explore courses </Link>
        </div>
        <details className="mobile-menu">
          <summary aria-label="Open navigation menu"><span></span><span></span><span></span></summary>
          <nav aria-label="Mobile navigation">
            <Link href="/courses">Course catalogue</Link>
            <Link href="#pathways">Learning tracks</Link>
            <Link href="#how-it-works">How it works</Link>
            <Link href="#about">About IPPN</Link>
            <Link href="/login">Sign in</Link>
            <Link className="mobile-menu-cta" href="/signup">Create learner account</Link>
          </nav>
        </details>
      </header>

      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> IPPN GLOBAL ACADEMY · PRACTICAL LEARNING</div>
          <h1 className="hero-tagline"><TypewriterTagline /></h1>
          <p className="hero-lead">Build practical skills through structured learning tracks, guided lessons, module assessments, and real projects. Your next chapter starts with what you learn today.</p>
          <div className="hero-actions">
            <Link className="button-primary" href="/courses">Explore the course catalogue </Link>
            <Link className="button-quiet" href="/signup">Create a learner account </Link>
          </div>
          <div className="hero-note"><span className="note-line" /><span>Blazing The Trail.</span></div>
        </div>
        <div className="hero-art" aria-label="Illustration of a learning journey">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="orbit-core"><div className="core-symbol">iP</div><span>LEARN · PRACTISE<br />DEMONSTRATE · GROW</span></div>
          <div className="orbit-label label-top"><span>01</span> LEARN</div>
          <div className="orbit-label label-right"><span>02</span> PRACTISE</div>
          <div className="orbit-label label-bottom"><span>03</span> IMPACT</div>
          <div className="floating-card card-top"><span className="card-icon">✦</span><div><b>Practical mastery</b><small>Knowledge into capability</small></div></div>
          <div className="floating-card card-bottom"><span className="card-icon card-icon-dark">✓</span><div><b>Visible progress</b><small>Projects, feedback, recognition</small></div></div>
        </div>
      </section>

      <section className="pathways-section" id="pathways">
        <div className="section-heading">
          <div><div className="eyebrow eyebrow-dark">THE IPROTRACKS EXPERIENCE</div><h2>Learning with a<br /><em>clear direction.</em></h2></div>
          <p>Choose a learning experience designed to move you from curiosity to competence—with structure, practice, and meaningful feedback.</p>
        </div>
        <div className="pathway-grid">
          {pathways.map((pathway) => <article className="pathway-card" key={pathway.number}>
            <div className="pathway-top"><span>{pathway.number}</span></div>
            <h3>{pathway.title}</h3><p>{pathway.detail}</p>
            <div className="tag-list">{pathway.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
          </article>)}
        </div>
      </section>

      <section className="learning-journey" id="how-it-works">
        <div className="journey-heading"><div className="eyebrow eyebrow-dark">YOUR LEARNING JOURNEY</div><h2>Every step moves<br /><em>you forward.</em></h2><p>iProTracks connects learning content to practical evidence and academic recognition.</p></div>
        <div className="journey-steps">
          {learningSteps.map((step) => <article className="journey-step" key={step.number}><span>{step.number}</span><div><h3>{step.title}</h3><p>{step.detail}</p></div></article>)}
        </div>
      </section>

      <section className="catalogue-preview">
        <div><div className="eyebrow">LEARNING THAT FITS YOUR NEXT STEP</div><h2>Start with what is<br /><em>available today.</em></h2><p>Explore current Core Courses and Short Courses. Future academic programmes and practical vocational training will be introduced as they are ready.</p></div>
        <div className="catalogue-options">
          <Link href="/courses" className="catalogue-option"><span className="catalogue-option-icon">01</span><span><strong>Core Courses</strong><small>Structured, career-focused learning tracks</small></span><b aria-hidden="true">Explore</b></Link>
          <Link href="/courses" className="catalogue-option"><span className="catalogue-option-icon">02</span><span><strong>Short Courses</strong><small>Focused skills for personal and professional growth</small></span><b>Explore</b></Link>
          <div className="catalogue-option coming-soon"><span className="catalogue-option-icon">03</span><span><strong>Future Academic Programmes</strong><small>Expanded learning pathways</small></span><small className="coming-label">COMING SOON</small></div>
          <div className="catalogue-option coming-soon"><span className="catalogue-option-icon">04</span><span><strong>Practical Vocational Training</strong><small>Blended and hands-on skills training</small></span><small className="coming-label">COMING SOON</small></div>
        </div>
      </section>

      <section className="about-ippn-section" id="about">
        <div className="about-ippn-intro">
          <div className="about-ippn-copy">
            <div className="eyebrow eyebrow-dark">WHO WE ARE · IPPN GLOBAL ACADEMY</div>
            <h2>Education should transform lives—not end at a certificate.</h2>
            <p><strong>IPPN Global Academy Ltd</strong>—the Institute of Professional Pragogy and Networking—is a next-generation hybrid EdTech institution focused on practical, career-relevant learning, entrepreneurship, mentorship, and meaningful impact.</p>
            <p>We believe education should be both <strong>transformational and economically empowering</strong>. Our learning experiences are designed to help people build competence, apply knowledge to real challenges, grow professionally, and pursue opportunities in employment, freelancing, or business creation.</p>
            <p>Our approach brings learning, practice, networking, leadership, and opportunity into one connected journey—supporting learners as they move from knowledge to capability, and from capability to contribution.</p>
            <Link className="button-primary" href="/courses">Explore iProTracks courses</Link>
          </div>
          <div className="about-ippn-brand-art">
            <div className="about-ippn-brand-orbit"><span className="about-ippn-brand-mark">IP</span><span className="about-ippn-brand-name">IPPN<br/><small>GLOBAL ACADEMY</small></span></div>
            <div className="about-ippn-art-caption">BLAZING THE TRAIL</div>
            <div className="about-ippn-art-note">Practical Learning with Purpose</div>
          </div>
        </div>
        <div className="about-ippn-beliefs">
          <article><span>OUR MISSION</span><h3>Empower lives through learning, leadership, innovation, and impact.</h3><p>We equip learners with practical skills, meaningful connections, and the confidence to contribute to their communities and the wider world.</p></article>
          <article><span>OUR VISION</span><h3>Build a connected learning-to-opportunity ecosystem.</h3><p>We aspire to help nurture careers, businesses, community leaders, and innovators through accessible, purposeful education.</p></article>
          <article><span>OUR POSITIONING</span><h3>More than a course platform.</h3><p>IPPN is building a broader ecosystem linking skills, practice, mentorship, networking, earning pathways, venture-building, and social impact. iProTracks is its learning core.</p></article>
        </div>
        <div className="about-ippn-pathways-heading"><div className="eyebrow eyebrow-dark">OUR INNOVATION-DRIVEN PATHWAYS</div><h2>One ecosystem.<br/><em>Connected possibilities.</em></h2><p>The IPPN ecosystem is designed around complementary pathways. Some are being developed for future integration; the current iProTracks LMS focuses on delivering structured courses and practical learning.</p></div>
        <div className="about-ippn-pathways">
          <article><span>01</span><h3>iProTracks</h3><p>The learning core: structured professional courses, guided lessons, assessments, practical projects, and academic recognition.</p><small>ACTIVE LEARNING PLATFORM</small></article>
          <article><span>02</span><h3>IL2E · I Learn To Earn</h3><p>Our signature learn-to-earn concept—envisioned to connect learner progress with rewards and opportunity.</p><small>FUTURE INTEGRATION · IN DESIGN</small></article>
          <article><span>03</span><h3>iMentorSphere</h3><p>Mentorship and professional networking designed to connect learners with guidance, peers, and experienced practitioners.</p><small>ECOSYSTEM PATHWAY</small></article>
          <article><span>04</span><h3>Talent Hub</h3><p>A pathway envisioned to connect developed skills with career, freelance, and project opportunities.</p><small>ECOSYSTEM PATHWAY</small></article>
          <article><span>05</span><h3>iVenture Forge</h3><p>Entrepreneurship support for shaping ideas, building ventures, and developing practical business capability.</p><small>ECOSYSTEM PATHWAY</small></article>
          <article><span>06</span><h3>Impact Circles</h3><p>Collaborative communities focused on solving real challenges and creating positive, lasting impact.</p><small>ECOSYSTEM PATHWAY</small></article>
        </div>
        <div className="about-ippn-pragogy"><div><div className="eyebrow">THE IPPN LEARNING PHILOSOPHY</div><h2>“Pragogy”<br/><em>Practical Learning with Purpose.</em></h2></div><p>Learning is most powerful when it is understood, practiced, reflected upon, and applied. We value skill development, industry relevance, thoughtful mentorship, innovation, leadership, and learning that creates value beyond the classroom.</p></div>
        <div className="about-ippn-values"><span>LEARN</span><i>→</i><span>EARN</span><i>→</i><span>INNOVATE</span><i>→</i><span>NETWORK</span><i>→</i><span>LEAD</span><i>→</i><span>IMPACT</span></div>
        <div className="about-ippn-cta"><div><h2>Start building your capability.</h2><p>Explore the courses currently available on iProTracks and take the next purposeful step in your learning journey.</p></div><Link className="button-primary button-light" href="/courses">Browse the course catalogue</Link></div>
      </section>

      <footer className="site-footer">
        <Link className="brand brand-footer" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span></Link>
        <span>© {new Date().getFullYear()} IPPN Global Academy Ltd.</span>
        <span className="footer-motto">Blazing The Trail.</span>
      </footer>
    </main>
  );
}
