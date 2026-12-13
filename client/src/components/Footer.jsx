import { Link } from 'react-router-dom';

export default function Footer({ variant = 'public' }) {
  if (variant === 'dashboard') {
    return (
      <footer className="dashboard-footer">
        <p>© 2026 Skillora. Built to showcase student talent.</p>
        <div>
          <span>Privacy</span>
          <span>Help Center</span>
        </div>
      </footer>
    );
  }

  return (
    <footer className="skl-footer">
      <div className="skl-footer-inner">
        <div className="skl-footer-brand">
          <div className="skl-wordmark-footer">✦ Skillora</div>
          <p>
            The student skill development platform. Track your learning, build your portfolio and showcase your growth.
          </p>
          <p style={{ fontSize: '0.78rem', opacity: 0.6 }}>Learn • Practice • Grow</p>
        </div>

        <div className="skl-footer-col">
          <h4>Platform</h4>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/skills">My Skills</Link>
          <Link to="/projects">My Projects</Link>
          <Link to="/certificates">Certificates</Link>
          <Link to="/achievements">Achievements</Link>
        </div>

        <div className="skl-footer-col">
          <h4>Community</h4>
          <Link to="/students">Student Directory</Link>
          <Link to="/public-profile?student=ananya-krishnan">Featured Students</Link>
        </div>

        <div className="skl-footer-col">
          <h4>Account</h4>
          <Link to="/register">Sign Up</Link>
          <Link to="/login">Log In</Link>
          <Link to="/profile">My Profile</Link>
        </div>
      </div>

      <div className="skl-footer-bottom">
        <span>© 2026 Skillora. Built for students, by students.</span>
        <span>Learn • Practice • Grow</span>
      </div>
    </footer>
  );
}
