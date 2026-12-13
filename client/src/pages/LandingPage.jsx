import { Link } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import { FEATURED_STUDENTS } from '../data/mockData';

const PLATFORM_FEATURES = [
  {
    icon: '🎯',
    title: 'Skill Tracking',
    text: 'Add and monitor your learning progress across Programming, Web Dev, AI/ML, Cloud, Cybersecurity and more with real-time progress bars.',
  },
  {
    icon: '📋',
    title: 'Project Portfolio',
    text: 'Showcase your projects with descriptions, technologies used and status. Build a compelling portfolio for internships and placements.',
  },
  {
    icon: '🏆',
    title: 'Certificates & Achievements',
    text: 'Store all your certificates — hackathons, courses, events — and log academic and leadership achievements in one place.',
  },
  {
    icon: '📅',
    title: 'Weekly Missions',
    text: 'Break big learning goals into small weekly tasks. Stay consistent, track completion and celebrate your progress every week.',
  },
  {
    icon: '👥',
    title: 'Student Directory',
    text: 'Explore a community of ambitious students. View public profiles, discover skills and get inspired by your peers.',
  },
  {
    icon: '📄',
    title: 'Resume Management',
    text: 'Upload and manage your resume securely. Access, preview and download your latest resume from anywhere, anytime.',
  },
];

const JOURNEY_STEPS = [
  {
    num: 1,
    title: 'Create Account',
    text: 'Register with your name, email, and department. No credit card required.',
  },
  {
    num: 2,
    title: 'Build Your Profile',
    text: 'Add your skills, projects, certificates and achievements to your profile.',
  },
  {
    num: 3,
    title: 'Track Progress',
    text: 'Update skill levels, complete weekly missions and monitor your growth.',
  },
  {
    num: 4,
    title: 'Shine in Directory',
    text: 'Get featured in the student directory and share your public profile with recruiters.',
  },
];

export default function LandingPage() {
  return (
    <PublicLayout bodyClass="ss-page page-home" title="Skillora | Learn • Practice • Grow">
      {/* HERO */}
      <section className="skl-hero">
        <div className="skl-hero-shapes">
          <span />
          <span />
          <span />
        </div>
        <div className="skl-hero-inner">
          <div className="skl-hero-text">
            <div className="skl-hero-eyebrow">✦ Student Skill Development Platform</div>
            <h1>
              Discover Your Skills.
              <br />
              Build Your Future.
            </h1>
            <p>
              Skillora is the all-in-one platform for students to track skills, manage projects,
              earn certificates and showcase achievements — all in one place.
            </p>
            <div className="skl-hero-cta">
              <Link className="skl-btn-white" to="/register">Get Started Free →</Link>
              <Link className="skl-btn-outline-white" to="/students">Explore Students</Link>
            </div>
          </div>
        </div>
      </section>

      {/* STATS BANNER */}
      <div className="skl-stats-banner">
        <div className="skl-stats-inner">
          <div className="skl-stat-item"><strong>500+</strong><span>Students Registered</span></div>
          <div className="skl-stat-item"><strong>3,200+</strong><span>Skills Tracked</span></div>
          <div className="skl-stat-item"><strong>1,800+</strong><span>Projects Created</span></div>
          <div className="skl-stat-item"><strong>95%</strong><span>Goal Completion Rate</span></div>
        </div>
      </div>

      {/* FEATURES */}
      <section className="skl-section">
        <div className="skl-section-inner">
          <div className="skl-section-label">Platform Features</div>
          <h2 className="skl-section-title">Everything you need to grow</h2>
          <p className="skl-section-sub">
            From skill tracking to certificate management — Skillora gives you all the tools to
            build a standout student profile.
          </p>

          <div className="skl-feature-grid">
            {PLATFORM_FEATURES.map((feature) => (
              <div className="skl-feature-card" key={feature.title}>
                <div className="skl-feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="skl-steps">
        <div className="skl-steps-inner">
          <div className="skl-section-label">How It Works</div>
          <h2 className="skl-section-title">Start your journey in minutes</h2>

          <div className="skl-steps-grid">
            {JOURNEY_STEPS.map((step) => (
              <div className="skl-step" key={step.num}>
                <div className="skl-step-num">{step.num}</div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMMUNITY */}
      <section className="skl-community">
        <div className="skl-section-inner">
          <div className="skl-section-label">Student Community</div>
          <h2 className="skl-section-title">Join thousands of ambitious students</h2>
          <p className="skl-section-sub">
            Connect with like-minded learners, explore their profiles and get inspired.
          </p>

          <div className="skl-student-cards">
            {FEATURED_STUDENTS.map((student) => (
              <Link
                className="skl-student-mini"
                key={student.slug}
                to={`/public-profile?student=${student.slug}`}
              >
                <div className="skl-student-mini-avatar">{student.initials}</div>
                <h4>{student.name}</h4>
                <p>{student.shortLabel}</p>
                <div className="skl-student-mini-skills">
                  {student.skills.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>
              </Link>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 36 }}>
            <Link className="ss-btn" to="/students">View All Students →</Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="skl-cta">
        <div className="skl-section-inner skl-text-center">
          <div className="skl-section-label" style={{ color: 'rgba(255,255,255,0.6)' }}>
            Ready to begin?
          </div>
          <h2>Your next skill starts here.</h2>
          <p>Join Skillora today — it&apos;s free, simple and built for students like you.</p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link className="skl-btn-white" to="/register">Create Free Account</Link>
            <Link className="skl-btn-outline-white" to="/login">Log In</Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
