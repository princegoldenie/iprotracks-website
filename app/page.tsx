import Link from "next/link";

const pathways = [
  {
    number: "01",
    title: "Career-defining tracks",
    detail: "Structured, project-led programs built around practical mastery.",
    tags: ["Web development", "UX/UI", "AI & automation"],
  },
  {
    number: "02",
    title: "Short-skill pathways",
    detail: "Focused learning sprints for employability and professional growth.",
    tags: ["Communication", "Personal branding", "Remote work"],
  },
  {
    number: "03",
    title: "Learn with purpose",
    detail: "Build knowledge, evidence of skills, and a portfolio that can travel.",
    tags: ["Projects", "Mentorship", "Career readiness"],
  },
];

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="IPPN iProTracks home">
          <span className="brand-mark">IP</span>
          <span className="brand-name">
            <strong>IPPN</strong>
            <small>iProTracks</small>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="#pathways">Pathways</Link>
          <Link href="/courses">Courses</Link>
          <Link href="#approach">Our approach</Link>
          <Link href="/login">Sign in</Link>
        </nav>
        <Link className="header-cta" href="/signup">Start learning <span>↗</span></Link>
      </header>

      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> IPPN GLOBAL ACADEMY · PRACTICAL LEARNING</div>
          <h1>Learn skills.<br /><em>Build your future.</em></h1>
          <p className="hero-lead">
            Career-focused learning tracks that move you from curiosity to
            capability—with practical projects, purposeful guidance, and room to grow.
          </p>
          <div className="hero-actions">
            <Link className="button-primary" href="/signup">Explore your next step <span>↗</span></Link>
            <Link className="button-quiet" href="#pathways">Discover pathways <span>↓</span></Link>
          </div>
          <div className="hero-note">
            <span className="note-line" />
            <span>Learn anytime, anywhere — while earning.</span>
          </div>
        </div>
        <div className="hero-art" aria-label="Learning journey illustration">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit-core">
            <div className="core-symbol">iP</div>
            <span>YOUR NEXT<br />CHAPTER</span>
          </div>
          <div className="orbit-label label-top"><span>01</span> LEARN</div>
          <div className="orbit-label label-right"><span>02</span> BUILD</div>
          <div className="orbit-label label-bottom"><span>03</span> IMPACT</div>
          <div className="floating-card card-top"><span className="card-icon">✦</span><div><b>Practical mastery</b><small>Skills that translate</small></div></div>
          <div className="floating-card card-bottom"><span className="card-icon card-icon-dark">↗</span><div><b>Global readiness</b><small>Make your progress visible</small></div></div>
        </div>
      </section>

      <section className="pathways-section" id="pathways">
        <div className="section-heading">
          <div><div className="eyebrow eyebrow-dark">THE IPROTRACKS EXPERIENCE</div><h2>Learning with a<br /><em>clear direction.</em></h2></div>
          <p>Every pathway is designed to help you learn with intention, practice with confidence, and take the next step.</p>
        </div>
        <div className="pathway-grid">
          {pathways.map((pathway) => (
            <article className="pathway-card" key={pathway.number}>
              <div className="pathway-top"><span>{pathway.number}</span><span className="pathway-arrow">↗</span></div>
              <h3>{pathway.title}</h3>
              <p>{pathway.detail}</p>
              <div className="tag-list">{pathway.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="approach-section" id="approach">
        <div className="approach-inner">
          <div className="eyebrow">OUR PROMISE</div>
          <h2>Knowledge is a beginning.<br /><em>Impact is the destination.</em></h2>
          <p>iProTracks is a practical learning platform from IPPN Global Academy. We are building an ecosystem where learners can develop relevant skills, demonstrate their abilities, and connect learning to opportunity.</p>
          <Link className="button-primary button-light" href="/signup">Begin your journey <span>↗</span></Link>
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