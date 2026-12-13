import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

export default function Sidebar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = (e) => {
    e.preventDefault();
    logout();
    navigate('/login');
  };

  const linkClass = ({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`;

  return (
    <aside className="sidebar">
      <div className="dashboard-logo">
        <div className="logo-icon">
          <img src="/assets/images/skillora-icon.svg" alt="Skillora" />
        </div>
        <div>
          <h2>Skillora</h2>
          <span>Student Platform</span>
        </div>
      </div>

      <div className="sidebar-profile">
        <Avatar user={user} className="sidebar-avatar" />
        <div>
          <strong>{user?.name || 'Student'}</strong>
          <span>{user?.department || 'Student'}</span>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Sidebar navigation">
        <p className="nav-title">MAIN MENU</p>
        <NavLink to="/dashboard" className={linkClass}><span>⌂</span> Dashboard</NavLink>
        <NavLink to="/profile" className={linkClass}><span>◉</span> My Profile</NavLink>
        <NavLink to="/skills" className={linkClass}><span>✦</span> My Skills</NavLink>
        <NavLink to="/projects" className={linkClass}><span>▣</span> My Projects</NavLink>
        <NavLink to="/certificates" className={linkClass}><span>▤</span> Certificates</NavLink>
        <NavLink to="/achievements" className={linkClass}><span>★</span> Achievements</NavLink>
        <NavLink to="/resume" className={linkClass}><span>📄</span> Resume</NavLink>

        <p className="nav-title">EXPLORE</p>
        <NavLink to="/students" className={linkClass}><span>👥</span> Student Directory</NavLink>
        <NavLink to="/public-profile" className={linkClass}><span>↗</span> Public Profile</NavLink>
        <NavLink to="/" end className={linkClass}><span>⌂</span> Home</NavLink>

        {isAuthenticated && (
          <>
            <p className="nav-title">ACCOUNT</p>
            <a href="#logout" className="sidebar-link logout-link" onClick={handleLogout}>
              <span>⏻</span> Log out
            </a>
          </>
        )}
      </nav>
    </aside>
  );
}
