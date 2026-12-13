import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = (e) => {
    e.preventDefault();
    logout();
    closeMenu();
    navigate('/login');
  };

  const navClass = ({ isActive }) => (isActive ? 'active' : undefined);

  return (
    <header className="ss-header">
      <div className="ss-container ss-header-inner">
        <Link className="skl-logo-wrap" to="/" onClick={closeMenu}>
          <img className="skl-logo-icon" src="/assets/images/skillora-icon.svg" alt="Skillora logo" />
          <span className="skl-wordmark">Skillora</span>
        </Link>

        <nav className={`ss-nav${menuOpen ? ' open' : ''}`} id="mainNav" aria-label="Main navigation">
          <NavLink to="/" end className={navClass} onClick={closeMenu}>Home</NavLink>
          <NavLink to="/dashboard" className={navClass} onClick={closeMenu}>Dashboard</NavLink>
          <NavLink to="/profile" className={navClass} onClick={closeMenu}>My Profile</NavLink>
          <NavLink to="/skills" className={navClass} onClick={closeMenu}>My Skills</NavLink>
          <NavLink to="/projects" className={navClass} onClick={closeMenu}>My Projects</NavLink>
          <NavLink to="/certificates" className={navClass} onClick={closeMenu}>Certificates</NavLink>
          <NavLink to="/achievements" className={navClass} onClick={closeMenu}>Achievements</NavLink>
          <NavLink to="/students" className={navClass} onClick={closeMenu}>Directory</NavLink>
          {!isAuthenticated && (
            <>
              <NavLink to="/login" className={navClass} onClick={closeMenu}>Log in</NavLink>
              <NavLink to="/register" className={navClass} onClick={closeMenu}>Sign up</NavLink>
            </>
          )}
          {isAuthenticated && (
            <a href="#logout" onClick={handleLogout}>Log out</a>
          )}
        </nav>

        <button
          type="button"
          className={`skl-hamburger${menuOpen ? ' open' : ''}`}
          id="hamburgerBtn"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}
