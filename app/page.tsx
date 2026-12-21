import Link from "next/link";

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
          <Link className="header-cta" href="/courses">Explore courses <span>↗</span></Link>
        </div>
        <details className="mobile-menu">
          <summary aria-label="Open navigation menu"><span></span><span></span><span></span></summary>
          <nav aria-label="Mobile navigation">
            <Link href="/courses">Course catalogue</Link>
            <Link href="#pathways">Learning tracks</Link>
            <Link href="#how-it-works">How it works</Link>
            <Link href="#about">About IPPN</Link>
            <Link href="/login">Sign in</Link>
            <Link className="mobile-menu-cta" href="/signup">Create learner account ↗</Link>
          </nav>
        </details>
      </header>

      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> IPPN GLOBAL ACADEMY · PRACTICAL LEARNING</div>
          <h1>Learn with purpose.<br /><em>Grow with impact.</em></h1>
          <p className="hero-lead">Build practical skills through structured learning tracks, guided lessons, module assessments, and real projects. Your next chapter starts with what you learn today.</p>
          <div className="hero-actions">
            <Link className="button-primary" href="/courses">Explore the course catalogue <span>↗</span></Link>
            <Link className="button-quiet" href="/signup">Create a learner account <span>→</span></Link>
          </div>
          <div className="hero-note"><span className="note-line" /><span>Learn anytime, anywhere. Blazing The Trail.</span></div>
        </div>
        <div className="hero-art" aria-label="Illustration of a learning journey">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="orbit-core"><div className="core-symbol">iP</div><span>LEARN · PRACTISE<br />DEMONSTRATE · GROW</span></div>
          <div className="orbit-label label-top"><span>01</span> LEARN</div>
          <div className="orbit-label label-right"><span>02</span> PRACTISE</div>
          <div className="orbit-label label-bottom"><span>03</span> IMPACT</div>
          <div className="floating-card card-top"><span className="card-icon">✦</span><div><b>Practical mastery</b><small>Knowledge into capability</small></div></div>
          <div className="floating-card card-bottom"><span className="card-icon card-icon-dark">↗</span><div><b>Visible progress</b><small>Projects, feedback, recognition</small></div></div>
        </div>
      </section>

      <section className="pathways-section" id="pathways">
        <div className="section-heading">
          <div><div className="eyebrow eyebrow-dark">THE IPROTRACKS EXPERIENCE</div><h2>Learning with a<br /><em>clear direction.</em></h2></div>
          <p>Choose a learning experience designed to move you from curiosity to competence—with structure, practice, and meaningful feedback.</p>
        </div>
        <div className="pathway-grid">
          {pathways.map((pathway) => <article className="pathway-card" key={pathway.number}>
            <div className="pathway-top"><span>{pathway.number}</span><span className="pathway-arrow">↗</span></div>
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
          <Link href="/courses" className="catalogue-option"><span className="catalogue-option-icon">01</span><span><strong>Core Courses</strong><small>Structured, career-focused learning tracks</small></span><b>↗</b></Link>
          <Link href="/courses" className="catalogue-option"><span className="catalogue-option-icon">02</span><span><strong>Short Courses</strong><small>Focused skills for personal and professional growth</small></span><b>↗</b></Link>
          <div className="catalogue-option coming-soon"><span className="catalogue-option-icon">03</span><span><strong>Future Academic Programmes</strong><small>Expanded learning pathways</small></span><small className="coming-label">COMING SOON</small></div>
          <div className="catalogue-option coming-soon"><span className="catalogue-option-icon">04</span><span><strong>Practical Vocational Training</strong><small>Blended and hands-on skills training</small></span><small className="coming-label">COMING SOON</small></div>
        </div>
      </section>

      <section className="approach-section" id="about">
        <div className="approach-inner">
          <div className="eyebrow">IPPN GLOBAL ACADEMY</div>
          <h2>Knowledge is a beginning.<br /><em>Impact is the destination.</em></h2>
          <p>iProTracks is the practical learning platform of IPPN Global Academy. We are building a learning ecosystem where people develop relevant skills, demonstrate their abilities, and connect learning to opportunity.</p>
          <Link className="button-primary button-light" href="/courses">Find your learning track <span>↗</span></Link>
        </div>
        <div className="approach-decoration" aria-hidden="true">IPPN</div>
      </section>

      <footer className="site-footer">
        <Link className="brand brand-footer" href="/"><span className="brand-mark">IP</span><span className="brand-name"><strong>IPPN</strong><small>iProTracks</small></span></Link>
        <span>© {new Date().getFullYear()} IPPN Global Academy Ltd.</span>
        <span className="footer-motto">Blazing The Trail.</span>
      </footer>
    </main>
  );
}
