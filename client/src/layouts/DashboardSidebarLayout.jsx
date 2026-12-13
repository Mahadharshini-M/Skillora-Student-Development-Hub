import Sidebar from '../components/Sidebar';
import Footer from '../components/Footer';
import Toast from '../components/Toast';
import Avatar from '../components/Avatar';
import InteractiveBackground from '../components/InteractiveBackground';
import { useAuth } from '../context/AuthContext';
import useBodyClass from '../hooks/useBodyClass';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function DashboardSidebarLayout({
  children,
  bodyClass = 'dashboard-page',
  title = 'Skillora',
  eyebrow = 'STUDENT PLATFORM',
  heading = 'Skillora',
  topbarAction = null,
}) {
  const { user } = useAuth();
  useBodyClass(bodyClass);
  useDocumentTitle(title);

  return (
    <>
      <InteractiveBackground bodyClass={bodyClass} />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-main">
          <header className="dashboard-topbar">
            <div>
              {eyebrow && <p className="welcome-small">{eyebrow}</p>}
              <h1>{heading}</h1>
            </div>
            <div className="topbar-actions">
              {topbarAction}
              <Avatar user={user} className="topbar-avatar" />
            </div>
          </header>

          {children}

          <Footer variant="dashboard" />
        </main>
      </div>
      <Toast />
    </>
  );
}
