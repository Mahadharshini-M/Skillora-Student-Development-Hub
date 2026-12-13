import { Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import RegisterPage from '../pages/RegisterPage';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import ProfilePage from '../pages/ProfilePage';
import SkillsPage from '../pages/SkillsPage';
import ProjectsPage from '../pages/ProjectsPage';
import CertificatesPage from '../pages/CertificatesPage';
import AchievementsPage from '../pages/AchievementsPage';
import ResumePage from '../pages/ResumePage';
import StudentsPage from '../pages/StudentsPage';
import PublicProfilePage from '../pages/PublicProfilePage';
import ProtectedRoute from '../components/ProtectedRoute';

export default function AppRoutes() {
  return (
    <Routes>
      {/* 1. Landing */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/index.html" element={<Navigate to="/" replace />} />

      {/* 2–3. Authentication */}
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/register.html" element={<Navigate to="/register" replace />} />

      <Route path="/login" element={<LoginPage />} />
      <Route path="/login.html" element={<Navigate to="/login" replace />} />

      {/* 4. Student Dashboard (Protected) */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowInPreview={false}>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route path="/dashboard.html" element={<Navigate to="/dashboard" replace />} />

      {/* 5–6. Profile & Skills Management (Protected) */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute allowInPreview={false}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route path="/profile.html" element={<Navigate to="/profile" replace />} />

      <Route
        path="/skills"
        element={
          <ProtectedRoute allowInPreview={false}>
            <SkillsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/skills.html" element={<Navigate to="/skills" replace />} />

      {/* 7–9. Projects, Certificates & Achievements (Protected) */}
      <Route
        path="/projects"
        element={
          <ProtectedRoute allowInPreview={false}>
            <ProjectsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/projects.html" element={<Navigate to="/projects" replace />} />

      <Route
        path="/certificates"
        element={
          <ProtectedRoute allowInPreview={false}>
            <CertificatesPage />
          </ProtectedRoute>
        }
      />
      <Route path="/certificates.html" element={<Navigate to="/certificates" replace />} />

      <Route
        path="/achievements"
        element={
          <ProtectedRoute allowInPreview={false}>
            <AchievementsPage />
          </ProtectedRoute>
        }
      />
      <Route path="/achievements.html" element={<Navigate to="/achievements" replace />} />

      {/* 10. Resume Management (Protected) */}
      <Route
        path="/resume"
        element={
          <ProtectedRoute allowInPreview={false}>
            <ResumePage />
          </ProtectedRoute>
        }
      />
      <Route path="/resume.html" element={<Navigate to="/resume" replace />} />

      {/* 11–12. Community Showcase */}
      <Route path="/students" element={<StudentsPage />} />
      <Route path="/students.html" element={<Navigate to="/students" replace />} />

      <Route path="/public-profile" element={<PublicProfilePage />} />
      <Route path="/public-profile.html" element={<Navigate to="/public-profile" replace />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
