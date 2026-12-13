import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { isAuthenticated, authLoading, register } = useAuth();
  const navigate = useNavigate();
  const confirmRef = useRef(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length < 2) {
      setMessage({ text: 'Please enter your full name (at least 2 characters).', success: false });
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setMessage({ text: 'Please enter a valid email address.', success: false });
      return;
    }
    if (password.length < 6) {
      setMessage({
        text: 'Please complete all required fields. Password must be at least 6 characters.',
        success: false,
      });
      return;
    }
    if (password !== confirmPassword) {
      setMessage({ text: 'Passwords do not match. Please try again.', success: false });
      confirmRef.current?.focus();
      return;
    }

    setSubmitting(true);
    const result = await register({
      name: cleanName,
      email: cleanEmail,
      department: department.trim(),
      password,
    });
    setSubmitting(false);

    if (!result.ok) {
      setMessage({ text: result.message, success: false });
      return;
    }

    setMessage({ text: 'Account created successfully! Redirecting...', success: true });
    navigate('/dashboard', { replace: true });
  };

  return (
    <AuthLayout
      bodyClass="page-register"
      title="Create Account | Skillora"
      leftHeading={
        <>
          Start your journey today! 🚀
          <br />
          Build skills. Grow your future.
        </>
      }
      leftDescription="Join Skillora and get everything you need to track your learning, showcase your work and stand out in placements."
      features={[
        'Free forever — no credit card needed',
        'Track skills with real-time progress',
        'Manage projects & certificates',
        'Share your public student profile',
      ]}
    >
      <div className="skl-auth-form-wrap">
        <div style={{ marginBottom: 28 }}>
          <p className="ss-eyebrow" style={{ margin: '0 0 6px' }}>Start your journey</p>
          <h1>Create your account</h1>
          <p>Set up your student profile and start tracking skills.</p>
        </div>

        <form
          className="ss-form"
          id="registerForm"
          noValidate
          onSubmit={handleSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div className="ss-field">
            <label htmlFor="registerName">Full name</label>
            <input
              id="registerName"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label htmlFor="registerEmail">Email address</label>
            <input
              id="registerEmail"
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
            <label htmlFor="registerDepartment">Course / Department (optional)</label>
            <input
              id="registerDepartment"
              name="department"
              type="text"
              placeholder="e.g. Computer Science"
              maxLength={100}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
          </div>

          <div className="ss-field">
            <label htmlFor="registerPassword">Password</label>
            <div className="skl-pw-wrap">
              <input
                id="registerPassword"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={6}
                placeholder="At least 6 characters"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="skl-pw-toggle"
                id="registerPwToggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? '🙈' : '👁'}
              </button>
            </div>
          </div>

          <div className="ss-field">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              ref={confirmRef}
              id="confirmPassword"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={6}
              placeholder="Re-enter password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <p
            className={`ss-form-message${message.success ? ' success' : ''}`}
            id="registerMessage"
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
            {submitting ? 'Creating Account...' : 'Create Account →'}
          </button>
        </form>

        <p className="ss-auth-foot">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
