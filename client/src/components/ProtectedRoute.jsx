import { Navigate, useLocation } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import { useAuth } from '../context/AuthContext';

/**
 * Protects private student routes using verified JWT session state.
 * Waits for /api/auth/me verification on initial load or page refresh.
 */
export default function ProtectedRoute({ children, allowInPreview = true }) {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading && !allowInPreview) {
    return (
      <PublicLayout
        bodyClass="ss-page page-dashboard"
        title="Verifying Session | Skillora"
        showFooter={false}
        wrapContainer
      >
        <div
          className="ss-card"
          role="status"
          aria-live="polite"
          style={{
            maxWidth: 440,
            margin: '72px auto',
            textAlign: 'center',
            padding: '32px 24px',
          }}
        >
          <p className="ss-eyebrow" style={{ marginBottom: 8 }}>Authentication</p>
          <h2 style={{ margin: '0 0 8px', color: 'var(--skl-dark)' }}>Verifying your session...</h2>
          <p className="ss-subtitle" style={{ margin: 0 }}>
            Checking your Skillora credentials cleanly.
          </p>
        </div>
      </PublicLayout>
    );
  }

  if (!isAuthenticated && !allowInPreview) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return children;
}
