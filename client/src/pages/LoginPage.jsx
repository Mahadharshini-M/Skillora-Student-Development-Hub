import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { isAuthenticated, authLoading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: '', success: false });

  if (!authLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setMessage({ text: '', success: false });

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setMessage({ text: 'Please enter both your email address and password.', success: false });
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setMessage({ text: 'Please enter a valid email address.', success: false });
      return;
    }

    setSubmitting(true);
    const result = await login({ email: cleanEmail, password });
    setSubmitting(false);

    if (!result.ok) {
      setMessage({ text: result.message, success: false });
      return;
    }

    setMessage({ text: 'Login successful! Redirecting...', success: true });
    const redirectTo = location.state?.from || '/dashboard';
    navigate(redirectTo, { replace: true });
  };

  return (
    <AuthLayout
      bodyClass="page-login"
      title="Log in | Skillora"
      leftHeading={
        <>
          Welcome back! 👋
          <br />
          Ready to continue learning?
        </>
      }
      leftDescription="Log back in to track your skills, manage your projects and keep your learning momentum going."
      features={[
        'Track skills across 8+ categories',
        'Manage projects & certificates',
        'Complete weekly learning missions',
        'Build your student portfolio',
      ]}
    >
      <div className="skl-auth-form-wrap">
        <div style={{ marginBottom: 28 }}>
          <p className="ss-eyebrow" style={{ margin: '0 0 6px' }}>Welcome back</p>
          <h1>Log in to Skillora</h1>
          <p>Continue tracking your learning progress.</p>
        </div>

        <form
          className="ss-form"
          id="loginForm"
          noValidate
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <div className="ss-field">
            <label htmlFor="loginEmail">Email address</label>
            <input
              id="loginEmail"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label htmlFor="loginPassword">Password</label>
            <div className="skl-pw-wrap">
              <input
                id="loginPassword"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="skl-pw-toggle"
                id="loginPwToggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? '🙈' : '👁'}
              </button>
            </div>
          </div>

          <p
            className={`ss-form-message${message.success ? ' success' : ''}`}
            id="loginMessage"
            aria-live="polite"
          >
            {message.text}
          </p>

          <button
            className="ss-btn"
            type="submit"
            disabled={submitting}
            style={{ width: '100%', justifyContent: 'center', padding: 13 }}
          >
            {submitting ? 'Logging in...' : 'Log in →'}
          </button>
        </form>

        <p className="ss-auth-foot">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
